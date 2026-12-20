-- Adresse de l'emplacement (ex. 12-03-B) : facultative, aide à retrouver la palette.
alter table public.anomalies add column emplacement text
  check (emplacement is null or char_length(btrim(emplacement)) between 1 and 30);
grant insert (emplacement) on public.anomalies to authenticated;

drop function public.signaler(text, text, text, public.zone, public.gravite);
create function public.signaler(
  p_code text,
  p_titre text,
  p_description text,
  p_zone public.zone,
  p_gravite public.gravite,
  p_emplacement text default null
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

  insert into public.anomalies (titre, description, zone, gravite, emplacement, salarie_id, profil_id)
  values (btrim(p_titre), btrim(p_description), p_zone, p_gravite,
          nullif(upper(btrim(p_emplacement)), ''), v_salarie.id, null)
  returning id into v_numero;
  return v_numero;
end $$;

revoke all on function public.signaler(text, text, text, public.zone, public.gravite, text)
  from public, anon, authenticated;
grant execute on function public.signaler(text, text, text, public.zone, public.gravite, text)
  to anon, authenticated;
