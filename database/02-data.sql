-- Usage : psql -h localhost -U planlab -d planlab -f backend/db/data.sql

BEGIN;

TRUNCATE tache, project RESTART IDENTITY;

INSERT INTO project (nom, description) VALUES
    ('Béton bas carbone',         'Étude des formulations du béton à faible empreinte carbone et de leur résistance mécanique.'),
    ('Durabilité des structures', 'Caractérisation du vieillissement des matériaux et du comportement des structures.'),
    ('Matériaux recyclés',        'Essais de valorisation des granulats recyclés dans les matériaux de construction.');

-- Chaque tâche retrouve son projet par son nom.
INSERT INTO tache (project_id, nom, type, statut)
SELECT p.id, t.nom, t.type, t.statut
FROM (VALUES
    ('Béton bas carbone',         'Fabrication des éprouvettes',  'EXPERIMENTALE', 'TERMINEE'),
    ('Béton bas carbone',         'Essais de compression',        'EXPERIMENTALE', 'EN_COURS'),
    ('Durabilité des structures', 'Montage du banc d’essai',      'EXPERIMENTALE', 'A_FAIRE'),
    ('Matériaux recyclés',        'Analyse granulométrique',      'EXPERIMENTALE', 'EN_COURS'),
    ('Durabilité des structures', 'Contrôle métrologique',        'EXPERIMENTALE', 'A_FAIRE'),
    ('Béton bas carbone',         'Préparer le rapport d’essai',  'GESTION',       'A_FAIRE'),
    ('Matériaux recyclés',        'Préparation des échantillons', 'EXPERIMENTALE', 'A_FAIRE')
) AS t (projet, nom, type, statut)
JOIN project p ON p.nom = t.projet;

COMMIT;
