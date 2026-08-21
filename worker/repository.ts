import type { DailyChallenge, WeeklyChallenge } from '@/lib/v2/challenges';
import type { RankedScore } from '@/lib/v2/ranking';
import type { ScoreSubmission } from '@/lib/v2/model';
import type { D1Database } from './types';

export interface PlayerRow { internalId: string; publicId: string; alias: string | null; credentialHash: string; createdAt: string }
export interface ScoreRow extends RankedScore { runId: string; game: string; mode: string; challengeId: string; status: string }
export interface LeaderboardResult { entries: RankedScore[]; playerRank: number | null; playerScore: number | null; total: number }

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
  leaderboard(game: string, challengeId: string | null, playerId: string | null, limit: number): Promise<LeaderboardResult>;
  release(): Promise<{ version: string; publishedAt: string; notes: string } | null>;
}

interface CountRow { count: number }
interface ScoreQueryRow { public_id: string; alias: string | null; score: number; duration_ms: number; created_at: string }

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
    const row = await this.db.prepare('SELECT s.client_run_id, s.game, s.mode, s.challenge_id, s.score, s.duration_ms, s.created_at, s.status, p.public_id, p.alias FROM scores s JOIN players p ON p.internal_id = s.player_id WHERE s.client_run_id = ?').bind(runId).first<{ client_run_id: string; game: string; mode: string; challenge_id: string; score: number; duration_ms: number; created_at: string; status: string; public_id: string; alias: string | null }>();
    return row ? { runId: row.client_run_id, game: row.game, mode: row.mode, challengeId: row.challenge_id, score: row.score, durationMs: row.duration_ms, createdAt: row.created_at, status: row.status, publicId: row.public_id, alias: row.alias } : null;
  }
  async recentSubmissionCount(internalId: string, since: string): Promise<number> { const row = await this.db.prepare('SELECT COUNT(*) AS count FROM scores WHERE player_id = ? AND created_at >= ?').bind(internalId, since).first<CountRow>(); return row?.count ?? 0; }
  async insertScore(player: PlayerRow, submission: ScoreSubmission, status: 'valid' | 'invalid', createdAt: string): Promise<void> {
    await this.db.prepare('INSERT INTO scores (client_run_id, player_id, game, mode, challenge_id, seed, score, duration_ms, game_version, rules_version, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(submission.runId, player.internalId, submission.game, submission.mode, submission.challengeId, submission.seed, submission.score, submission.durationMs, submission.gameVersion, submission.rulesVersion, status, createdAt).run();
  }
  async leaderboard(game: string, challengeId: string | null, playerId: string | null, limit: number): Promise<LeaderboardResult> {
    const scope = challengeId ? 's.challenge_id = ? AND s.game = ?' : 's.game = ?'; const scopeValues: unknown[] = challengeId ? [challengeId, game] : [game];
    const rows = await this.db.prepare(`SELECT p.public_id, p.alias, MAX(s.score) AS score, MIN(s.duration_ms) AS duration_ms, MIN(s.created_at) AS created_at FROM scores s JOIN players p ON p.internal_id = s.player_id WHERE ${scope} AND s.status = 'valid' GROUP BY s.player_id ORDER BY score DESC, duration_ms ASC, created_at ASC LIMIT ?`).bind(...scopeValues, limit).all<ScoreQueryRow>();
    const total = (await this.db.prepare(`SELECT COUNT(DISTINCT s.player_id) AS count FROM scores s WHERE ${scope} AND s.status = 'valid'`).bind(...scopeValues).first<CountRow>())?.count ?? 0;
    let playerRank: number | null = null; let playerScore: number | null = null;
    if (playerId) {
      const own = await this.db.prepare(`SELECT MAX(score) AS score FROM scores s WHERE ${scope} AND s.player_id = ? AND s.status = 'valid'`).bind(...scopeValues, playerId).first<{ score: number | null }>();
      if (own?.score !== null && own?.score !== undefined) { playerScore = own.score; playerRank = 1 + ((await this.db.prepare(`SELECT COUNT(DISTINCT player_id) AS count FROM scores s WHERE ${scope} AND s.status = 'valid' AND s.score > ?`).bind(...scopeValues, own.score).first<CountRow>())?.count ?? 0); }
    }
    return { entries: (rows.results ?? []).map((row) => ({ publicId: row.public_id, alias: row.alias, score: row.score, durationMs: row.duration_ms, createdAt: row.created_at })), playerRank, playerScore, total };
  }
  async release(): Promise<{ version: string; publishedAt: string; notes: string } | null> { const row = await this.db.prepare('SELECT version, published_at, notes FROM releases WHERE status = ? ORDER BY published_at DESC LIMIT 1').bind('stable').first<{ version: string; published_at: string; notes: string }>(); return row ? { version: row.version, publishedAt: row.published_at, notes: row.notes } : null; }
}
