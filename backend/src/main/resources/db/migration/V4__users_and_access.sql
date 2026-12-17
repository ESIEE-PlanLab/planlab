-- Users of PlanLab, their role in each project and their assignments to experimental tasks (CDCF 2.4 and 3).
-- "user" is a reserved word in PostgreSQL: the table is named app_user.

-- Global roles: administrator, technical team member, technical team manager.
-- Project roles (owner, manager, collaborator, visitor) are stored per project in project_member.
CREATE TABLE app_user (
  id              BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email           VARCHAR(255) NOT NULL,
  password_hash   VARCHAR(100) NOT NULL,
  last_name       VARCHAR(64)  NOT NULL,
  first_name      VARCHAR(64)  NOT NULL,
  is_admin        BOOLEAN      NOT NULL DEFAULT FALSE,
  is_technical    BOOLEAN      NOT NULL DEFAULT FALSE,
  is_tech_manager BOOLEAN      NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  -- Temporary staff (intern, fixed-term contract): the account stops working after the departure date.
  arrival_date    DATE,
  departure_date  DATE,
  CHECK (arrival_date IS NULL OR departure_date IS NULL OR departure_date >= arrival_date)
);

-- The email is the login: unique whatever its case.
CREATE UNIQUE INDEX app_user_email_key ON app_user (lower(email));

-- Role of a user inside one project. Reference data, needed in every environment.
CREATE TABLE project_role (
  id   BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(32) NOT NULL UNIQUE
);

INSERT INTO project_role (name) VALUES ('OWNER'), ('MANAGER'), ('COLLABORATOR'), ('VISITOR');

CREATE TABLE project_member (
  user_id    BIGINT NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  project_id BIGINT NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  role_id    BIGINT NOT NULL REFERENCES project_role (id),
  PRIMARY KEY (user_id, project_id)
);

CREATE INDEX project_member_project_idx ON project_member (project_id);

-- Technical team members assigned to an experimental task by the technical manager (TE_5).
CREATE TABLE task_assignment (
  user_id BIGINT NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  task_id BIGINT NOT NULL REFERENCES task (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, task_id)
);

CREATE INDEX task_assignment_task_idx ON task_assignment (task_id);
