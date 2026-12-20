-- Salariés inventés. Ne mets jamais ici le nom ou le matricule d'un vrai collègue.
-- Chaque ligne affiche le matricule secret tiré au hasard.
select matricule, prive.creer_salarie(matricule, nom) as matricule_secret
from (values
  ('S001', 'Alex Martin'),
  ('S002', 'Samira Petit'),
  ('S003', 'Lucas Bernard')
) as demo (matricule, nom);
