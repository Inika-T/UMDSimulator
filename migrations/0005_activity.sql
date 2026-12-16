-- A row is a continuous interval in one visible game tab. Times are server Unix milliseconds.
CREATE TABLE activity (
  id TEXT PRIMARY KEY,
  visit TEXT NOT NULL,
  browser TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK(kind IN ('menu','solo','multi')),
  joined INTEGER NOT NULL,
  seen INTEGER NOT NULL,
  closed INTEGER NOT NULL
);
CREATE INDEX activity_seen ON activity(seen);
CREATE INDEX activity_account ON activity(user_id);
