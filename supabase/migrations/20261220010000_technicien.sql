-- Techniciens : ils interviennent sur les pannes d'équipement (palettier mobile bloqué…).
-- Un technicien voit seulement les anomalies techniques et peut changer leur statut.
-- Les rôles sont comparés en texte : une nouvelle valeur d'enum ne peut pas servir
-- dans la transaction qui l'ajoute.
alter type public.role_admin add value if not exists 'technicien';

alter table public.anomalies add column technique boolean not null default false;
grant insert (technique) on public.anomalies to authenticated;

create function prive.voit_anomalie(p_technique boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role::text from public.profiles where id = auth.uid()), '')
         in ('chef', 'responsable', 'directrice')
      or (p_technique and (select role::text from public.profiles where id = auth.uid()) = 'technicien')
$$;

create function prive.traite_anomalie(p_technique boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role::text from public.profiles where id = auth.uid()), '')
         in ('chef', 'responsable')
      or (p_technique and (select role::text from public.profiles where id = auth.uid()) = 'technicien')
$$;

revoke all on function prive.voit_anomalie(boolean), prive.traite_anomalie(boolean) from public, anon;
grant execute on function prive.voit_anomalie(boolean), prive.traite_anomalie(boolean) to authenticated;

drop policy "hiérarchie : lire" on public.anomalies;
create policy "hiérarchie et technicien : lire" on public.anomalies for select to authenticated
  using (prive.voit_anomalie(technique));

drop policy "chef : changer le statut" on public.anomalies;
create policy "chef et technicien : changer le statut" on public.anomalies for update to authenticated
  using (prive.traite_anomalie(technique))
  with check (prive.traite_anomalie(technique));

-- L'historique suit les droits de lecture des anomalies.
drop policy "hiérarchie : lire" on public.historique;
create policy "hiérarchie et technicien : lire" on public.historique for select to authenticated
  using (exists (select 1 from public.anomalies a where a.id = anomalie_id));

drop function public.signaler(text, text, text, public.zone, public.gravite, text);
create function public.signaler(
  p_code text,
  p_titre text,
  p_description text,
  p_zone public.zone,
  p_gravite public.gravite,
  p_emplacement text default null,
  p_technique boolean default false
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_salarie public.salaries;
  v_numero bigint;
begin
  select * into v_salarie from public.salaries
   where code_hash = prive.hacher(p_code) and actif;
  if v_salarie.id is null then
    return null;
  end if;

  if (select count(*) from public.anomalies
       where salarie_id = v_salarie.id and cree_le > now() - interval '1 hour') >= 10 then
    raise exception 'Trop de signalements en une heure' using errcode = 'P0001';
  end if;

  insert into public.anomalies
    (titre, description, zone, gravite, emplacement, technique, salarie_id, profil_id)
  values (btrim(p_titre), btrim(p_description), p_zone, p_gravite,
          nullif(upper(btrim(p_emplacement)), ''), coalesce(p_technique, false), v_salarie.id, null)
  returning id into v_numero;
  return v_numero;
end $$;

revoke all on function public.signaler(text, text, text, public.zone, public.gravite, text, boolean)
  from public, anon, authenticated;
grant execute on function public.signaler(text, text, text, public.zone, public.gravite, text, boolean)
  to anon, authenticated;
