-- PlanLab | Données de test du prototype (profil dev uniquement).
-- Script Flyway répétable : relancé à chaque modification de son contenu.
-- Les tables de référence (project_role) viennent des migrations et ne sont pas vidées.
-- Tous les comptes ont le mot de passe PlanLab#2027 (règles de IU_7 respectées).

TRUNCATE task_link, task_assignment, project_member, task, project, app_user RESTART IDENTITY CASCADE;

DO $prototype$
  DECLARE
    beton bigint;
    labo bigint;
    suivi bigint;
    historique bigint;
    pause bigint;
    archives bigint;
    pont bigint;
    jour date := CURRENT_DATE;
    mdp CONSTANT text := '$2a$10$Q44HRDR13qAcj7zFKZEOpeyY0qXhHusFl0zfbMSFhjDpZYnxRn/nm';
    alice bigint;
    bruno bigint;
    chloe bigint;
    david bigint;
    emma bigint;
    farid bigint;
    gaelle bigint;
    hugo bigint;
  BEGIN
    -- Rôles globaux : administratrice, responsable de l'équipe technique, membres de l'équipe technique.
    INSERT INTO app_user (email, password_hash, last_name, first_name, is_admin)
    VALUES ('alice.martin@planlab.fr', mdp, 'Martin', 'Alice', true) RETURNING id INTO alice;
    INSERT INTO app_user (email, password_hash, last_name, first_name, is_technical, is_tech_manager)
    VALUES ('bruno.petit@planlab.fr', mdp, 'Petit', 'Bruno', true, true) RETURNING id INTO bruno;
    INSERT INTO app_user (email, password_hash, last_name, first_name, is_technical)
    VALUES ('chloe.durand@planlab.fr', mdp, 'Durand', 'Chloé', true) RETURNING id INTO chloe;
    INSERT INTO app_user (email, password_hash, last_name, first_name, is_technical)
    VALUES ('david.leroy@planlab.fr', mdp, 'Leroy', 'David', true) RETURNING id INTO david;
    -- Chercheurs : leur rôle dépend du projet (porteur, gestionnaire, collaborateur, visiteur).
    INSERT INTO app_user (email, password_hash, last_name, first_name)
    VALUES ('emma.roux@planlab.fr', mdp, 'Roux', 'Emma') RETURNING id INTO emma;
    INSERT INTO app_user (email, password_hash, last_name, first_name)
    VALUES ('farid.benali@planlab.fr', mdp, 'Benali', 'Farid') RETURNING id INTO farid;
    INSERT INTO app_user (email, password_hash, last_name, first_name)
    VALUES ('gaelle.moreau@planlab.fr', mdp, 'Moreau', 'Gaëlle') RETURNING id INTO gaelle;
    INSERT INTO app_user (email, password_hash, last_name, first_name)
    VALUES ('hugo.lefebvre@planlab.fr', mdp, 'Lefebvre', 'Hugo') RETURNING id INTO hugo;
    -- Comptes qui ne peuvent pas se connecter : stage terminé, compte désactivé.
    INSERT INTO app_user (email, password_hash, last_name, first_name, is_technical, arrival_date, departure_date)
    VALUES ('ines.garnier@planlab.fr', mdp, 'Garnier', 'Inès', true, jour - 180, jour - 30);
    INSERT INTO app_user (email, password_hash, last_name, first_name, is_active)
    VALUES ('julien.bonnet@planlab.fr', mdp, 'Bonnet', 'Julien', false);

    INSERT INTO project (name, description, started_date, estimated_duration_days)
    VALUES ('Béton bas carbone', 'Comparer trois formulations de béton à faible empreinte carbone.', '2027-01-01', 181)
    RETURNING id INTO beton;
    INSERT INTO project (name, description, started_date, estimated_duration_days)
    VALUES ('Vieillissement des matériaux', 'Suivre la résistance des éprouvettes sur deux semestres.', '2026-12-01', 250)
    RETURNING id INTO labo;
    INSERT INTO project (name, description, started_date, estimated_duration_days)
    VALUES ('Suivi du laboratoire', 'Tester le planning autour de la date d’import.', jour - 14, 60)
    RETURNING id INTO suivi;
    INSERT INTO project (name, description, status, started_date, estimated_duration_days)
    VALUES ('Instrumentation', 'En attente de livraison des capteurs.', 'PAUSED', '2027-02-01', 90)
    RETURNING id INTO pause;
    INSERT INTO project (name, description, status, started_date, estimated_duration_days)
    VALUES ('Acoustique', 'Campagne clôturée.', 'CLOSED', '2026-09-01', 60)
    RETURNING id INTO historique;
    INSERT INTO project (name, description, status, started_date, estimated_duration_days)
    VALUES ('Corrosion', 'Campagne archivée.', 'ARCHIVED', '2026-01-01', 90)
    RETURNING id INTO archives;
    INSERT INTO project (name, description, started_date)
    VALUES ('Pont expérimental', 'Projet sans tâche pour tester l’état vide.', jour)
    RETURNING id INTO pont;

    -- Rôles dans les projets. Chaque projet a un porteur (OWNER).
    INSERT INTO project_member (user_id, project_id, role_id)
    SELECT membre.utilisateur, membre.projet, r.id
    FROM (VALUES
            (emma, beton, 'OWNER'),
            (farid, beton, 'MANAGER'),
            (gaelle, beton, 'COLLABORATOR'),
            (hugo, beton, 'VISITOR'),
            (farid, labo, 'OWNER'),
            (emma, labo, 'COLLABORATOR'),
            (farid, suivi, 'OWNER'),
            (gaelle, suivi, 'MANAGER'),
            (hugo, pause, 'OWNER'),
            (hugo, historique, 'OWNER'),
            (hugo, archives, 'OWNER'),
            (emma, pont, 'OWNER')
         ) AS membre(utilisateur, projet, role)
           JOIN project_role r ON r.name = membre.role;

    -- Mars 2027. Le 12, les deux interventions représentent 2 + 5 × 0,5 = 4,5
    -- journées-personnes. La surcharge dépend de la capacité définie dans le front.
    INSERT INTO task (project_id, name, description, is_experimental, activity_type,
                      scheduled_date, estimated_duration_days, min_staff, status)
    VALUES
      (beton, 'Réunion de lancement', 'Valider le protocole et le budget.', false, 'Réunion', '2027-01-08', 0.5, 1, 'DONE'),
      (beton, 'Commander les granulats', 'Vérifier la livraison des trois lots.', false, 'Achat', '2027-02-08', 0.25, 1, 'DONE'),
      (beton, 'Préparation des moules', 'Nettoyer et huiler les douze moules.', true, 'Préparation', '2027-03-08', 1, 2, 'DONE'),
      (beton, 'Calibrage', 'Étalonner le capteur de force.', true, 'Calibrage', '2027-03-10', 0.5, 1, 'VALIDATED'),
      (beton, 'Coulage béton', 'Répartir le mélange entre les moules.', true, 'Coulage', '2027-03-12', 0.5, 5, 'VALIDATED'),
      (beton, 'Démoulage', 'Identifier les éprouvettes et vérifier les surfaces.', true, 'Préparation', '2027-03-15', 1, 2, 'VALIDATED'),
      (beton, 'Rédiger le rapport intermédiaire', 'Synthétiser les résultats des séries A et B.', false, 'Rédaction', '2027-03-15', 2, 1, 'CREATED'),
      (beton, 'Contrôle des éprouvettes', 'Mesurer les dimensions avant essai.', true, 'Contrôle', '2027-03-16', 0.5, 1, 'VALIDATED'),
      (beton, 'Essai de flexion', 'Mesurer la charge de rupture sur le banc.', true, 'Essai', '2027-03-18', 1, 2, 'VALIDATED'),
      (beton, 'Dépose des capteurs', 'Ranger et inventorier les capteurs.', true, 'Démontage', '2027-03-19', 0.5, 1, 'CREATED'),
      (beton, 'Mesure de la porosité', 'Suivi continu du samedi au lundi.', true, 'Mesure', '2027-03-20', 2.5, 2, 'VALIDATED'),
      (beton, 'Essai de fatigue', 'Maintenir les cycles de charge du mardi au vendredi.', true, 'Essai', '2027-03-30', 4, 2, 'VALIDATED'),
      (beton, 'Analyse des résultats de fatigue et comparaison des formulations à faible empreinte carbone', 'Préparer les graphiques pour le comité.', false, 'Analyse', '2027-04-06', 1.5, 1, 'CREATED'),
      (beton, 'Essai complémentaire', 'Demande refusée faute de matériel adapté.', true, 'Essai', '2027-05-17', 1, 3, 'REFUSED'),
      (beton, 'Soutenance du projet', 'Présenter les conclusions de la campagne.', false, 'Réunion', '2027-06-30', 0.5, 1, 'CREATED'),

      -- Liaisons entre mois, années et semestres.
      (labo, 'Préparation des cylindres', 'Couler les éprouvettes cylindriques.', true, 'Préparation', '2026-12-07', 1, 2, 'DONE'),
      (labo, 'Compression des cylindres à 28 jours', 'Mesurer la résistance en compression.', true, 'Essai', '2027-01-04', 0.5, 2, 'VALIDATED'),
      (labo, 'Flexion sur trois points', 'Tester les poutrelles de la série B.', true, 'Essai', '2026-12-26', 4.5, 3, 'CREATED'),
      (labo, 'Vieillissement accéléré', 'Alterner les cycles de gel et de dégel.', true, 'Essai', '2027-01-13', 10, 2, 'CREATED'),
      (labo, 'Relevé de juin', 'Exporter les mesures du premier semestre.', true, 'Mesure', '2027-06-29', 1, 1, 'VALIDATED'),
      (labo, 'Relevé de juillet', 'Comparer les mesures après quatre jours.', true, 'Mesure', '2027-07-03', 1, 1, 'CREATED'),

      -- Aujourd’hui, chevauchements, tâches non planifiées et tâche hors projet.
      (suivi, 'Inspection de la presse', 'Contrôler le circuit hydraulique.', true, 'Contrôle', jour, 0.5, 1, 'VALIDATED'),
      (suivi, 'Réserver la salle', NULL, false, 'Organisation', jour, 0.25, 1, 'CREATED'),
      (suivi, 'Pose des jauges', 'Installer les jauges sur la poutre.', true, 'Montage', jour + 1, 0.5, 2, 'CREATED'),
      (suivi, 'Lecture des jauges', 'Relever les valeurs après la pose.', true, 'Mesure', jour + 1, 0.5, 1, 'CREATED'),
      (suivi, 'Inventaire du matériel', NULL, false, 'Inventaire', NULL, NULL, 1, 'CREATED'),
      (suivi, 'Essai à programmer', 'Attendre la livraison des éprouvettes.', true, 'Essai', NULL, 1, 2, 'CREATED'),
      (NULL, 'Préparer la réunion du laboratoire', NULL, false, 'Réunion', jour + 2, 0.5, 1, 'CREATED'),

      -- États supplémentaires du schéma V3, dont deux encore sans libellé dédié côté front.
      (pause, 'Installation du banc', 'Montage interrompu en attente des pièces.', true, 'Montage', '2027-02-15', 3, 2, 'IN_PROGRESS'),
      (pause, 'Annulation de la visite fournisseur', NULL, false, 'Réunion', '2027-02-19', 0.5, 1, 'CANCELLED'),
      (historique, 'Remise du rapport acoustique', NULL, false, 'Rédaction', '2026-10-28', 1, 1, 'DONE'),
      (archives, 'Essai en brouillard salin', NULL, true, 'Essai', '2026-02-12', 5, 2, 'ARCHIVED');

    -- Date flottante. La borne haute est la dernière date possible de début.
    INSERT INTO task (project_id, name, description, is_experimental, activity_type,
                      scheduled_date, estimated_duration_days, min_staff, status, is_date_flexible, latest_date)
    VALUES
      (beton, 'Montage d’essai', 'Fixer le dispositif et vérifier sa stabilité avant l’essai.', true, 'Montage', '2027-03-12', 1, 2, 'CREATED', true, '2027-03-15'),
      (suivi, 'Étalonnage du thermomètre', 'Choisir un créneau cette semaine.', true, 'Calibrage', jour + 2, 0.5, 1, 'CREATED', true, jour + 6),
      (suivi, 'Planifier le comité de suivi', NULL, false, 'Organisation', jour + 3, 0.5, 1, 'CREATED', true, jour + 3);

    -- Liens entre tâches d'un même projet. NULL indique un ordre flexible.
    INSERT INTO task_link (before_task_id, after_task_id, is_flexible, gap_days)
    SELECT a.id, b.id, lien.delai IS NULL, lien.delai
    FROM (VALUES
            (beton, 'Préparation des moules', 'Montage d’essai', 4),
            (beton, 'Montage d’essai', 'Essai de flexion', 6),
            (beton, 'Essai de flexion', 'Dépose des capteurs', NULL),
            (beton, 'Essai de fatigue', 'Analyse des résultats de fatigue et comparaison des formulations à faible empreinte carbone', NULL),
            (labo, 'Préparation des cylindres', 'Compression des cylindres à 28 jours', 28),
            (labo, 'Flexion sur trois points', 'Vieillissement accéléré', NULL),
            (labo, 'Relevé de juin', 'Relevé de juillet', 4),
            (suivi, 'Pose des jauges', 'Lecture des jauges', 0)
         ) AS lien(projet, avant, apres, delai)
           JOIN task a ON a.project_id = lien.projet AND a.name = lien.avant
           JOIN task b ON b.project_id = lien.projet AND b.name = lien.apres;

    -- Affectations aux tâches expérimentales acceptées (TE_5). « Coulage béton » reste à affecter.
    INSERT INTO task_assignment (user_id, task_id)
    SELECT affectation.technicien, t.id
    FROM (VALUES
            (chloe, beton, 'Calibrage'),
            (chloe, beton, 'Essai de flexion'),
            (david, beton, 'Essai de flexion'),
            (chloe, beton, 'Mesure de la porosité'),
            (david, beton, 'Mesure de la porosité'),
            (chloe, labo, 'Compression des cylindres à 28 jours'),
            (david, labo, 'Compression des cylindres à 28 jours'),
            (david, suivi, 'Inspection de la presse'),
            (chloe, pause, 'Installation du banc'),
            (david, pause, 'Installation du banc')
         ) AS affectation(technicien, projet, tache)
           JOIN task t ON t.project_id = affectation.projet AND t.name = affectation.tache;
  END
$prototype$;
