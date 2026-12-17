-- Users of the integration tests (password: PlanLab#2027). Fixed ids far from the ones of the dev seed.
-- ON CONFLICT: the script can run before every test without failing.
INSERT INTO app_user (id, email, password_hash, last_name, first_name,
                      is_admin, is_technical, is_tech_manager, is_active)
OVERRIDING SYSTEM VALUE
VALUES
  (1001, 'test.admin@planlab.fr', '$2a$10$Q44HRDR13qAcj7zFKZEOpeyY0qXhHusFl0zfbMSFhjDpZYnxRn/nm', 'Admin', 'Test', true, false, false, true),
  (1002, 'test.techmanager@planlab.fr', '$2a$10$Q44HRDR13qAcj7zFKZEOpeyY0qXhHusFl0zfbMSFhjDpZYnxRn/nm', 'TechManager', 'Test', false, true, true, true),
  (1003, 'test.technician@planlab.fr', '$2a$10$Q44HRDR13qAcj7zFKZEOpeyY0qXhHusFl0zfbMSFhjDpZYnxRn/nm', 'Technician', 'Test', false, true, false, true),
  (1004, 'test.researcher@planlab.fr', '$2a$10$Q44HRDR13qAcj7zFKZEOpeyY0qXhHusFl0zfbMSFhjDpZYnxRn/nm', 'Researcher', 'Test', false, false, false, true),
  (1005, 'test.inactive@planlab.fr', '$2a$10$Q44HRDR13qAcj7zFKZEOpeyY0qXhHusFl0zfbMSFhjDpZYnxRn/nm', 'Inactive', 'Test', false, true, false, false)
ON CONFLICT DO NOTHING;
