import { clamp } from './math';

export function difficulty01(score: number, ramp = 60): number {
  return clamp(1 - Math.exp(-Math.max(0, score) / ramp), 0, 1);
}

export function reactionWindow(score: number): number {
  return Math.max(0.38, 0.72 - difficulty01(score, 45) * 0.34);
}

export function safeGap(width: number, score: number): number {
  return Math.max(width * 0.26, width * (0.58 - difficulty01(score, 90) * 0.28));
}
