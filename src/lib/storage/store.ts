import type { GameId } from '@/games/registry';

export interface ArcadeSettings {
  sound: boolean;
  haptics: boolean;
  reducedEffects: boolean;
  installDismissed: boolean;
}

export interface GameRecord { best: number | null; plays: number; timeMs: number }
export interface ArcadeData {
  version: 1;
  settings: ArcadeSettings;
  games: Partial<Record<GameId, GameRecord>>;
  lastPlayed: GameId | null;
}

const KEY = 'tb_arcade:v1';
const defaults: ArcadeData = {
  version: 1,
  settings: { sound: true, haptics: true, reducedEffects: false, installDismissed: false },
  games: {},
  lastPlayed: null
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function copyDefaults(): ArcadeData { return JSON.parse(JSON.stringify(defaults)) as ArcadeData; }

export class ArcadeStore {
  private memory = copyDefaults();
  constructor(private readonly storage?: StorageLike) { this.memory = this.read(); }

  private read(): ArcadeData {
    if (!this.storage) return copyDefaults();
    try {
      const raw = this.storage.getItem(KEY);
      if (!raw) return copyDefaults();
      const parsed = JSON.parse(raw) as Partial<ArcadeData>;
      if (parsed.version !== 1 || typeof parsed.games !== 'object') return copyDefaults();
      return {
        ...copyDefaults(),
        ...parsed,
        settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
        games: parsed.games ?? {}
      };
    } catch { return copyDefaults(); }
  }

  private write(): void {
    try { this.storage?.setItem(KEY, JSON.stringify(this.memory)); } catch { /* ephemeral fallback */ }
  }

  snapshot(): ArcadeData { return JSON.parse(JSON.stringify(this.memory)) as ArcadeData; }
  settings(): ArcadeSettings { return { ...this.memory.settings }; }
  updateSettings(patch: Partial<ArcadeSettings>): ArcadeSettings {
    this.memory.settings = { ...this.memory.settings, ...patch };
    this.write();
    return this.settings();
  }
  record(id: GameId): GameRecord { return { ...(this.memory.games[id] ?? { best: null, plays: 0, timeMs: 0 }) }; }
  begin(id: GameId): void {
    const value = this.record(id);
    this.memory.games[id] = { ...value, plays: value.plays + 1 };
    this.memory.lastPlayed = id;
    this.write();
  }
  finish(id: GameId, score: number, timeMs: number): { best: number; newBest: boolean } {
    const value = this.record(id);
    const newBest = value.best === null || score > value.best;
    const best = newBest ? score : value.best ?? score;
    this.memory.games[id] = { ...value, best, timeMs: value.timeMs + Math.max(0, timeMs) };
    this.write();
    return { best, newBest };
  }
  resetScores(): void {
    this.memory.games = {};
    this.memory.lastPlayed = null;
    this.write();
  }
}

export function browserStore(): ArcadeStore {
  let storage: StorageLike | undefined;
  try { storage = window.localStorage; } catch { storage = undefined; }
  return new ArcadeStore(storage);
}
