import { describe, expect, it } from 'vitest';
import { difficulty01, reactionWindow, safeGap } from '@/lib/game/difficulty';
import { aabb, circleHit, clamp, wrapAngle } from '@/lib/game/math';

describe('difficulty curves', () => {
  it('ramps smoothly and remains bounded', () => {
    const values = [0, 10, 50, 500].map((score) => difficulty01(score));
    expect(values[0]).toBe(0); expect(values[3]).toBeLessThanOrEqual(1);
    expect(values.every((value, index) => index === 0 || value >= values[index - 1]!)).toBe(true);
  });
  it('preserves playable reaction windows and gates', () => {
    expect(reactionWindow(10000)).toBeGreaterThanOrEqual(.38);
    expect(safeGap(360, 10000)).toBeGreaterThanOrEqual(93.6);
  });
});

describe('geometry', () => {
  it('detects rectangle and circle collisions', () => {
    expect(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 9, y: 9, w: 2, h: 2 })).toBe(true);
    expect(aabb({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 10, w: 2, h: 2 })).toBe(false);
    expect(circleHit({ x: 0, y: 0 }, 5, { x: 8, y: 0 }, 4)).toBe(true);
  });
  it('clamps and wraps safely', () => {
    expect(clamp(12, 0, 10)).toBe(10); expect(wrapAngle(-Math.PI)).toBeCloseTo(Math.PI);
  });
});
