export interface RankedScore { publicId: string; alias: string | null; score: number; durationMs: number; createdAt: string }
export interface RankedEntry extends RankedScore { rank: number }

export function rankScores(input: readonly RankedScore[]): RankedEntry[] {
  return [...input].sort((a, b) => b.score - a.score || a.durationMs - b.durationMs || a.createdAt.localeCompare(b.createdAt) || a.publicId.localeCompare(b.publicId)).map((entry, index) => ({ ...entry, rank: index + 1 }));
}
