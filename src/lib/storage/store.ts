import type { GameId } from '@/games/registry';
import { achievementById, evaluateAchievements } from '@/lib/v2/achievements';
import { createIdentity, type RandomBytes, validateAlias } from '@/lib/v2/identity';
import type { GameModeId, GameRecordV2, PlayerIdentity, ProgressionState, QueuedScore, RunCompletion, RunHistory, RunRewards } from '@/lib/v2/model';
import { STORAGE_VERSION } from '@/lib/v2/model';
import { applyArc, calculateArc, masteryFor } from '@/lib/v2/progression';

export interface ArcadeSettings { sound: boolean; haptics: boolean; reducedEffects: boolean; installDismissed: boolean }
export type GameRecord = GameRecordV2;
interface ArcadeDataV1 { version: 1; settings?: Partial<ArcadeSettings>; games?: Partial<Record<GameId, { best?: number | null; plays?: number; timeMs?: number }>>; lastPlayed?: GameId | null }
export interface ArcadeData {
  storageVersion: typeof STORAGE_VERSION;
  settings: ArcadeSettings;
  games: Partial<Record<GameId, GameRecordV2>>;
  lastPlayed: GameId | null;
  player: PlayerIdentity;
  progression: ProgressionState;
  queue: QueuedScore[];
  weeklyProgress: Record<string, Partial<Record<GameId, number>>>;
}

export const STORAGE_KEY = 'tb_arcade:v2';
export const LEGACY_STORAGE_KEY = 'tb_arcade:v1';
const settingsDefaults: ArcadeSettings = { sound: true, haptics: true, reducedEffects: false, installDismissed: false };
const progressionDefaults: ProgressionState = { arc: 0, level: 1, unlockedAchievements: [], playDates: [], dailyCompletions: [], weeklyCompletions: [], records: 0 };
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem?(key: string): void }

function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }
function gameDefaults(): GameRecordV2 { return { best: null, plays: 0, timeMs: 0, mastery: 0, modeBests: {}, history: [], perfects: 0 }; }
function cleanInteger(value: unknown): number { return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0; }
function cleanBest(value: unknown): number | null { return value === null ? null : typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null; }
function makeDefaults(identity: PlayerIdentity): ArcadeData { return { storageVersion: STORAGE_VERSION, settings: { ...settingsDefaults }, games: {}, lastPlayed: null, player: identity, progression: clone(progressionDefaults), queue: [], weeklyProgress: {} }; }

function cleanRecord(value: unknown): GameRecordV2 {
  if (!value || typeof value !== 'object') return gameDefaults();
  const candidate = value as Partial<GameRecordV2>;
  const history = Array.isArray(candidate.history) ? candidate.history.filter((item): item is RunHistory => Boolean(item && typeof item === 'object' && typeof item.runId === 'string')).slice(-20) : [];
  return {
    best: cleanBest(candidate.best), plays: cleanInteger(candidate.plays), timeMs: cleanInteger(candidate.timeMs), mastery: Math.min(10, cleanInteger(candidate.mastery)),
    modeBests: candidate.modeBests && typeof candidate.modeBests === 'object' ? candidate.modeBests : {}, history, perfects: cleanInteger(candidate.perfects)
  };
}

export function migrateV1(value: ArcadeDataV1, identity: PlayerIdentity): ArcadeData {
  const next = makeDefaults(identity); next.settings = { ...settingsDefaults, ...(value.settings ?? {}) }; next.lastPlayed = value.lastPlayed ?? null;
  for (const [id, record] of Object.entries(value.games ?? {}) as [GameId, { best?: number | null; plays?: number; timeMs?: number } | undefined][]) {
    if (record) next.games[id] = { ...gameDefaults(), best: cleanBest(record.best), plays: cleanInteger(record.plays), timeMs: cleanInteger(record.timeMs) };
  }
  return next;
}

