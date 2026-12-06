-- Accounts, sessions, semester tickets and the global per-semester leaderboard.
-- Apply: npx wrangler d1 migrations apply umdsim --remote   (or --local for wrangler pages dev)

-- One row per Google account. id is 'g:' + Google's permanent account id ('dev:' + name for local test logins).
CREATE TABLE users (
  id         TEXT PRIMARY KEY,
  email      TEXT UNIQUE,
  username   TEXT UNIQUE COLLATE NOCASE, -- NULL until picked; 'Terp' and 'terp' can't both exist
  renamed_at INTEGER,                    -- unix s of the last change (the first pick doesn't count)
  look       TEXT,                       -- character look JSON, for profiles now and multiplayer later
  created_at INTEGER NOT NULL
);

-- Signed-in browsers. id is the SHA-256 of the cookie token, so a leaked table can't be used to log in.
CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- One-use ticket handed out when a semester starts and spent when its time is posted.
CREATE TABLE tickets (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot       INTEGER NOT NULL,           -- 0 = Freshman Fall ... 7 = Senior Spring
  started_at INTEGER NOT NULL
);
CREATE INDEX tickets_user ON tickets(user_id, started_at);

-- Each player's best time per semester.
CREATE TABLE scores (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slot    INTEGER NOT NULL,
  best    INTEGER NOT NULL,              -- seconds
  runs    INTEGER NOT NULL DEFAULT 1,    -- times this semester was passed
  best_at INTEGER NOT NULL,              -- unix s the best was set (earlier wins a tie)
  PRIMARY KEY (user_id, slot)
);
CREATE INDEX scores_board ON scores(slot, best, best_at);
