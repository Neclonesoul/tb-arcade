import type { GameId } from '@/games/registry';
import type { GameModeId } from './model';

export interface RankedScore { publicId: string; alias: string | null; score: number; durationMs: number; createdAt: string }
export interface RankedEntry extends RankedScore { rank: number }

export interface LeaderboardScope {
  game: GameId;
  mode: GameModeId;
  challengeId: string | null;
  gameVersion: string;
  rulesVersion: string;
}

export interface RankedRun extends RankedScore, Omit<LeaderboardScope, 'challengeId'> {
  runId: string;
  playerKey: string;
  challengeId: string;
  status: 'valid' | 'invalid';
}

export function compareRankedScores(a: RankedScore, b: RankedScore): number {
  return b.score - a.score || a.durationMs - b.durationMs || a.createdAt.localeCompare(b.createdAt) || a.publicId.localeCompare(b.publicId);
}

export function rankScores(input: readonly RankedScore[]): RankedEntry[] {
  return [...input].sort(compareRankedScores).map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export function rankRunsForScope(input: readonly RankedRun[], scope: LeaderboardScope): RankedEntry[] {
  const bestByPlayer = new Map<string, RankedRun>();
  for (const run of input) {
    if (run.status !== 'valid' || run.game !== scope.game || run.mode !== scope.mode || run.gameVersion !== scope.gameVersion || run.rulesVersion !== scope.rulesVersion || (scope.challengeId !== null && run.challengeId !== scope.challengeId)) continue;
    const current = bestByPlayer.get(run.playerKey);
    const comparison = current ? compareRankedScores(run, current) : -1;
    if (!current || comparison < 0 || (comparison === 0 && run.runId.localeCompare(current.runId) < 0)) bestByPlayer.set(run.playerKey, run);
  }
  return rankScores([...bestByPlayer.values()]);
}
