import { describe, expect, it } from 'vitest';
import { generateDailyChallenge } from '@/lib/v2/challenges';
import { createIdentity } from '@/lib/v2/identity';
import type { ScoreSubmission } from '@/lib/v2/model';
import { rankRunsForScope, type LeaderboardScope } from '@/lib/v2/ranking';
import type { ArcadeRepository, LeaderboardResult, PlayerRow, ScoreRow } from '../worker/repository';
import { authenticate, bootstrap, registerPlayer, setAlias, submitScore } from '../worker/service';

const predictable = (length: number): Uint8Array => Uint8Array.from({ length }, (_, index) => (index * 31 + 9) % 256);

class MemoryRepository implements ArcadeRepository {
  players = new Map<string, PlayerRow>(); scores = new Map<string, ScoreRow>();
  async getPlayer(id: string): Promise<PlayerRow | null> { return this.players.get(id) ?? null; }
  async getPublicPlayer(id: string): Promise<Pick<PlayerRow, 'publicId' | 'alias' | 'createdAt'> | null> { const item = [...this.players.values()].find((player) => player.publicId === id); return item ? { publicId: item.publicId, alias: item.alias, createdAt: item.createdAt } : null; }
  async createPlayer(player: PlayerRow): Promise<void> { this.players.set(player.internalId, player); }
  async updateAlias(id: string, alias: string | null): Promise<void> { const player = this.players.get(id); if (player) player.alias = alias; }
  async saveDaily(): Promise<void> {}
  async saveWeekly(): Promise<void> {}
  async duplicate(id: string): Promise<ScoreRow | null> { return this.scores.get(id) ?? null; }
  async recentSubmissionCount(id: string, since: string): Promise<number> { return [...this.scores.values()].filter((score) => score.publicId === this.players.get(id)?.publicId && score.createdAt >= since).length; }
  async insertScore(player: PlayerRow, submission: ScoreSubmission, status: 'valid' | 'invalid', createdAt: string): Promise<void> { this.scores.set(submission.runId, { runId: submission.runId, playerKey: player.internalId, game: submission.game, mode: submission.mode, challengeId: submission.challengeId, gameVersion: submission.gameVersion, rulesVersion: submission.rulesVersion, score: submission.score, durationMs: submission.durationMs, createdAt, status, publicId: player.publicId, alias: player.alias }); }
  async leaderboard(scope: LeaderboardScope, playerId: string | null, limit: number): Promise<LeaderboardResult> {
    const ranked = rankRunsForScope([...this.scores.values()], scope); const entries = ranked.slice(0, limit); const publicId = playerId ? this.players.get(playerId)?.publicId : undefined; const own = ranked.find((entry) => entry.publicId === publicId);
    return { entries, worldBest: entries[0] ?? null, playerRank: own?.rank ?? null, playerScore: own?.score ?? null, total: ranked.length };
  }
  async release(): Promise<{ version: string; publishedAt: string; notes: string }> { return { version: '2.0.0-rc.1', publishedAt: '2026-08-21T00:00:00Z', notes: 'RC' }; }
}

describe('connected score workflow', () => {
  it('creates an anonymous player, obtains challenge, submits and resolves rank idempotently', async () => {
    const now = '2026-08-21T12:00:00.000Z'; const repo = new MemoryRepository(); const identity = createIdentity(now, predictable);
    expect((await registerPlayer(repo, identity)).ok).toBe(true); const auth = await authenticate(repo, identity.internalId, identity.credential); expect(auth.ok).toBe(true); if (!auth.ok) return;
    const connected = await bootstrap(repo, now); expect(connected.daily).toEqual(generateDailyChallenge(now));
    const score: ScoreSubmission = { runId: 'run_0123456789abcdef0123456789abcdef', game: connected.daily.game, mode: connected.daily.mode, score: 100, durationMs: 10_000, seed: connected.daily.seed, challengeId: connected.daily.challengeId, gameVersion: connected.daily.gameVersion, rulesVersion: connected.daily.rulesVersion, createdAt: now, expiresAt: connected.daily.endsAt };
    const first = await submitScore(repo, auth.value, score, now); expect(first).toMatchObject({ ok: true, value: { duplicate: false, rank: 1 } });
    const board = await repo.leaderboard({ game: score.game, mode: score.mode, challengeId: score.challengeId, gameVersion: score.gameVersion, rulesVersion: score.rulesVersion }, auth.value.internalId, 50);
    expect(board).toMatchObject({ worldBest: { publicId: identity.publicId, score: 100, rank: 1 }, playerRank: 1, total: 1 });
    const retry = await submitScore(repo, auth.value, score, now); expect(retry).toMatchObject({ ok: true, value: { duplicate: true, rank: 1 } }); expect(repo.scores.size).toBe(1);
  });
  it('rejects wrong seed, malformed alias and invalid credentials', async () => {
    const now = '2026-08-21T12:00:00.000Z'; const repo = new MemoryRepository(); const identity = createIdentity(now, predictable); await registerPlayer(repo, identity);
    const auth = await authenticate(repo, identity.internalId, identity.credential); if (!auth.ok) return; const challenge = generateDailyChallenge(now);
    const invalid = await submitScore(repo, auth.value, { runId: 'run_abcdefabcdefabcdefabcdefabcdefab', game: challenge.game, mode: challenge.mode, score: 10, durationMs: 10_000, seed: 'wrong', challengeId: challenge.challengeId, gameVersion: challenge.gameVersion, rulesVersion: challenge.rulesVersion, createdAt: now, expiresAt: challenge.endsAt }, now);
    expect(invalid).toMatchObject({ ok: false, error: { code: 'WRONG_SEED' } }); expect((await setAlias(repo, auth.value, { alias: 'admin' })).ok).toBe(false); expect((await authenticate(repo, identity.internalId, 'WRONG')).ok).toBe(false);
  });
});
