CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission TEXT NOT NULL UNIQUE,
  nickname TEXT NOT NULL CHECK (length(nickname) <= 32),
  message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 600),
  created_at INTEGER NOT NULL,
  state TEXT NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'public', 'hidden')),
  rate_key TEXT
);
CREATE INDEX IF NOT EXISTS notes_state_id ON notes(state, id DESC);
CREATE INDEX IF NOT EXISTS notes_time ON notes(created_at);
CREATE INDEX IF NOT EXISTS notes_rate_time ON notes(rate_key, created_at);
