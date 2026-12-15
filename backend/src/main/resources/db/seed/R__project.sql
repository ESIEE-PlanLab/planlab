TRUNCATE TABLE task, project RESTART IDENTITY;
INSERT INTO project (name, description, status, started_date, estimated_duration_days)
VALUES
  ('Béton fibré pour poutrelles',
   'Comportement en flexion de poutrelles en béton renforcé de fibres métalliques.',
   'ACTIVE', CURRENT_DATE - 60, 120),
  ('Durabilité des bétons bas carbone',
   'Résistance au gel-dégel et à la carbonatation de bétons à faible teneur en clinker.',
   'ACTIVE', CURRENT_DATE - 30, 180),
  ('Caractérisation des mortiers de chaux',
   'En pause : la chambre climatique est en réparation.',
   'PAUSED', CURRENT_DATE - 90, 90),
  ('Liants géopolymères',
   'Formulation et premiers essais mécaniques de liants géopolymères.',
   'CREATED', CURRENT_DATE + 14, 60),
  ('Porosité des enduits',
   'Mesure de la porosité et de la perméabilité d''enduits de façade.',
   'CLOSED', CURRENT_DATE - 200, 45),
  ('Rhéologie des bétons autoplaçants',
   NULL,
   'ARCHIVED', CURRENT_DATE - 400, 150);
