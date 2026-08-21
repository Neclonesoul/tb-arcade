import type { GameId } from '@/games/registry';
import type { GameRecordV2, ProgressionState, RunRewards } from './model';

export const MAX_LEVEL = 50;
export const MAX_MASTERY = 10;
export const LEVEL_THRESHOLDS = Array.from({ length: MAX_LEVEL }, (_, index) => Math.round(75 * index * index + 125 * index));
export const MASTERY_SCORE_TARGETS: Record<GameId, readonly number[]> = {
  'void-drop': [120, 300, 600, 1000, 1600, 2400, 3400, 4600, 6000, 8000],
  reactor: [300, 700, 1200, 1800, 2500, 3300, 4200, 5200, 6400, 8000],
  signal: [3, 5, 7, 9, 12, 15, 18, 22, 27, 33],
  'stack-01': [5, 9, 13, 17, 21, 25, 30, 36, 43, 50],
  'lane-90': [5, 15, 30, 50, 80, 120, 170, 230, 300, 400],
  orbit: [1, 2, 4, 7, 11, 16, 22, 30, 40, 55]
};

export function levelForArc(arc: number): number {
  const safe = Math.max(0, Math.floor(arc));
  let level = 1;
  for (let index = 1; index < LEVEL_THRESHOLDS.length; index += 1) if (safe >= LEVEL_THRESHOLDS[index]!) level = index + 1;
  return Math.min(MAX_LEVEL, level);
}

export function masteryFor(game: GameId, record: Pick<GameRecordV2, 'best' | 'plays' | 'perfects'>): number {
  const best = record.best ?? 0;
  const performance = MASTERY_SCORE_TARGETS[game].filter((target) => best >= target).length;
  const experience = Math.min(3, Math.floor(Math.sqrt(Math.max(0, record.plays)) / 4));
  const precision = Math.min(2, Math.floor(Math.max(0, record.perfects) / 20));
  return Math.min(MAX_MASTERY, Math.max(performance, Math.min(MAX_MASTERY, performance + experience + precision)));
}

export interface ArcEvent {
  durationMs: number;
  newBest: boolean;
  isDaily: boolean;
  isWeekly: boolean;
  unlockedCount: number;
  masteryBefore: number;
  masteryAfter: number;
}

export function calculateArc(event: ArcEvent): number {
  const meaningfulRun = event.durationMs >= 5_000 ? 10 : event.durationMs >= 1_500 ? 3 : 0;
  return meaningfulRun
    + (event.newBest ? 25 : 0)
    + (event.isDaily ? 35 : 0)
    + (event.isWeekly ? 80 : 0)
    + event.unlockedCount * 60
    + Math.max(0, event.masteryAfter - event.masteryBefore) * 40;
}

export function applyArc(state: ProgressionState, earned: number): Pick<RunRewards, 'arc' | 'level'> {
  const arc = Math.max(0, state.arc + Math.max(0, Math.floor(earned)));
  return { arc, level: levelForArc(arc) };
}