export function normaliseV2(value: unknown, identity: PlayerIdentity): ArcadeData {
  if (!value || typeof value !== 'object') return makeDefaults(identity);
  const candidate = value as Partial<ArcadeData>; if (candidate.storageVersion !== STORAGE_VERSION) return makeDefaults(identity);
  const games: ArcadeData['games'] = {};
  if (candidate.games && typeof candidate.games === 'object') for (const [id, record] of Object.entries(candidate.games) as [GameId, unknown][]) games[id] = cleanRecord(record);
  const progression = candidate.progression && typeof candidate.progression === 'object' ? candidate.progression : progressionDefaults;
  return {
    storageVersion: STORAGE_VERSION, settings: { ...settingsDefaults, ...(candidate.settings ?? {}) }, games, lastPlayed: candidate.lastPlayed ?? null,
    player: candidate.player && typeof candidate.player.internalId === 'string' ? candidate.player : identity,
    progression: {
      arc: cleanInteger(progression.arc), level: Math.min(50, Math.max(1, cleanInteger(progression.level) || 1)),
      unlockedAchievements: Array.isArray(progression.unlockedAchievements) ? progression.unlockedAchievements.filter((id): id is string => typeof id === 'string') : [],
      playDates: Array.isArray(progression.playDates) ? progression.playDates.filter((id): id is string => typeof id === 'string').slice(-400) : [],
      dailyCompletions: Array.isArray(progression.dailyCompletions) ? progression.dailyCompletions.filter((id): id is string => typeof id === 'string').slice(-400) : [],
      weeklyCompletions: Array.isArray(progression.weeklyCompletions) ? progression.weeklyCompletions.filter((id): id is string => typeof id === 'string').slice(-100) : [], records: cleanInteger(progression.records)
    },
    queue: Array.isArray(candidate.queue) ? candidate.queue.filter((item): item is QueuedScore => Boolean(item && typeof item === 'object' && item.payload && typeof item.payload.runId === 'string')).slice(-100) : [],
    weeklyProgress: candidate.weeklyProgress && typeof candidate.weeklyProgress === 'object' ? candidate.weeklyProgress : {}
  };
}

function defaultRandom(length: number): Uint8Array { const bytes = new Uint8Array(length); globalThis.crypto.getRandomValues(bytes); return bytes; }
function runId(random: RandomBytes): string { return `run_${Array.from(random(16), (value) => value.toString(16).padStart(2, '0')).join('')}`; }

