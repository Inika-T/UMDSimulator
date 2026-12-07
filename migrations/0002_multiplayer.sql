-- Multiplayer: finished lobby games, each signed-in player's result in them, and the global multiplayer board.
-- Written by the room's Durable Object when a game ends (server/mpdb.js). Guests play but aren't stored.

-- One row per finished game. id is the room code plus when the game started, so a retried write can't count twice.
CREATE TABLE mp_games (
  id         TEXT PRIMARY KEY,
  code       TEXT NOT NULL,
  ended_at   INTEGER NOT NULL,           -- unix s
  semesters  INTEGER NOT NULL,
  players    INTEGER NOT NULL,           -- everyone in the standings, guests included
  winner     TEXT                        -- display name of first place
);

CREATE TABLE mp_results (
  game_id TEXT NOT NULL REFERENCES mp_games(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  points  INTEGER NOT NULL,
  place   INTEGER NOT NULL,              -- 1 = won
  quests  INTEGER NOT NULL,
  PRIMARY KEY (game_id, user_id)
);
CREATE INDEX mp_results_user ON mp_results(user_id);

-- Running totals per player, for the board.
CREATE TABLE mp_stats (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  games      INTEGER NOT NULL DEFAULT 0,
  wins       INTEGER NOT NULL DEFAULT 0, -- first place in a game of 2 or more
  points     INTEGER NOT NULL DEFAULT 0, -- all games added up
  best       INTEGER NOT NULL DEFAULT 0, -- best single game
  best_at    INTEGER NOT NULL DEFAULT 0, -- unix s the best was set (earlier wins a tie)
  updated_at INTEGER NOT NULL
);
CREATE INDEX mp_stats_best ON mp_stats(best DESC, best_at);
CREATE INDEX mp_stats_wins ON mp_stats(wins DESC, best DESC);
CREATE INDEX mp_stats_points ON mp_stats(points DESC);
