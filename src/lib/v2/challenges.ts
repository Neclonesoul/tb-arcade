import { gameIds, type GameId } from '@/games/registry';
import { hashSeed } from '@/lib/game/rng';
import { advancedModes, type ModeRules } from './rules';

const DAY_MS = 86_400_000;
const EPOCH_MS = Date.UTC(2026, 7, 21);

export interface DailyChallenge {
  challengeId: string;
  kind: 'daily';
  date: string;
  game: GameId;
  mode: ModeRules['id'];
  seed: string;
  rulesVersion: string;
  gameVersion: string;
  startsAt: string;
  endsAt: string;
}

export interface WeeklyChallenge {
  challengeId: string;
  kind: 'weekly';
  week: string;
  games: readonly GameId[];
  seeds: Readonly<Record<GameId, string>>;
  rulesVersion: 'arcade-six/2';
  gameVersion: '2.0.0';
  startsAt: string;
  endsAt: string;
}

function utcDay(input: Date | string | number): Date {
  const date = new Date(input); if (!Number.isFinite(date.getTime())) throw new Error('INVALID_DATE');
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}
export function dateId(input: Date | string | number): string { return utcDay(input).toISOString().slice(0, 10); }
export function dailyIndex(input: Date | string | number): number { return Math.floor((utcDay(input).getTime() - EPOCH_MS) / DAY_MS); }
function seedFor(scope: string): string { return hashSeed(`tb-arcade:${scope}`).toString(16).padStart(8, '0'); }

export function generateDailyChallenge(input: Date | string | number): DailyChallenge {
  const start = utcDay(input); const index = dailyIndex(start); const game = gameIds[((index % gameIds.length) + gameIds.length) % gameIds.length]!; const rules = advancedModes[game];
  const date = dateId(start); const end = new Date(start.getTime() + DAY_MS);
  return { challengeId: `daily:${date}:${game}:${rules.rulesVersion}`, kind: 'daily', date, game, mode: rules.id, seed: seedFor(`daily:${date}:${game}:${rules.rulesVersion}`), rulesVersion: rules.rulesVersion, gameVersion: rules.gameVersion, startsAt: start.toISOString(), endsAt: end.toISOString() };
}

function monday(input: Date | string | number): Date { const date = utcDay(input); const offset = (date.getUTCDay() + 6) % 7; return new Date(date.getTime() - offset * DAY_MS); }
function isoWeekId(start: Date): string {
  const thursday = new Date(start.getTime() + 3 * DAY_MS); const first = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4)); const firstMonday = monday(first);
  return `${thursday.getUTCFullYear()}-W${String(1 + Math.round((start.getTime() - firstMonday.getTime()) / (7 * DAY_MS))).padStart(2, '0')}`;
}
export function generateWeeklyChallenge(input: Date | string | number): WeeklyChallenge {
  const start = monday(input); const week = isoWeekId(start); const end = new Date(start.getTime() + 7 * DAY_MS);
  const seeds = Object.fromEntries(gameIds.map((game) => [game, seedFor(`weekly:${week}:${game}:${advancedModes[game].rulesVersion}`)])) as Record<GameId, string>;
  return { challengeId: `weekly:${week}:arcade-six/2`, kind: 'weekly', week, games: gameIds, seeds, rulesVersion: 'arcade-six/2', gameVersion: '2.0.0', startsAt: start.toISOString(), endsAt: end.toISOString() };
}

export function challengeIsActive(challenge: Pick<DailyChallenge | WeeklyChallenge, 'startsAt' | 'endsAt'>, serverTime: string): boolean { const now = Date.parse(serverTime); return Number.isFinite(now) && now >= Date.parse(challenge.startsAt) && now < Date.parse(challenge.endsAt); }

export const WEEKLY_TARGETS: Readonly<Record<GameId, number>> = { 'void-drop': 5000, reactor: 5000, signal: 18, 'stack-01': 15_000, 'lane-90': 800_000, orbit: 25_000 };
export function normaliseWeeklyScore(scores: Partial<Record<GameId, number>>): number {
  return Math.round(gameIds.reduce((sum, game) => sum + Math.min(1000, Math.max(0, scores[game] ?? 0) / WEEKLY_TARGETS[game] * 1000), 0));
}
