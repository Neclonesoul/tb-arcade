import { describe, expect, it } from 'vitest';
import { SeededRandom, dailySeed, hashSeed } from '@/lib/game/rng';

describe('SeededRandom', () => {
  it('replays an identical sequence', () => {
    const a = new SeededRandom('tb-arcade'); const b = new SeededRandom('tb-arcade');
    expect(Array.from({ length: 20 }, () => a.next())).toEqual(Array.from({ length: 20 }, () => b.next()));
  });
  it('stays inside requested integer bounds', () => {
    const random = new SeededRandom(42);
    for (let i = 0; i < 100; i += 1) expect(random.int(2, 5)).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 100; i += 1) expect(random.int(2, 5)).toBeLessThanOrEqual(5);
  });
  it('creates stable daily seeds', () => {
    expect(dailySeed('orbit', new Date('2026-08-21T12:00:00Z'))).toBe(dailySeed('orbit', new Date('2026-08-21T23:00:00Z')));
    expect(hashSeed('a')).not.toBe(hashSeed('b'));
  });
});
