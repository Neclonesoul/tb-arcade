import type { GameId } from '@/games/registry';
import type { GameModeId, RunRewards } from '@/lib/v2/model';

export type GamePhase = 'ready' | 'playing' | 'paused' | 'over';
export type FeedbackKind = 'tap' | 'success' | 'warning' | 'perfect' | 'fail';

export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

export interface GameHost {
  readonly width: number;
  readonly height: number;
  readonly reducedEffects: boolean;
  readonly mode: GameModeId;
  readonly elapsed: number;
  feedback(kind: FeedbackKind): void;
  setScore(score: number): void;
  markPerfect(): void;
  end(score: number, message: string, outcome?: 'success' | 'fail'): void;
}

export interface GameLogic {
  readonly id: GameId;
  readonly instruction: string;
  start(): void;
  update(dt: number): void;
  render(ctx: CanvasRenderingContext2D): void;
  pointer(point: Point, pressed: boolean): void;
  key(code: string, pressed: boolean): void;
  resize?(): void;
  destroy?(): void;
}

export interface GameRunOptions {
  mode: GameModeId;
  seed?: string;
  ranked?: boolean;
  challengeId?: string;
  expiresAt?: string;
  gameVersion?: string;
  rulesVersion?: string;
  dailyId?: string;
  weeklyId?: string;
}

export type GameFactory = (host: GameHost, seed: number, options: GameRunOptions) => GameLogic;

export interface RuntimeSnapshot {
  phase: GamePhase;
  score: number;
  best: number | null;
  message: string;
  newBest: boolean;
  mode: GameModeId;
  runId: string | null;
  rewards: RunRewards | null;
  submission: 'local' | 'queued' | null;
}
