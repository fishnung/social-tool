CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  teacher_hash TEXT NOT NULL,
  activity TEXT NOT NULL,
  class_name TEXT NOT NULL,
  mode TEXT NOT NULL,
  created TEXT NOT NULL,
  round INTEGER NOT NULL DEFAULT 1,
  open INTEGER NOT NULL DEFAULT 1,
  visible INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE responses (
  session_id TEXT NOT NULL REFERENCES sessions(id),
  round INTEGER NOT NULL,
  participant TEXT NOT NULL,
  answer_json TEXT NOT NULL,
  reason TEXT NOT NULL,
  created TEXT NOT NULL,
  PRIMARY KEY (session_id, round, participant)
);
