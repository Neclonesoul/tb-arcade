import type { GameId } from '@/games/registry';

export const STORAGE_VERSION = 2 as const;
export const APP_VERSION = '2.0.0' as const;

export type AdvancedModeId =
  | 'daily-descent'
  | 'meltdown'
  | 'burst'
  | 'precision'
  | 'time-trial'
  | 'rendezvous';
export type GameModeId = 'classic' | AdvancedModeId;
export type QueueStatus = 'queued' | 'submitted' | 'expired' | 'rejected';

export interface PlayerIdentity {
  internalId: string;
  publicId: string;
  credential: string;
  alias: string | null;
  createdAt: string;
}

export interface RunHistory {
  runId: string;
  game: GameId;
  mode: GameModeId;
  score: number;
  durationMs: number;
  playedAt: string;
  newBest: boolean;
  challengeId?: string;
  perfects?: number;
}

export interface GameRecordV2 {
  best: number | null;
  plays: number;
  timeMs: number;
  mastery: number;
  modeBests: Partial<Record<GameModeId, number>>;
  history: RunHistory[];
  perfects: number;
}

export interface ProgressionState {
  arc: number;
  level: number;
  unlockedAchievements: string[];
  playDates: string[];
  dailyCompletions: string[];
  weeklyCompletions: string[];
  records: number;
}

export interface ScoreSubmission {
  runId: string;
  game: GameId;
  mode: GameModeId;
  score: number;
  durationMs: number;
  seed: string;
  challengeId: string;
  gameVersion: string;
  rulesVersion: string;
  createdAt: string;
  expiresAt: string;
}

export interface QueuedScore {
  payload: ScoreSubmission;
  status: QueueStatus;
  attempts: number;
  lastAttemptAt: string | null;
  rejectionCode?: string;
}

export interface RunCompletion {
  runId?: string;
  mode?: GameModeId;
  challengeId?: string;
  playedAt?: string;
  perfects?: number;
  dailyId?: string;
  weeklyId?: string;
}

export interface RunRewards {
  arc: number;
  level: number;
  mastery: number;
  unlocked: string[];
}
