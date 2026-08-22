import type { DailyChallenge, WeeklyChallenge } from '@/lib/v2/challenges';
import type { LeaderboardScope, RankedEntry, RankedRun } from '@/lib/v2/ranking';
import type { ScoreSubmission } from '@/lib/v2/model';
import type { D1Database } from './types';

export interface PlayerRow { internalId: string; publicId: string; alias: string | null; credentialHash: string; createdAt: string }
export interface ScoreRow extends RankedRun {}
export interface LeaderboardResult { entries: RankedEntry[]; worldBest: RankedEntry | null; playerRank: number | null; playerScore: number | null; total: number }

export interface ArcadeRepository {
  getPlayer(internalId: string): Promise<PlayerRow | null>;
  getPublicPlayer(publicId: string): Promise<Pick<PlayerRow, 'publicId' | 'alias' | 'createdAt'> | null>;
  createPlayer(player: PlayerRow): Promise<void>;
  updateAlias(internalId: string, alias: string | null): Promise<void>;
  saveDaily(challenge: DailyChallenge): Promise<void>;
  saveWeekly(challenge: WeeklyChallenge): Promise<void>;
  duplicate(runId: string): Promise<ScoreRow | null>;
  recentSubmissionCount(internalId: string, since: string): Promise<number>;
  insertScore(player: PlayerRow, submission: ScoreSubmission, status: 'valid' | 'invalid', createdAt: string): Promise<void>;
  leaderboard(scope: LeaderboardScope, playerId: string | null, limit: number): Promise<LeaderboardResult>;
  release(): Promise<{ version: string; publishedAt: string; notes: string } | null>;
}

interface CountRow { count: number }
interface ScoreQueryRow { public_id: string; alias: string | null; score: number; duration_ms: number; created_at: string; rank: number }
interface PlayerRankRow { score: number; rank: number }

