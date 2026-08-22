import { describe, expect, it } from 'vitest';
import { achievements } from '@/lib/v2/achievements';
import { createIdentity, validateAlias } from '@/lib/v2/identity';
import { levelForArc, masteryFor } from '@/lib/v2/progression';

const predictable = (length: number): Uint8Array => Uint8Array.from({ length }, (_, index) => (index * 29 + 7) % 256);

describe('v2 constrained core', () => {
  it('creates opaque deterministic identities when entropy is injected', () => {
    const first = createIdentity('2026-08-21T00:00:00.000Z', predictable);
    const second = createIdentity('2026-08-21T00:00:00.000Z', predictable);
    expect(first).toEqual(second); expect(first.publicId).toMatch(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/); expect(first.credential.length).toBe(48);
  });
  it('normalises safe aliases and rejects contact or reserved forms', () => {
    expect(validateAlias(' orbit 90 ')).toMatchObject({ valid: true, value: 'ORBIT 90' });
    expect(validateAlias('me@example.com').valid).toBe(false);
    expect(validateAlias('admin').valid).toBe(false);
  });
  it('keeps progression finite and performance-led', () => {
    expect(levelForArc(Number.MAX_SAFE_INTEGER)).toBe(50);
    expect(masteryFor('void-drop', { best: 4600, plays: 30, perfects: 40 })).toBeLessThanOrEqual(10);
  });
  it('ships a bounded data-only achievement catalogue', () => {
    expect(achievements.length).toBeGreaterThanOrEqual(36); expect(achievements.length).toBeLessThanOrEqual(60);
    expect(new Set(achievements.map((item) => item.id)).size).toBe(achievements.length);
    expect(JSON.parse(JSON.stringify(achievements))).toEqual(achievements);
  });
});
