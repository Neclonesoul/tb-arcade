import { describe, expect, it } from 'vitest';
import { initialLeaderboardState, refreshLeaderboard } from '@/lib/v2/leaderboard-state';
import { rankRunsForScope, type LeaderboardScope, type RankedRun } from '@/lib/v2/ranking';

const scope: LeaderboardScope = { game: 'reactor', mode: 'meltdown', challengeId: 'daily:2026-08-22:reactor:reactor/3', gameVersion: '2.0.0', rulesVersion: 'reactor/3' };
const run = (overrides: Partial<RankedRun> = {}): RankedRun => ({
  runId: 'run_00000000000000000000000000000001',
  playerKey: 'player-1',
  publicId: 'AAA-222',
  alias: null,
  game: 'reactor',
  mode: 'meltdown',
  challengeId: scope.challengeId!,
  gameVersion: scope.gameVersion,
  rulesVersion: scope.rulesVersion,
  score: 100,
  durationMs: 10_000,
  createdAt: '2026-08-22T08:00:00.000Z',
  status: 'valid',
  ...overrides
});

describe('authoritative leaderboard selection', () => {
  it('returns an empty board without treating it as a failure', () => {
    expect(rankRunsForScope([], scope)).toEqual([]);
  });

  it('makes the only eligible score world best', () => {
    expect(rankRunsForScope([run()], scope)).toMatchObject([{ publicId: 'AAA-222', score: 100, rank: 1 }]);
  });

  it('selects each player best as one coherent run and orders multiple players', () => {
    const ranked = rankRunsForScope([
      run({ score: 100, durationMs: 2_000 }),
      run({ runId: 'run_00000000000000000000000000000002', score: 220, durationMs: 15_000, createdAt: '2026-08-22T08:01:00.000Z' }),
      run({ runId: 'run_00000000000000000000000000000003', playerKey: 'player-2', publicId: 'BBB-222', score: 180, durationMs: 8_000 })
    ], scope);
    expect(ranked).toMatchObject([
      { publicId: 'AAA-222', score: 220, durationMs: 15_000, rank: 1 },
      { publicId: 'BBB-222', score: 180, durationMs: 8_000, rank: 2 }
    ]);
  });

  it('does not mix challenge, game, mode, game-version, rules-version, or invalid runs', () => {
    const eligible = run();
    const excluded = [
      run({ runId: 'run_00000000000000000000000000000002', challengeId: 'daily:other' }),
      run({ runId: 'run_00000000000000000000000000000003', game: 'signal' }),
      run({ runId: 'run_00000000000000000000000000000004', mode: 'classic' }),
      run({ runId: 'run_00000000000000000000000000000005', gameVersion: '1.0.0' }),
      run({ runId: 'run_00000000000000000000000000000006', rulesVersion: 'reactor/2' }),
      run({ runId: 'run_00000000000000000000000000000007', status: 'invalid' })
    ];
    expect(rankRunsForScope([eligible, ...excluded], scope)).toMatchObject([{ publicId: eligible.publicId, score: eligible.score, rank: 1 }]);
  });
});

describe('leaderboard connection state', () => {
  it('distinguishes API failure from a connected empty leaderboard', async () => {
    const unavailable = await refreshLeaderboard(async () => { throw new Error('503'); });
    expect(unavailable).toMatchObject({ availability: 'unavailable', worldBest: null });
    const empty = await refreshLeaderboard(async () => ({ entries: [], worldBest: null, playerRank: null, playerScore: null, total: 0 }), unavailable);
    expect(empty).toMatchObject({ availability: 'connected', worldBest: null, total: 0 });
  });

  it('recovers automatically to authoritative world-best data', async () => {
    const best = { publicId: 'AAA-222', alias: null, score: 4410, durationMs: 42_000, createdAt: '2026-08-22T08:00:00.000Z', rank: 1 };
    const failed = await refreshLeaderboard(async () => { throw new Error('offline'); }, initialLeaderboardState);
    const recovered = await refreshLeaderboard(async () => ({ entries: [best], worldBest: best, playerRank: 2, playerScore: 3800, total: 9 }), failed);
    expect(recovered).toMatchObject({ availability: 'connected', worldBest: { score: 4410 }, playerRank: 2, total: 9 });
  });
});
