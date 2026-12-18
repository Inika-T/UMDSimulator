CREATE TABLE feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('bug', 'building-redesign', 'building-interior')),
  message TEXT NOT NULL,
  screenshot BLOB,
  rate_key TEXT NOT NULL
);

CREATE INDEX feedback_rate ON feedback(rate_key, created_at);
