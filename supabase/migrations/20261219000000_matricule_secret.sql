-- Matricule secret : chaque salarié signe avec un code connu de lui seul.
-- Le matricule (S001…) reste une référence interne ; il ne suffit plus pour signaler.
-- Le code n'est jamais gardé en clair : seule son empreinte (sha256) est enregistrée.

alter table public.salaries add column code_hash bytea unique;
-- La hiérarchie garde l'accès aux colonnes id, matricule, nom, actif, jamais à code_hash.

-- Empreinte d'un code. Majuscules, espaces et tirets ignorés : "k7p-4qx" = "K7P4QX".
create function prive.hacher(p_code text) returns bytea
language sql immutable set search_path = '' as $$
  select sha256(convert_to(upper(regexp_replace(coalesce(p_code, ''), '[\s-]', '', 'g')), 'UTF8'))
$$;

-- 6 caractères tirés au hasard, sans 0, O, 1 ni I pour éviter les confusions.
-- Environ 1 milliard de codes possibles.
create function prive.code_aleatoire() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  octets constant bytea := uuid_send(gen_random_uuid()); -- les 6 premiers octets sont aléatoires
  code text := '';
begin
  for i in 0..5 loop
    code := code || substr(alphabet, get_byte(octets, i) % 32 + 1, 1);
  end loop;
  return code;
end $$;

-- Donne un nouveau code au salarié et le renvoie. À noter tout de suite : il n'est pas gardé.
-- Sans p_code, le code est tiré au hasard. L'ancien code ne marche plus.
create function prive.nouveau_code(p_matricule text, p_code text default null) returns text
language plpgsql set search_path = '' as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, prive.code_aleatoire()), '[\s-]', '', 'g'));
begin
  if v_code !~ '^[A-Z0-9]{6,12}$' then
    raise exception 'Le code secret doit faire 6 à 12 lettres ou chiffres';
  end if;
  update public.salaries set code_hash = prive.hacher(v_code)
   where matricule = upper(btrim(p_matricule));
  if not found then
    raise exception 'Matricule inconnu : %', p_matricule;
  end if;
  return v_code;
end $$;

-- Créer un salarié renvoie maintenant son code secret.
drop function prive.creer_salarie(text, text);
create function prive.creer_salarie(p_matricule text, p_nom text, p_code text default null) returns text
language plpgsql set search_path = '' as $$
begin
  insert into public.salaries (matricule, nom) values (upper(btrim(p_matricule)), btrim(p_nom));
  return prive.nouveau_code(p_matricule, p_code);
end $$;

-- Signaler : la seule porte sans compte, maintenant avec le code secret.
drop function public.signaler(text, text, text, public.zone, public.gravite);
create function public.signaler(
  p_code text,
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
   where code_hash = prive.hacher(p_code) and actif;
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

revoke all on all functions in schema prive from public, anon, authenticated;
grant execute on function prive.mon_role() to authenticated;
revoke all on function public.signaler(text, text, text, public.zone, public.gravite)
  from public, anon, authenticated;
grant execute on function public.signaler(text, text, text, public.zone, public.gravite)
  to anon, authenticated;
