TRUNCATE TABLE task RESTART IDENTITY;
INSERT INTO task (project_id, name, description, is_experimental, estimated_duration_days, scheduled_date, status, min_staff)
VALUES
  -- Béton fibré pour poutrelles (active: tasks at every stage)
  ((SELECT id FROM project WHERE name = 'Béton fibré pour poutrelles'),
   'Préparer les échantillons de béton', 'Coulage de 12 éprouvettes cylindriques 11x22 cm.',
   TRUE, 1, CURRENT_DATE - 50, 'DONE', 2),
  ((SELECT id FROM project WHERE name = 'Béton fibré pour poutrelles'),
   'Essai de compression à 28 jours', 'Écrasement de 3 éprouvettes sur la presse.',
   TRUE, 0.5, CURRENT_DATE - 22, 'DONE', 2),
  ((SELECT id FROM project WHERE name = 'Béton fibré pour poutrelles'),
   'Essai de flexion trois points', 'Montage du banc et essais sur les poutrelles fibrées.',
   TRUE, 4.5, CURRENT_DATE + 3, 'VALIDATED', 3),
  ((SELECT id FROM project WHERE name = 'Béton fibré pour poutrelles'),
   'Rédiger le rapport d''essais intermédiaire', 'Synthèse des résultats pour la réunion d''équipe.',
   FALSE, 2, CURRENT_DATE + 10, 'CREATED', 1),

  -- Durabilité des bétons bas carbone (active, just started)
  ((SELECT id FROM project WHERE name = 'Durabilité des bétons bas carbone'),
   'Commander les ciments bas carbone', NULL,
   FALSE, 0.25, CURRENT_DATE - 28, 'DONE', 1),
  ((SELECT id FROM project WHERE name = 'Durabilité des bétons bas carbone'),
   'Couler les éprouvettes de la série A', 'Trois formulations, 9 éprouvettes chacune.',
   TRUE, 1.5, CURRENT_DATE + 1, 'VALIDATED', 2),
  ((SELECT id FROM project WHERE name = 'Durabilité des bétons bas carbone'),
   'Cycles de gel-dégel', 'Cycles en chambre climatique pendant 3 semaines.',
   TRUE, 21, CURRENT_DATE + 30, 'CREATED', 1),
  ((SELECT id FROM project WHERE name = 'Durabilité des bétons bas carbone'),
   'Essai de carbonatation accélérée', NULL,
   TRUE, 10, NULL, 'CREATED', 1),

  -- Caractérisation des mortiers de chaux (paused)
  ((SELECT id FROM project WHERE name = 'Caractérisation des mortiers de chaux'),
   'Préparer les mortiers', 'Gâchage de 4 formulations de mortier de chaux.',
   TRUE, 1, CURRENT_DATE - 85, 'DONE', 2),
  ((SELECT id FROM project WHERE name = 'Caractérisation des mortiers de chaux'),
   'Mesurer le retrait', 'Reporté : chambre climatique indisponible.',
   TRUE, 5, NULL, 'VALIDATED', 1),

  -- Liants géopolymères (not started yet)
  ((SELECT id FROM project WHERE name = 'Liants géopolymères'),
   'Recherche bibliographique', 'État de l''art sur les activateurs alcalins.',
   FALSE, 3, CURRENT_DATE + 14, 'CREATED', 1),
  ((SELECT id FROM project WHERE name = 'Liants géopolymères'),
   'Formuler les premiers liants', NULL,
   TRUE, 5, CURRENT_DATE + 21, 'CREATED', 2),

  -- Porosité des enduits (closed)
  ((SELECT id FROM project WHERE name = 'Porosité des enduits'),
   'Mesure de la porosité à l''eau', 'Échantillons des séries A et B.',
   TRUE, 3, CURRENT_DATE - 180, 'DONE', 1),
  ((SELECT id FROM project WHERE name = 'Porosité des enduits'),
   'Rapport final', NULL,
   FALSE, 4, CURRENT_DATE - 160, 'DONE', 1),

  -- Rhéologie des bétons autoplaçants (archived)
  ((SELECT id FROM project WHERE name = 'Rhéologie des bétons autoplaçants'),
   'Calibrer le rhéomètre', 'Calibration avec le fluide étalon.',
   FALSE, 0.5, CURRENT_DATE - 390, 'ARCHIVED', 1),
  ((SELECT id FROM project WHERE name = 'Rhéologie des bétons autoplaçants'),
   'Essais d''étalement', 'Essais au cône d''Abrams sur 6 formulations.',
   TRUE, 2, CURRENT_DATE - 350, 'ARCHIVED', 2),

  -- Laboratory tasks without project
  (NULL, 'Maintenance de l''étuve', NULL,
   FALSE, 0.5, CURRENT_DATE + 5, 'VALIDATED', 1),
  (NULL, 'Formation sécurité des nouveaux arrivants',
   'Présentation des règles du laboratoire et des équipements de protection.',
   FALSE, 1, CURRENT_DATE + 7, 'CREATED', 1),
  (NULL, 'Inventaire des produits chimiques', NULL,
   FALSE, NULL, NULL, 'CREATED', 2);

