-- Everyone who has pressed Play, guests included, so the game can say how many people have played.
-- id is the SHA-256 of a random id the browser makes for itself (localStorage 'umdsim.pid'), so one browser counts once
-- and the table says nothing about who it is. user_id is filled in when that browser is signed in.
CREATE TABLE players (
  id         TEXT PRIMARY KEY,
  first_seen INTEGER NOT NULL,          -- unix s
  last_seen  INTEGER NOT NULL,
  plays      INTEGER NOT NULL DEFAULT 1, -- times Play was pressed after a fresh page load
  user_id    TEXT REFERENCES users(id) ON DELETE SET NULL
);
