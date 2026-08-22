import { difficulty01 } from '@/lib/game/difficulty';
import { clamp } from '@/lib/game/math';

export const REACTOR_MELTDOWN_RULES_VERSION = 'reactor/3' as const;

export interface MeltdownDifficulty {
  pressure: number;
  gaugeCount: 1 | 2 | 3;
  safeWidth: number;
  speed: number;
  driftAmplitude: number;
  healthDrain: number;
  missPenalty: number;
  recovery: number;
  phase: 'CALIBRATION' | 'LOAD RISING' | 'DUAL CONTROL' | 'MELTDOWN';
}

export function meltdownDifficulty(elapsedSeconds: number, stabilisations: number): MeltdownDifficulty {
  const elapsed = Math.max(0, elapsedSeconds);
  const hits = Math.max(0, Math.floor(stabilisations));
  const pressure = clamp(difficulty01(elapsed, 55) * 0.55 + difficulty01(hits, 10) * 0.45, 0, 1);
  const gaugeCount: 1 | 2 | 3 = elapsed >= 38 && hits >= 12 ? 3 : elapsed >= 12 && hits >= 4 ? 2 : 1;
  const phase = gaugeCount === 3 ? 'MELTDOWN' : gaugeCount === 2 ? 'DUAL CONTROL' : pressure >= 0.22 ? 'LOAD RISING' : 'CALIBRATION';
  return {
    pressure,
    gaugeCount,
    safeWidth: 0.34 - pressure * 0.205,
    speed: 0.3 + pressure * 0.75,
    driftAmplitude: 0.04 + pressure * 0.22,
    healthDrain: 3.2 + pressure * 7.8 + (gaugeCount - 1) * 1.4,
    missPenalty: 4 + pressure * 8,
    recovery: 12 - pressure * 5,
    phase
  };
}