export class ArcadeStore {
  private memory: ArcadeData;
  constructor(private readonly storage?: StorageLike, private readonly random: RandomBytes = defaultRandom, now = new Date().toISOString()) { this.memory = this.read(createIdentity(now, random)); }
  private read(identity: PlayerIdentity): ArcadeData {
    if (!this.storage) return makeDefaults(identity);
    try {
      const current = this.storage.getItem(STORAGE_KEY); if (current) return normaliseV2(JSON.parse(current), identity);
      const legacy = this.storage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) { const parsed = JSON.parse(legacy) as Partial<ArcadeDataV1>; if (parsed.version === 1) { const migrated = migrateV1(parsed as ArcadeDataV1, identity); try { this.storage.setItem(STORAGE_KEY, JSON.stringify(migrated)); } catch { /* ephemeral migration */ } return migrated; } }
    } catch { /* corrupt or unavailable storage */ }
    return makeDefaults(identity);
  }
  private write(): void { try { this.storage?.setItem(STORAGE_KEY, JSON.stringify(this.memory)); } catch { /* ephemeral fallback */ } }
  private game(id: GameId): GameRecordV2 { return this.memory.games[id] ?? gameDefaults(); }
  snapshot(): ArcadeData { return clone(this.memory); }
  settings(): ArcadeSettings { return { ...this.memory.settings }; }
  identity(): PlayerIdentity { return { ...this.memory.player }; }
  progression(): ProgressionState { return clone(this.memory.progression); }
  updateSettings(patch: Partial<ArcadeSettings>): ArcadeSettings { this.memory.settings = { ...this.memory.settings, ...patch }; this.write(); return this.settings(); }
  updateAlias(alias: string | null): PlayerIdentity {
    if (alias === null) this.memory.player.alias = null; else { const result = validateAlias(alias); if (!result.valid) throw new Error(`ALIAS_${result.code ?? 'INVALID'}`); this.memory.player.alias = result.value; }
    this.write(); return this.identity();
  }
  record(id: GameId): GameRecordV2 { return clone(this.game(id)); }
  begin(id: GameId): void { const value = this.game(id); this.memory.games[id] = { ...value, plays: value.plays + 1 }; this.memory.lastPlayed = id; this.write(); }
  finish(id: GameId, score: number, timeMs: number, completion: RunCompletion = {}): { best: number; newBest: boolean; rewards: RunRewards; run: RunHistory } {
    const value = this.game(id); const safeScore = cleanInteger(score); const durationMs = cleanInteger(timeMs); const mode: GameModeId = completion.mode ?? 'classic';
    const modeBest = mode === 'classic' ? value.best : value.modeBests[mode] ?? null; const newBest = modeBest === null || safeScore > modeBest; const best = mode === 'classic' && newBest ? safeScore : value.best;
    const playedAt = completion.playedAt ?? new Date().toISOString(); const perfects = cleanInteger(completion.perfects);
    const history: RunHistory = { runId: completion.runId ?? runId(this.random), game: id, mode, score: safeScore, durationMs, playedAt, newBest, ...(completion.challengeId ? { challengeId: completion.challengeId } : {}), ...(perfects ? { perfects } : {}) };
    const nextRecord: GameRecordV2 = { ...value, best, timeMs: value.timeMs + durationMs, perfects: value.perfects + perfects, modeBests: { ...value.modeBests, [mode]: newBest ? safeScore : modeBest ?? safeScore }, history: [...value.history, history].slice(-20), mastery: value.mastery };
    const masteryBefore = value.mastery; nextRecord.mastery = masteryFor(id, nextRecord); this.memory.games[id] = nextRecord;
    const day = playedAt.slice(0, 10); if (!this.memory.progression.playDates.includes(day)) this.memory.progression.playDates.push(day);
    const dailyCompletedNow = Boolean(completion.dailyId && !this.memory.progression.dailyCompletions.includes(completion.dailyId));
    if (completion.dailyId && dailyCompletedNow) this.memory.progression.dailyCompletions.push(completion.dailyId);
    let weeklyCompletedNow = false;
    if (completion.weeklyId) {
      const scores = this.memory.weeklyProgress[completion.weeklyId] ?? {}; scores[id] = Math.max(scores[id] ?? 0, safeScore); this.memory.weeklyProgress[completion.weeklyId] = scores;
      if (Object.keys(scores).length === 6 && !this.memory.progression.weeklyCompletions.includes(completion.weeklyId)) { this.memory.progression.weeklyCompletions.push(completion.weeklyId); weeklyCompletedNow = true; }
    }
    if (newBest && value.best !== null) this.memory.progression.records += 1;
    const unlocked = evaluateAchievements({ progression: this.memory.progression, games: this.memory.games }); this.memory.progression.unlockedAchievements.push(...unlocked);
    const achievementArc = unlocked.reduce((sum, idValue) => sum + (achievementById(idValue)?.arc ?? 0), 0);
    const earned = calculateArc({ durationMs, newBest: newBest && modeBest !== null, isDaily: dailyCompletedNow, isWeekly: weeklyCompletedNow, unlockedCount: 0, masteryBefore, masteryAfter: nextRecord.mastery }) + achievementArc;
    const arcState = applyArc(this.memory.progression, earned); this.memory.progression.arc = arcState.arc; this.memory.progression.level = arcState.level; this.write();
    return { best: newBest ? safeScore : modeBest ?? safeScore, newBest, rewards: { arc: earned, level: arcState.level, mastery: nextRecord.mastery, unlocked }, run: history };
  }
  queue(score: QueuedScore): void { const existing = this.memory.queue.findIndex((item) => item.payload.runId === score.payload.runId); if (existing >= 0) this.memory.queue[existing] = clone(score); else this.memory.queue.push(clone(score)); this.memory.queue = this.memory.queue.slice(-100); this.write(); }
  queued(): QueuedScore[] { return clone(this.memory.queue); }
  updateQueue(runIdValue: string, patch: Partial<Omit<QueuedScore, 'payload'>>): void { const item = this.memory.queue.find((entry) => entry.payload.runId === runIdValue); if (!item) return; Object.assign(item, patch); this.write(); }
  resetScores(): void { this.memory.games = {}; this.memory.lastPlayed = null; this.memory.progression = clone(progressionDefaults); this.memory.queue = []; this.memory.weeklyProgress = {}; this.write(); }
  resetPlayer(now = new Date().toISOString()): void { const settings = this.settings(); this.memory = makeDefaults(createIdentity(now, this.random)); this.memory.settings = settings; this.write(); }
}

export function browserStore(): ArcadeStore { let storage: StorageLike | undefined; try { storage = window.localStorage; } catch { storage = undefined; } return new ArcadeStore(storage); }
