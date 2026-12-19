-- Salariés inventés. Ne mets jamais ici le nom ou le matricule d'un vrai collègue.
select prive.creer_salarie(matricule, nom)
from (values
  ('S001', 'Alex Martin'),
  ('S002', 'Samira Petit'),
  ('S003', 'Lucas Bernard')
) as demo (matricule, nom);
