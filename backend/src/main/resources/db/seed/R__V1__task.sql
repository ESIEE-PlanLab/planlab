-- Test data for the "task" table, loaded only with the dev profile (db/seed).
-- Repeatable migration: Flyway runs it again each time this file changes,
-- so it starts by emptying the table. No BEGIN/COMMIT: Flyway handles the transaction.
-- Dates are relative to the current day, so the data always looks recent.

TRUNCATE TABLE task RESTART IDENTITY;

INSERT INTO task (name, description, is_experimental, estimated_duration_days, scheduled_date, status, min_staff)
VALUES
  -- Archived
  ('Calibrer le rhéomètre',
   'Calibration mensuelle avec le fluide étalon avant la campagne d''essais.',
   FALSE, 0.5, CURRENT_DATE - 30, 'ARCHIVED', 1),
  ('Commander les consommables',
   'Gants, pipettes et flacons pour le mois.',
   FALSE, 0.25, CURRENT_DATE - 25, 'ARCHIVED', 1),

  -- Done
  ('Préparer les échantillons de béton',
   'Coulage de 12 éprouvettes cylindriques 11x22 cm.',
   TRUE, 1, CURRENT_DATE - 7, 'DONE', 2),
  ('Essai de compression à 7 jours',
   'Écrasement de 3 éprouvettes sur la presse, relevé de la résistance.',
   TRUE, 0.5, CURRENT_DATE - 1, 'DONE', 2),

  -- Validated
  ('Rédiger le rapport d''essais intermédiaire',
   'Synthèse des résultats à 7 jours pour la réunion d''équipe.',
   FALSE, 2, CURRENT_DATE + 1, 'VALIDATED', 1),
  ('Maintenance de l''étuve',
   NULL,
   FALSE, 0.5, CURRENT_DATE + 3, 'VALIDATED', 1),
  ('Essai de compression à 28 jours',
   'Écrasement des 3 éprouvettes restantes.',
   TRUE, 0.5, CURRENT_DATE + 21, 'VALIDATED', 2),

  -- Created
  ('Mesure de la porosité',
   'Porosité à l''eau sur les échantillons de la série B.',
   TRUE, 3, CURRENT_DATE + 5, 'CREATED', 1),
  ('Formation sécurité des nouveaux arrivants',
   'Présentation des règles du laboratoire et des équipements de protection.',
   FALSE, 1, CURRENT_DATE + 7, 'CREATED', 1),
  ('Essai de flexion trois points',
   'Montage du banc et essais sur les poutrelles fibrées.',
   TRUE, 4.5, CURRENT_DATE + 12, 'CREATED', 3),
  ('Essai au vieillissement accéléré',
   'Cycles de gel-dégel en chambre climatique.',
   TRUE, 10, CURRENT_DATE + 30, 'CREATED', 2),
  ('Inventaire des produits chimiques',
   NULL,
   FALSE, NULL, NULL, 'CREATED', 2);
