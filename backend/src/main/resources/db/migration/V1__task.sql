CREATE TABLE task (
  id                         BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name                       VARCHAR(255) NOT NULL,
  description                TEXT,
  is_experimental            BOOLEAN      NOT NULL DEFAULT FALSE,
  estimated_duration_days    FLOAT        CHECK (estimated_duration_days > 0),
  scheduled_date             DATE,
  status                     VARCHAR(20)  NOT NULL DEFAULT 'CREATED'
    CHECK (status IN ('CREATED', 'VALIDATED', 'DONE', 'ARCHIVED')),
  min_staff                  INTEGER      NOT NULL DEFAULT 1 CHECK (min_staff >= 1)
);
