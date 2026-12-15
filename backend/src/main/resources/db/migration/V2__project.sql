CREATE TABLE project
(
  id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name                    VARCHAR(255) NOT NULL,
  description             TEXT,
  status                  VARCHAR(20)  NOT NULL DEFAULT 'CREATED'
    CHECK (status IN ('CREATED', 'ACTIVE', 'PAUSED', 'ARCHIVED', 'CLOSED')),
  started_date            DATE         NOT NULL,
  estimated_duration_days FLOAT CHECK (estimated_duration_days > 0)
);

ALTER TABLE task
  ADD COLUMN project_id BIGINT REFERENCES project (id);
