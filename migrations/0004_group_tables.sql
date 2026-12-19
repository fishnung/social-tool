CREATE TABLE group_tables (
  session_id TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  round INTEGER NOT NULL,
  participant TEXT NOT NULL,
  fields_json TEXT NOT NULL,
  PRIMARY KEY (session_id, round, participant)
);
