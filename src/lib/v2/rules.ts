import type { GameId } from '@/games/registry';
import { REACTOR_MELTDOWN_RULES_VERSION } from '@/games/reactor/rules';
import type { AdvancedModeId, GameModeId } from './model';

export type RuleProfile = 'standard' | 'dense' | 'unstable' | 'rapid' | 'fixed' | 'traffic' | 'target';
export interface ModeRules {
  game: GameId;
  id: AdvancedModeId;
  title: string;
  instruction: string;
  gameVersion: '2.0.0';
  rulesVersion: string;
  profile: RuleProfile;
  durationSeconds: number | null;
  scoreLimit: number;
  minimumDurationMs: number;
  plausibleScorePerSecond: number;
}

export const advancedModes: Readonly<Record<GameId, ModeRules>> = {
  'void-drop': { game: 'void-drop', id: 'daily-descent', title: 'DAILY DESCENT', instruction: 'One world. Avoid everything for 60 seconds.', gameVersion: '2.0.0', rulesVersion: 'void-drop/2', profile: 'dense', durationSeconds: 60, scoreLimit: 20_000, minimumDurationMs: 500, plausibleScorePerSecond: 350 },
  reactor: { game: 'reactor', id: 'meltdown', title: 'MELTDOWN', instruction: 'Stabilise every failing gauge.', gameVersion: '2.0.0', rulesVersion: REACTOR_MELTDOWN_RULES_VERSION, profile: 'unstable', durationSeconds: null, scoreLimit: 100_000, minimumDurationMs: 1_000, plausibleScorePerSecond: 1_200 },
  signal: { game: 'signal', id: 'burst', title: 'BURST', instruction: 'Decode rapid transmissions for 90 seconds.', gameVersion: '2.0.0', rulesVersion: 'signal/2', profile: 'rapid', durationSeconds: 90, scoreLimit: 2_000, minimumDurationMs: 1_000, plausibleScorePerSecond: 25 },
  'stack-01': { game: 'stack-01', id: 'precision', title: 'PRECISION', instruction: 'Place exactly 25 blocks.', gameVersion: '2.0.0', rulesVersion: 'stack-01/2', profile: 'fixed', durationSeconds: null, scoreLimit: 25_000, minimumDurationMs: 1_000, plausibleScorePerSecond: 1000 },
  'lane-90': { game: 'lane-90', id: 'time-trial', title: 'TIME TRIAL', instruction: 'Clear the fixed road as quickly as possible.', gameVersion: '2.0.0', rulesVersion: 'lane-90/2', profile: 'traffic', durationSeconds: 90, scoreLimit: 1_000_000, minimumDurationMs: 5_000, plausibleScorePerSecond: 200_000 },
  orbit: { game: 'orbit', id: 'rendezvous', title: 'RENDEZVOUS', instruction: 'Match the target orbit.', gameVersion: '2.0.0', rulesVersion: 'orbit/2', profile: 'target', durationSeconds: 90, scoreLimit: 100_000, minimumDurationMs: 1_000, plausibleScorePerSecond: 2_000 }
};

export const allModes: readonly GameModeId[] = ['classic', ...Object.values(advancedModes).map((mode) => mode.id)];
export function modeForGame(game: GameId): ModeRules { return advancedModes[game]; }
export function isModeForGame(game: GameId, mode: string): boolean { return mode === 'classic' || advancedModes[game].id === mode; }
