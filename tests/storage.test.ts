import { describe, expect, it } from 'vitest';
import { ArcadeStore, LEGACY_STORAGE_KEY, STORAGE_KEY, type StorageLike } from '@/lib/storage/store';

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

const predictable = (length: number): Uint8Array => Uint8Array.from({ length }, (_, index) => (index * 17 + 3) % 256);

describe('ArcadeStore', () => {
  it('persists settings and personal bests', () => {
    const storage = new MemoryStorage(); const store = new ArcadeStore(storage, predictable, '2026-08-21T00:00:00.000Z');
    store.updateSettings({ sound: false }); store.begin('void-drop');
    expect(store.finish('void-drop', 120, 800).newBest).toBe(true);
    expect(store.finish('void-drop', 40, 200).newBest).toBe(false);
    const restored = new ArcadeStore(storage, predictable);
    expect(restored.settings().sound).toBe(false); expect(restored.record('void-drop').best).toBe(120);
  });
  it('recovers from corrupt storage', () => {
    const storage = new MemoryStorage(); storage.values.set(STORAGE_KEY, '{broken');
    expect(new ArcadeStore(storage).record('orbit').best).toBeNull();
  });
  it('continues when writes fail', () => {
    const storage: StorageLike = { getItem: () => null, setItem: () => { throw new Error('blocked'); } };
    const store = new ArcadeStore(storage); store.finish('signal', 8, 10);
    expect(store.record('signal').best).toBe(8);
  });
  it('migrates a representative v1 state without losing scores or settings', () => {
    const storage = new MemoryStorage();
    storage.values.set(LEGACY_STORAGE_KEY, JSON.stringify({ version: 1, settings: { sound: false, haptics: false }, games: { 'void-drop': { best: 2831, plays: 12, timeMs: 40000 }, signal: { best: 9, plays: 4, timeMs: 9000 } }, lastPlayed: 'signal' }));
    const store = new ArcadeStore(storage, predictable, '2026-08-21T00:00:00.000Z');
    expect(store.snapshot().storageVersion).toBe(2);
    expect(store.record('void-drop')).toMatchObject({ best: 2831, plays: 12, timeMs: 40000 });
    expect(store.record('signal').best).toBe(9);
    expect(store.settings()).toMatchObject({ sound: false, haptics: false });
    expect(store.snapshot().lastPlayed).toBe('signal');
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull();
  });
  it('keeps identity stable and awards bounded progression', () => {
    const storage = new MemoryStorage(); const store = new ArcadeStore(storage, predictable, '2026-08-21T00:00:00.000Z');
    const identity = store.identity(); store.begin('orbit');
    const result = store.finish('orbit', 7, 12000, { playedAt: '2026-08-21T12:00:00.000Z', perfects: 2 });
    expect(result.rewards.arc).toBeGreaterThan(0);
    expect(result.rewards.unlocked).toContain('first-contact');
    expect(new ArcadeStore(storage, predictable).identity()).toEqual(identity);
  });
  it('keeps classic and advanced bests distinct and awards completion ARC once', () => {
    const storage = new MemoryStorage(); const store = new ArcadeStore(storage, predictable, '2026-08-21T00:00:00.000Z');
    store.begin('void-drop'); store.finish('void-drop', 800, 10_000);
    store.begin('void-drop'); const daily = store.finish('void-drop', 4_000, 10_000, { mode: 'daily-descent', dailyId: 'daily:2026-08-21' });
    store.begin('void-drop'); const retry = store.finish('void-drop', 3_000, 10_000, { mode: 'daily-descent', dailyId: 'daily:2026-08-21' });
    expect(store.record('void-drop').best).toBe(800); expect(store.record('void-drop').modeBests['daily-descent']).toBe(4_000);
    expect(daily.rewards.arc - retry.rewards.arc).toBeGreaterThanOrEqual(35);
  });
});
