CREATE TABLE teacher_spaces (
  key_hash TEXT PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE teacher_space_items (
  key_hash TEXT NOT NULL REFERENCES teacher_spaces(key_hash),
  kind TEXT NOT NULL CHECK (kind IN ('activities', 'sessions')),
  item_id TEXT NOT NULL,
  payload TEXT,
  updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (key_hash, kind, item_id)
);
