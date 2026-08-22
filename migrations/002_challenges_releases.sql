CREATE TABLE daily_challenges (
  challenge_id TEXT PRIMARY KEY,
  challenge_date TEXT NOT NULL UNIQUE,
  game TEXT NOT NULL,
  mode TEXT NOT NULL,
  seed TEXT NOT NULL,
  rules_version TEXT NOT NULL,
  game_version TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL
);

CREATE TABLE weekly_challenges (
  challenge_id TEXT PRIMARY KEY,
  week_id TEXT NOT NULL UNIQUE,
  rules_json TEXT NOT NULL,
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL
);

CREATE TABLE releases (
  version TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('rc', 'stable')),
  published_at TEXT NOT NULL,
  notes TEXT NOT NULL
);

INSERT INTO releases (version, status, published_at, notes)
VALUES ('2.0.0-rc.1', 'rc', '2026-08-21T00:00:00.000Z', 'Daily challenges, leaderboards, achievements and progression.');
