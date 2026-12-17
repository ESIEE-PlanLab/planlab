ALTER TABLE task
  ADD COLUMN activity_type    VARCHAR(32),
  ADD COLUMN is_date_flexible BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN latest_date      DATE;

ALTER TABLE task
  ADD CONSTRAINT task_date_window_check
  CHECK (latest_date IS NULL OR (is_date_flexible AND scheduled_date IS NOT NULL AND latest_date >= scheduled_date));

ALTER TABLE task DROP CONSTRAINT task_status_check;
ALTER TABLE task
  ADD CONSTRAINT task_status_check
  CHECK (status IN ('CREATED', 'VALIDATED', 'REFUSED', 'CANCELLED', 'IN_PROGRESS', 'DONE', 'ARCHIVED'));

CREATE TABLE task_link (
  before_task_id BIGINT  NOT NULL REFERENCES task (id) ON DELETE CASCADE,
  after_task_id  BIGINT  NOT NULL REFERENCES task (id) ON DELETE CASCADE,
  is_flexible    BOOLEAN NOT NULL,
  gap_days       INTEGER CHECK (gap_days >= 0),
  PRIMARY KEY (before_task_id, after_task_id),
  CHECK (before_task_id <> after_task_id),
  CHECK (is_flexible OR gap_days IS NOT NULL)
);

CREATE INDEX task_link_after_idx ON task_link (after_task_id);
