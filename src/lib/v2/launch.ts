import type { GameId } from '@/games/registry';
import type { GameRunOptions } from '@/lib/game/types';
import { advancedModes, isModeForGame } from './rules';

export function runOptionsFromUrl(game: GameId, url: URL): GameRunOptions {
  const mode = url.searchParams.get('mode') ?? 'classic';
  if (!isModeForGame(game, mode) || mode === 'classic') return { mode: 'classic' };
  const rules = advancedModes[game]; const seed = url.searchParams.get('seed') ?? ''; const challengeId = url.searchParams.get('challenge') ?? ''; const expiresAt = url.searchParams.get('expires') ?? '';
  const ranked = /^[a-f0-9]{8}$/.test(seed) && challengeId.length <= 160 && challengeId.length > 0 && Number.isFinite(Date.parse(expiresAt));
  return { mode: rules.id, ranked, gameVersion: rules.gameVersion, rulesVersion: rules.rulesVersion, ...(ranked ? { seed, challengeId, expiresAt } : {}), ...(ranked && challengeId.startsWith('daily:') ? { dailyId: challengeId } : {}), ...(ranked && challengeId.startsWith('weekly:') ? { weeklyId: challengeId } : {}) };
}
