-- Freeze the historical estimate before rolling activity expires. The same browser
-- may be in both sources, so use the larger count per browser to avoid adding both.
CREATE TABLE page_opens (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  historical INTEGER NOT NULL,
  loads INTEGER NOT NULL DEFAULT 0,
  started INTEGER NOT NULL
);
INSERT INTO page_opens (id, historical, started)
SELECT 1, COALESCE(SUM(n), 0), unixepoch() * 1000 FROM (
  SELECT browser, MAX(total) AS n FROM (
    SELECT id AS browser, plays AS total FROM players
    UNION ALL
    SELECT browser, COUNT(DISTINCT visit) FROM activity GROUP BY browser
  ) GROUP BY browser
);
