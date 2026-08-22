import { describe, expect, it } from 'vitest';
import { challengeIsActive, generateDailyChallenge, generateWeeklyChallenge, normaliseWeeklyScore } from '@/lib/v2/challenges';
import { rankScores } from '@/lib/v2/ranking';
import { validateRankedScore, validateWeeklyScore } from '@/lib/v2/validation';

describe('official challenges', () => {
  it('rotates all six games evenly and reproducibly', () => {
    const days = Array.from({ length: 12 }, (_, day) => generateDailyChallenge(Date.UTC(2026, 7, 21 + day)));
    expect(days.map((item) => item.game).slice(0, 6)).toEqual(['void-drop', 'reactor', 'signal', 'stack-01', 'lane-90', 'orbit']);
    expect(new Set(days.map((item) => item.seed)).size).toBe(12); expect(days[0]).toEqual(generateDailyChallenge('2026-08-21T23:59:59Z'));
  });
  it('uses UTC boundaries and rolls over without device-local assumptions', () => {
    const challenge = generateDailyChallenge('2026-08-21T12:00:00Z');
    expect(challengeIsActive(challenge, '2026-08-21T23:59:59.999Z')).toBe(true);
    expect(challengeIsActive(challenge, '2026-08-22T00:00:00.000Z')).toBe(false);
  });
  it('builds stable Monday-to-Monday weekly challenges and normalises six games', () => {
    const week = generateWeeklyChallenge('2026-08-21T12:00:00Z');
    expect(week.startsAt).toBe('2026-08-17T00:00:00.000Z'); expect(week.endsAt).toBe('2026-08-24T00:00:00.000Z');
    expect(normaliseWeeklyScore({ 'void-drop': 5000, reactor: 5000, signal: 18, 'stack-01': 15000, 'lane-90': 800000, orbit: 25000 })).toBe(6000);
  });
  it('validates each weekly game against its own fixed seed and rules', () => {
    const week = generateWeeklyChallenge('2026-08-21T12:00:00Z'); const game = 'signal' as const;
    const submission = { runId: 'run_0123456789abcdef0123456789abcdef', game, mode: 'burst' as const, score: 200, durationMs: 30_000, seed: week.seeds[game], challengeId: week.challengeId, gameVersion: '2.0.0', rulesVersion: 'signal/2', createdAt: '2026-08-21T12:00:00Z', expiresAt: week.endsAt };
    expect(validateWeeklyScore(submission, week, '2026-08-21T12:00:00Z').valid).toBe(true); expect(validateWeeklyScore({ ...submission, seed: week.seeds.orbit }, week, '2026-08-21T12:00:00Z').code).toBe('WRONG_SEED');
  });
  it('rejects wrong seeds, versions, expired and impossible submissions', () => {
    const challenge = generateDailyChallenge('2026-08-21T12:00:00Z');
    const base = { runId: 'run_0123456789abcdef0123456789abcdef', game: challenge.game, mode: challenge.mode, score: 100, durationMs: 10_000, seed: challenge.seed, challengeId: challenge.challengeId, gameVersion: challenge.gameVersion, rulesVersion: challenge.rulesVersion, createdAt: '2026-08-21T12:00:00Z', expiresAt: challenge.endsAt } as const;
    expect(validateRankedScore(base, challenge, '2026-08-21T12:01:00Z').valid).toBe(true);
    expect(validateRankedScore({ ...base, seed: 'wrong' }, challenge, '2026-08-21T12:01:00Z').code).toBe('WRONG_SEED');
    expect(validateRankedScore({ ...base, gameVersion: '99' }, challenge, '2026-08-21T12:01:00Z').code).toBe('WRONG_VERSION');
    expect(validateRankedScore(base, challenge, challenge.endsAt).code).toBe('CHALLENGE_EXPIRED');
    expect(validateRankedScore({ ...base, score: 999999999 }, challenge, '2026-08-21T12:01:00Z').code).toBe('IMPOSSIBLE_SCORE');
  });
});

describe('ranking', () => {
  it('orders by score, then duration, then time with stable ranks', () => {
    const ranked = rankScores([
      { publicId: 'BBB-222', alias: null, score: 100, durationMs: 9000, createdAt: '2026-08-21T12:01:00Z' },
      { publicId: 'AAA-222', alias: 'ARC', score: 120, durationMs: 12000, createdAt: '2026-08-21T12:02:00Z' },
      { publicId: 'CCC-222', alias: null, score: 100, durationMs: 8000, createdAt: '2026-08-21T12:03:00Z' }
    ]);
    expect(ranked.map((item) => item.publicId)).toEqual(['AAA-222', 'CCC-222', 'BBB-222']); expect(ranked.map((item) => item.rank)).toEqual([1, 2, 3]);
  });
});
