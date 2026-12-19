-- FROST TRACK v2 : tables, droits et fonctions.
-- Principe : tout est interdit, puis on ouvre seulement ce qui est nécessaire.


-- Schéma invisible depuis l'application : réservé aux fonctions internes.
create schema prive;
revoke all on schema prive from public;

create type public.role_admin as enum ('chef', 'responsable', 'directrice');
create type public.gravite as enum ('normale', 'critique');
create type public.statut as enum ('nouveau', 'en_cours', 'resolu');
create type public.zone as enum ('CH-1', 'CH-3', 'CH-4');

-- ---------------------------------------------------------------- 1. Tables

-- Les comptes de /admin. Un compte sans ligne ici n'a aucun droit.
create table public.profiles (
  id uuid primary key references auth.users (id),
  nom text not null check (char_length(nom) between 1 and 80),
  role public.role_admin not null
);

-- Les salariés. Ils n'ont pas de compte : ils signalent avec leur matricule.
create table public.salaries (
  id uuid primary key default gen_random_uuid(),
  matricule text not null unique check (matricule ~ '^[A-Z0-9]{3,10}$'),
  nom text not null check (char_length(nom) between 1 and 80),
  actif boolean not null default true
);

create table public.anomalies (
  id bigint generated always as identity primary key,
  titre text not null check (char_length(btrim(titre)) between 1 and 80),
  description text not null check (char_length(btrim(description)) between 1 and 500),
  zone public.zone not null,
  gravite public.gravite not null default 'normale',
  statut public.statut not null default 'nouveau',
  -- Qui a signalé : un salarié (avec son matricule) ou la hiérarchie (avec son compte).
  salarie_id uuid references public.salaries (id),
  profil_id uuid default auth.uid() references public.profiles (id),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  resolu_le timestamptz,
  constraint un_seul_declarant check (num_nonnulls(salarie_id, profil_id) = 1)
);
create index on public.anomalies (cree_le desc);
create index on public.anomalies (salarie_id);
create index on public.anomalies (profil_id);

create table public.historique (
  id bigint generated always as identity primary key,
  anomalie_id bigint not null references public.anomalies (id),
  ancien_statut public.statut, -- vide à la création
  nouveau_statut public.statut not null,
  auteur uuid references public.profiles (id), -- vide si c'est un salarié
  date timestamptz not null default now()
);
create index on public.historique (anomalie_id);
create index on public.historique (auteur);

-- ------------------------------------------------- 2. Historique automatique

create function prive.avant_changement() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.modifie_le := now();
  if new.statut is distinct from old.statut then
    new.resolu_le := case when new.statut = 'resolu' then now() end;
  end if;
  return new;
end $$;

-- security definer : l'application ne peut pas écrire elle-même dans l'historique.
create function prive.noter_historique() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.historique (anomalie_id, nouveau_statut, auteur)
    values (new.id, new.statut, new.profil_id);
  elsif new.statut is distinct from old.statut then
    insert into public.historique (anomalie_id, ancien_statut, nouveau_statut, auteur)
    values (new.id, old.statut, new.statut, auth.uid());
  end if;
  return null;
end $$;

create trigger avant_changement before update on public.anomalies
  for each row execute function prive.avant_changement();
create trigger noter_historique after insert or update on public.anomalies
  for each row execute function prive.noter_historique();

-- --------------------------------------------------------- 3. Droits et RLS

-- Le rôle de la personne connectée, ou null.
create function prive.mon_role() returns public.role_admin
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;
revoke all on function prive.mon_role() from public;
grant usage on schema prive to authenticated;
grant execute on function prive.mon_role() to authenticated;

alter table public.profiles enable row level security;
alter table public.salaries enable row level security;
alter table public.anomalies enable row level security;
alter table public.historique enable row level security;

-- Supabase ouvre les tables par défaut : on referme tout.
revoke all on public.profiles, public.salaries, public.anomalies, public.historique
  from anon, authenticated;

grant select on public.profiles, public.anomalies, public.historique to authenticated;
grant select (id, matricule, nom, actif) on public.salaries to authenticated;
grant insert (titre, description, zone, gravite) on public.anomalies to authenticated;
grant update (statut) on public.anomalies to authenticated;
-- Aucun droit de suppression : la trace reste complète.

create policy "hiérarchie : lire" on public.profiles for select to authenticated
  using ((select prive.mon_role()) is not null);
create policy "hiérarchie : lire" on public.salaries for select to authenticated
  using ((select prive.mon_role()) is not null);
create policy "hiérarchie : lire" on public.anomalies for select to authenticated
  using ((select prive.mon_role()) is not null);
create policy "hiérarchie : lire" on public.historique for select to authenticated
  using ((select prive.mon_role()) is not null);

-- Chef d'équipe et responsable : mêmes droits.
create policy "chef : signaler" on public.anomalies for insert to authenticated
  with check (
    (select prive.mon_role()) in ('chef', 'responsable')
    and profil_id = (select auth.uid())
    and salarie_id is null
  );
create policy "chef : changer le statut" on public.anomalies for update to authenticated
  using ((select prive.mon_role()) in ('chef', 'responsable'))
  with check ((select prive.mon_role()) in ('chef', 'responsable'));

-- ------------------------------------------------------------ 4. Salariés

-- Pour l'administrateur, depuis l'éditeur SQL de Supabase.
create function prive.creer_salarie(p_matricule text, p_nom text) returns void
language sql set search_path = '' as $$
  insert into public.salaries (matricule, nom) values (upper(btrim(p_matricule)), btrim(p_nom))
$$;

-- ---------------------------------- 5. Signaler : la seule porte sans compte

-- Renvoie le numéro de l'anomalie, ou null si le matricule est inconnu ou inactif.
-- Garde-fou contre les abus : 10 signalements par heure au plus pour un même matricule.
create function public.signaler(
  p_matricule text,
  p_titre text,
  p_description text,
  p_zone public.zone,
  p_gravite public.gravite
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_salarie public.salaries;
  v_numero bigint;
begin
  select * into v_salarie from public.salaries
   where matricule = upper(btrim(p_matricule)) and actif;
  if v_salarie.id is null then
    return null;
  end if;

  if (select count(*) from public.anomalies
       where salarie_id = v_salarie.id and cree_le > now() - interval '1 hour') >= 10 then
    raise exception 'Trop de signalements en une heure' using errcode = 'P0001';
  end if;

  insert into public.anomalies (titre, description, zone, gravite, salarie_id, profil_id)
  values (btrim(p_titre), btrim(p_description), p_zone, p_gravite, v_salarie.id, null)
  returning id into v_numero;
  return v_numero;
end $$;

-- PostgreSQL et Supabase ouvrent les fonctions à tous par défaut : on referme.
revoke all on all functions in schema prive from public, anon;
grant execute on function prive.mon_role() to authenticated;
revoke all on function
  public.signaler(text, text, text, public.zone, public.gravite)
  from public, anon, authenticated;
grant execute on function
  public.signaler(text, text, text, public.zone, public.gravite)
  to anon, authenticated;

-- ------------------------------------------------------- 6. Liste en direct

do $$
begin
  if exists (select from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.anomalies;
  end if;
end $$;
