-- Donne un rôle aux comptes /admin, APRÈS les avoir créés dans Supabase :
-- Authentication > Users > Add user > Create new user
--   e-mail : chef01@frost-track.invalid (puis resp01@..., dir01@..., tech01@...)
--   mot de passe : le code de la personne (8 caractères au moins)
--   cocher « Auto Confirm User »
-- Ensuite, coller ce fichier dans SQL Editor et cliquer sur Run.
-- Noms inventés : ne mets pas le nom d'un vrai collègue.

insert into public.profiles (id, nom, role)
select u.id, c.nom, c.role::public.role_admin
from (values
  ('chef01@frost-track.invalid', 'Nadia Robert', 'chef'),
  ('resp01@frost-track.invalid', 'Marc Dubois', 'responsable'),
  ('dir01@frost-track.invalid',  'Claire Morel', 'directrice'),
  ('tech01@frost-track.invalid', 'Yanis Leroy', 'technicien')
) as c (email, nom, role)
join auth.users u on u.email = c.email
on conflict (id) do update set nom = excluded.nom, role = excluded.role;

-- Vérification : tu dois voir une ligne par compte créé.
select p.nom, p.role, u.email from public.profiles p join auth.users u on u.id = p.id;
