PRAGMA foreign_keys = ON;

CREATE TABLE players (
  internal_id TEXT PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  alias TEXT,
  credential_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_run_id TEXT NOT NULL UNIQUE,
  player_id TEXT NOT NULL REFERENCES players(internal_id),
  game TEXT NOT NULL,
  mode TEXT NOT NULL,
  challenge_id TEXT NOT NULL,
  seed TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  duration_ms INTEGER NOT NULL CHECK (duration_ms >= 0),
  game_version TEXT NOT NULL,
  rules_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('valid', 'invalid')) DEFAULT 'valid',
  created_at TEXT NOT NULL
);

CREATE INDEX scores_game_rank_idx ON scores(game, status, score DESC, duration_ms ASC);
CREATE INDEX scores_challenge_rank_idx ON scores(challenge_id, status, score DESC, duration_ms ASC);
CREATE INDEX scores_player_time_idx ON scores(player_id, created_at DESC);
