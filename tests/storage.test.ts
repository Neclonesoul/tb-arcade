import { describe, expect, it } from 'vitest';
import { ArcadeStore, type StorageLike } from '@/lib/storage/store';

class MemoryStorage implements StorageLike {
  value: string | null = null;
  getItem(): string | null { return this.value; }
  setItem(_key: string, value: string): void { this.value = value; }
}

describe('ArcadeStore', () => {
  it('persists settings and personal bests', () => {
    const storage = new MemoryStorage(); const store = new ArcadeStore(storage);
    store.updateSettings({ sound: false }); store.begin('void-drop');
    expect(store.finish('void-drop', 120, 800).newBest).toBe(true);
    expect(store.finish('void-drop', 40, 200).newBest).toBe(false);
    const restored = new ArcadeStore(storage);
    expect(restored.settings().sound).toBe(false); expect(restored.record('void-drop').best).toBe(120);
  });
  it('recovers from corrupt storage', () => {
    const storage = new MemoryStorage(); storage.value = '{broken';
    expect(new ArcadeStore(storage).record('orbit').best).toBeNull();
  });
  it('continues when writes fail', () => {
    const storage: StorageLike = { getItem: () => null, setItem: () => { throw new Error('blocked'); } };
    const store = new ArcadeStore(storage); store.finish('signal', 8, 10);
    expect(store.record('signal').best).toBe(8);
  });
});
