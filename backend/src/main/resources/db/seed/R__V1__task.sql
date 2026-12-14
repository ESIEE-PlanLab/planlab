TRUNCATE TABLE task RESTART IDENTITY;

INSERT INTO task (name, description, is_experimental, estimated_duration_minutes, scheduled_date, status, min_staff)
VALUES
  -- Done
  ('Calibrer le rhéomètre',
   'Calibration mensuelle avec le fluide étalon avant la campagne d''essais.',
   FALSE, 60, CURRENT_DATE - 14, 'DONE', 1),
  ('Commander les consommables',
   'Gants, pipettes et flacons pour le mois prochain.',
   FALSE, 30, CURRENT_DATE - 10, 'DONE', 1),
  ('Préparer les échantillons de béton',
   'Coulage de 12 éprouvettes cylindriques 11x22 cm.',
   TRUE, 180, CURRENT_DATE - 7, 'DONE', 2),

  -- In progress
  ('Essai de compression à 7 jours',
   'Écrasement de 3 éprouvettes sur la presse, relevé de la résistance.',
   TRUE, 120, CURRENT_DATE, 'IN_PROGRESS', 2),
  ('Rédiger le rapport d''essais intermédiaire',
   'Synthèse des résultats à 7 jours pour la réunion d''équipe.',
   FALSE, 240, CURRENT_DATE + 1, 'IN_PROGRESS', 1),

  -- To do
  ('Essai de compression à 28 jours',
   'Écrasement des 3 éprouvettes restantes.',
   TRUE, 120, CURRENT_DATE + 21, 'TODO', 2),
  ('Mesure de la porosité',
   'Porosité à l''eau sur les échantillons de la série B.',
   TRUE, 300, CURRENT_DATE + 5, 'TODO', 1),
  ('Maintenance de l''étuve',
   NULL,
   FALSE, 90, CURRENT_DATE + 3, 'TODO', 1),
  ('Formation sécurité des nouveaux arrivants',
   'Présentation des règles du laboratoire et des équipements de protection.',
   FALSE, 120, CURRENT_DATE + 7, 'TODO', 1),
  ('Essai de flexion trois points',
   'Montage du banc et essais sur les poutrelles fibrées.',
   TRUE, 360, CURRENT_DATE + 12, 'TODO', 3),
  ('Inventaire des produits chimiques',
   NULL,
   FALSE, NULL, NULL, 'TODO', 2),

  -- Cancelled
  ('Essai au vieillissement accéléré',
   'Annulé : chambre climatique indisponible.',
   TRUE, 480, CURRENT_DATE + 2, 'CANCELLED', 2);
