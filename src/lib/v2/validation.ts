import { gameIds, type GameId } from '@/games/registry';
import type { DailyChallenge, WeeklyChallenge } from './challenges';
import { challengeIsActive } from './challenges';
import type { ScoreSubmission } from './model';
import { advancedModes, isModeForGame } from './rules';

export type ValidationCode = 'MALFORMED' | 'CHALLENGE_EXPIRED' | 'CHALLENGE_MISMATCH' | 'WRONG_SEED' | 'WRONG_VERSION' | 'IMPOSSIBLE_SCORE';
export interface ValidationResult { valid: boolean; code?: ValidationCode }

export function isGameId(value: unknown): value is GameId { return typeof value === 'string' && gameIds.includes(value as GameId); }
export function parseSubmission(value: unknown): ScoreSubmission | null {
  if (!value || typeof value !== 'object') return null; const item = value as Partial<ScoreSubmission>;
  if (typeof item.runId !== 'string' || !/^run_[a-f0-9]{32}$/.test(item.runId) || !isGameId(item.game) || typeof item.mode !== 'string' || !isModeForGame(item.game, item.mode)) return null;
  if (!Number.isSafeInteger(item.score) || item.score! < 0 || !Number.isSafeInteger(item.durationMs) || item.durationMs! < 0) return null;
  for (const field of ['seed', 'challengeId', 'gameVersion', 'rulesVersion', 'createdAt', 'expiresAt'] as const) if (typeof item[field] !== 'string' || item[field]!.length > 160) return null;
  return item as ScoreSubmission;
}

export function validateRankedScore(submission: ScoreSubmission, challenge: DailyChallenge, serverTime: string): ValidationResult {
  if (!challengeIsActive(challenge, serverTime)) return { valid: false, code: 'CHALLENGE_EXPIRED' };
  if (submission.challengeId !== challenge.challengeId || submission.game !== challenge.game || submission.mode !== challenge.mode) return { valid: false, code: 'CHALLENGE_MISMATCH' };
  if (submission.seed !== challenge.seed) return { valid: false, code: 'WRONG_SEED' };
  if (submission.gameVersion !== challenge.gameVersion || submission.rulesVersion !== challenge.rulesVersion) return { valid: false, code: 'WRONG_VERSION' };
  const rules = advancedModes[submission.game]; const seconds = Math.max(0.001, submission.durationMs / 1000);
  if (submission.durationMs < rules.minimumDurationMs || submission.score > rules.scoreLimit || submission.score / seconds > rules.plausibleScorePerSecond) return { valid: false, code: 'IMPOSSIBLE_SCORE' };
  return { valid: true };
}

export function validateWeeklyScore(submission: ScoreSubmission, challenge: WeeklyChallenge, serverTime: string): ValidationResult {
  if (!challengeIsActive(challenge, serverTime)) return { valid: false, code: 'CHALLENGE_EXPIRED' };
  if (submission.challengeId !== challenge.challengeId || !challenge.games.includes(submission.game) || submission.mode !== advancedModes[submission.game].id) return { valid: false, code: 'CHALLENGE_MISMATCH' };
  if (submission.seed !== challenge.seeds[submission.game]) return { valid: false, code: 'WRONG_SEED' };
  const rules = advancedModes[submission.game]; if (submission.gameVersion !== rules.gameVersion || submission.rulesVersion !== rules.rulesVersion) return { valid: false, code: 'WRONG_VERSION' };
  const seconds = Math.max(0.001, submission.durationMs / 1000); if (submission.durationMs < rules.minimumDurationMs || submission.score > rules.scoreLimit || submission.score / seconds > rules.plausibleScorePerSecond) return { valid: false, code: 'IMPOSSIBLE_SCORE' };
  return { valid: true };
}