export class D1ArcadeRepository implements ArcadeRepository {
  constructor(private readonly db: D1Database) {}
  async getPlayer(internalId: string): Promise<PlayerRow | null> {
    const row = await this.db.prepare('SELECT internal_id, public_id, alias, credential_hash, created_at FROM players WHERE internal_id = ?').bind(internalId).first<{ internal_id: string; public_id: string; alias: string | null; credential_hash: string; created_at: string }>();
    return row ? { internalId: row.internal_id, publicId: row.public_id, alias: row.alias, credentialHash: row.credential_hash, createdAt: row.created_at } : null;
  }
  async getPublicPlayer(publicId: string): Promise<Pick<PlayerRow, 'publicId' | 'alias' | 'createdAt'> | null> {
    const row = await this.db.prepare('SELECT public_id, alias, created_at FROM players WHERE public_id = ?').bind(publicId).first<{ public_id: string; alias: string | null; created_at: string }>();
    return row ? { publicId: row.public_id, alias: row.alias, createdAt: row.created_at } : null;
  }
  async createPlayer(player: PlayerRow): Promise<void> { await this.db.prepare('INSERT INTO players (internal_id, public_id, alias, credential_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').bind(player.internalId, player.publicId, player.alias, player.credentialHash, player.createdAt, player.createdAt).run(); }
  async updateAlias(internalId: string, alias: string | null): Promise<void> { await this.db.prepare('UPDATE players SET alias = ?, updated_at = ? WHERE internal_id = ?').bind(alias, new Date().toISOString(), internalId).run(); }
  async saveDaily(challenge: DailyChallenge): Promise<void> {
    await this.db.prepare('INSERT OR IGNORE INTO daily_challenges (challenge_id, challenge_date, game, mode, seed, rules_version, game_version, starts_at, ends_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(challenge.challengeId, challenge.date, challenge.game, challenge.mode, challenge.seed, challenge.rulesVersion, challenge.gameVersion, challenge.startsAt, challenge.endsAt).run();
  }
  async saveWeekly(challenge: WeeklyChallenge): Promise<void> {
    await this.db.prepare('INSERT OR IGNORE INTO weekly_challenges (challenge_id, week_id, rules_json, starts_at, ends_at) VALUES (?, ?, ?, ?, ?)').bind(challenge.challengeId, challenge.week, JSON.stringify(challenge), challenge.startsAt, challenge.endsAt).run();
  }
  async duplicate(runId: string): Promise<ScoreRow | null> {
    const row = await this.db.prepare('SELECT s.client_run_id, s.game, s.mode, s.challenge_id, s.score, s.duration_ms, s.game_version, s.rules_version, s.created_at, s.status, s.player_id, p.public_id, p.alias FROM scores s JOIN players p ON p.internal_id = s.player_id WHERE s.client_run_id = ?').bind(runId).first<{ client_run_id: string; game: ScoreRow['game']; mode: ScoreRow['mode']; challenge_id: string; score: number; duration_ms: number; game_version: string; rules_version: string; created_at: string; status: ScoreRow['status']; player_id: string; public_id: string; alias: string | null }>();
    return row ? { runId: row.client_run_id, playerKey: row.player_id, game: row.game, mode: row.mode, challengeId: row.challenge_id, score: row.score, durationMs: row.duration_ms, gameVersion: row.game_version, rulesVersion: row.rules_version, createdAt: row.created_at, status: row.status, publicId: row.public_id, alias: row.alias } : null;
  }
  async recentSubmissionCount(internalId: string, since: string): Promise<number> { const row = await this.db.prepare('SELECT COUNT(*) AS count FROM scores WHERE player_id = ? AND created_at >= ?').bind(internalId, since).first<CountRow>(); return row?.count ?? 0; }
  async insertScore(player: PlayerRow, submission: ScoreSubmission, status: 'valid' | 'invalid', createdAt: string): Promise<void> {
    await this.db.prepare('INSERT INTO scores (client_run_id, player_id, game, mode, challenge_id, seed, score, duration_ms, game_version, rules_version, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(submission.runId, player.internalId, submission.game, submission.mode, submission.challengeId, submission.seed, submission.score, submission.durationMs, submission.gameVersion, submission.rulesVersion, status, createdAt).run();
  }
  async leaderboard(scope: LeaderboardScope, playerId: string | null, limit: number): Promise<LeaderboardResult> {
    const challengeClause = scope.challengeId === null ? '' : ' AND s.challenge_id = ?';
    const scopeValues: unknown[] = [scope.game, scope.mode, scope.gameVersion, scope.rulesVersion, ...(scope.challengeId === null ? [] : [scope.challengeId])];
    const board = `WITH scoped_runs AS (
      SELECT s.player_id, p.public_id, p.alias, s.client_run_id, s.score, s.duration_ms, s.created_at,
        ROW_NUMBER() OVER (PARTITION BY s.player_id ORDER BY s.score DESC, s.duration_ms ASC, s.created_at ASC, s.client_run_id ASC) AS player_run_rank
      FROM scores s JOIN players p ON p.internal_id = s.player_id
      WHERE s.status = 'valid' AND s.game = ? AND s.mode = ? AND s.game_version = ? AND s.rules_version = ?${challengeClause}
    ), player_bests AS (
      SELECT player_id, public_id, alias, client_run_id, score, duration_ms, created_at FROM scoped_runs WHERE player_run_rank = 1
    ), ranked_board AS (
      SELECT player_id, public_id, alias, score, duration_ms, created_at,
        ROW_NUMBER() OVER (ORDER BY score DESC, duration_ms ASC, created_at ASC, public_id ASC) AS rank
      FROM player_bests
    )`;
    const rows = await this.db.prepare(`${board} SELECT public_id, alias, score, duration_ms, created_at, rank FROM ranked_board ORDER BY rank ASC LIMIT ?`).bind(...scopeValues, limit).all<ScoreQueryRow>();
    const total = (await this.db.prepare(`${board} SELECT COUNT(*) AS count FROM ranked_board`).bind(...scopeValues).first<CountRow>())?.count ?? 0;
    const own = playerId ? await this.db.prepare(`${board} SELECT score, rank FROM ranked_board WHERE player_id = ?`).bind(...scopeValues, playerId).first<PlayerRankRow>() : null;
    const entries = (rows.results ?? []).map((row) => ({ publicId: row.public_id, alias: row.alias, score: row.score, durationMs: row.duration_ms, createdAt: row.created_at, rank: row.rank }));
    return { entries, worldBest: entries[0] ?? null, playerRank: own?.rank ?? null, playerScore: own?.score ?? null, total };
  }
  async release(): Promise<{ version: string; publishedAt: string; notes: string } | null> { const row = await this.db.prepare('SELECT version, published_at, notes FROM releases WHERE status = ? ORDER BY published_at DESC LIMIT 1').bind('stable').first<{ version: string; published_at: string; notes: string }>(); return row ? { version: row.version, publishedAt: row.published_at, notes: row.notes } : null; }
}
