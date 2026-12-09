-- Lobbies each account created, for the creation limits in server/api.js (CREATE_BURST, OPEN_LOBBIES).
-- Rows older than a day are deleted whenever someone creates a lobby.
CREATE TABLE room_creates (
  code       TEXT NOT NULL,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,          -- unix s
  PRIMARY KEY (user_id, created_at, code)
);
