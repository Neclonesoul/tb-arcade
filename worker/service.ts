import { generateDailyChallenge, generateWeeklyChallenge } from '@/lib/v2/challenges';
import { validateAlias } from '@/lib/v2/identity';
import type { PlayerIdentity, ScoreSubmission } from '@/lib/v2/model';
import type { LeaderboardScope } from '@/lib/v2/ranking';
import { parseSubmission, validateRankedScore, validateWeeklyScore } from '@/lib/v2/validation';
import type { ArcadeRepository, PlayerRow } from './repository';

export interface ServiceError { status: number; code: string; message: string }
export type ServiceResult<T> = { ok: true; value: T } | { ok: false; error: ServiceError };
const fail = (status: number, code: string, message: string): ServiceResult<never> => ({ ok: false, error: { status, code, message } });

export async function hashCredential(value: string): Promise<string> { const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)); return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join(''); }

function identityValid(identity: PlayerIdentity): boolean {
  return /^pl_[A-Z2-9]{26}$/.test(identity.internalId) && /^[A-Z2-9]{3}-[A-Z2-9]{3}$/.test(identity.publicId) && /^[A-Z2-9]{48}$/.test(identity.credential) && Number.isFinite(Date.parse(identity.createdAt));
}

export async function registerPlayer(repo: ArcadeRepository, input: unknown): Promise<ServiceResult<{ publicId: string; alias: string | null }>> {
  if (!input || typeof input !== 'object' || !identityValid(input as PlayerIdentity)) return fail(400, 'MALFORMED_IDENTITY', 'Player identity is invalid.');
  const identity = input as PlayerIdentity; const existing = await repo.getPlayer(identity.internalId); const credentialHash = await hashCredential(identity.credential);
  if (existing) { if (existing.credentialHash !== credentialHash) return fail(401, 'INVALID_CREDENTIAL', 'Player credential is invalid.'); return { ok: true, value: { publicId: existing.publicId, alias: existing.alias } }; }
  const alias = identity.alias === null ? null : validateAlias(identity.alias); if (alias !== null && !alias.valid) return fail(400, 'INVALID_ALIAS', 'Alias is invalid.');
  await repo.createPlayer({ internalId: identity.internalId, publicId: identity.publicId, alias: alias === null ? null : alias.value, credentialHash, createdAt: identity.createdAt });
  return { ok: true, value: { publicId: identity.publicId, alias: alias === null ? null : alias.value } };
}

export async function authenticate(repo: ArcadeRepository, internalId: string | null, credential: string | null): Promise<ServiceResult<PlayerRow>> {
  if (!internalId || !credential) return fail(401, 'AUTH_REQUIRED', 'Player identity is required.'); const player = await repo.getPlayer(internalId);
  if (!player || player.credentialHash !== await hashCredential(credential)) return fail(401, 'INVALID_CREDENTIAL', 'Player credential is invalid.'); return { ok: true, value: player };
}

export async function setAlias(repo: ArcadeRepository, player: PlayerRow, input: unknown): Promise<ServiceResult<{ alias: string | null }>> {
  if (!input || typeof input !== 'object') return fail(400, 'MALFORMED_ALIAS', 'Alias is invalid.'); const raw = (input as { alias?: unknown }).alias;
  if (raw === null) { await repo.updateAlias(player.internalId, null); return { ok: true, value: { alias: null } }; }
  if (typeof raw !== 'string') return fail(400, 'MALFORMED_ALIAS', 'Alias is invalid.'); const result = validateAlias(raw);
  if (!result.valid) return fail(400, 'INVALID_ALIAS', 'Alias is invalid.'); await repo.updateAlias(player.internalId, result.value); return { ok: true, value: { alias: result.value } };
}

export async function bootstrap(repo: ArcadeRepository, now: string): Promise<{ serverTime: string; daily: ReturnType<typeof generateDailyChallenge>; weekly: ReturnType<typeof generateWeeklyChallenge>; release: Awaited<ReturnType<ArcadeRepository['release']>> }> {
  const daily = generateDailyChallenge(now); const weekly = generateWeeklyChallenge(now); await Promise.allSettled([repo.saveDaily(daily), repo.saveWeekly(weekly)]); let release = null;
  try { release = await repo.release(); } catch { /* bootstrap remains available */ }
  return { serverTime: now, daily, weekly, release };
}

function submissionScope(submission: Pick<ScoreSubmission, 'game' | 'mode' | 'challengeId' | 'gameVersion' | 'rulesVersion'>): LeaderboardScope {
  return { game: submission.game, mode: submission.mode, challengeId: submission.challengeId, gameVersion: submission.gameVersion, rulesVersion: submission.rulesVersion };
}

export async function submitScore(repo: ArcadeRepository, player: PlayerRow, raw: unknown, now: string): Promise<ServiceResult<{ duplicate: boolean; rank: number | null; total: number }>> {
  const submission = parseSubmission(raw); if (!submission) return fail(400, 'MALFORMED_SCORE', 'Score submission is invalid.');
  const duplicate = await repo.duplicate(submission.runId); if (duplicate) { const board = await repo.leaderboard(submissionScope(duplicate), player.internalId, 50); return { ok: true, value: { duplicate: true, rank: board.playerRank, total: board.total } }; }
  const since = new Date(Date.parse(now) - 10 * 60_000).toISOString(); if (await repo.recentSubmissionCount(player.internalId, since) >= 60) return fail(429, 'RATE_LIMITED', 'Too many score submissions.');
  const validation = submission.challengeId.startsWith('weekly:') ? validateWeeklyScore(submission, generateWeeklyChallenge(now), now) : validateRankedScore(submission, generateDailyChallenge(now), now);
  if (!validation.valid) return fail(validation.code === 'CHALLENGE_EXPIRED' ? 409 : 422, validation.code ?? 'INVALID_SCORE', 'Score could not be accepted.');
  await repo.insertScore(player, submission as ScoreSubmission, 'valid', now); const board = await repo.leaderboard(submissionScope(submission), player.internalId, 50);
  return { ok: true, value: { duplicate: false, rank: board.playerRank, total: board.total } };
}
