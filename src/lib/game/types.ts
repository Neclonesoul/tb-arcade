import type { GameId } from '@/games/registry';

export type GamePhase = 'ready' | 'playing' | 'paused' | 'over';
export type FeedbackKind = 'tap' | 'success' | 'warning' | 'perfect' | 'fail';

export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }

export interface GameHost {
  readonly width: number;
  readonly height: number;
  readonly reducedEffects: boolean;
  feedback(kind: FeedbackKind): void;
  setScore(score: number): void;
  end(score: number, message: string): void;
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

export type GameFactory = (host: GameHost, seed: number) => GameLogic;

export interface RuntimeSnapshot {
  phase: GamePhase;
  score: number;
  best: number | null;
  message: string;
  newBest: boolean;
}
