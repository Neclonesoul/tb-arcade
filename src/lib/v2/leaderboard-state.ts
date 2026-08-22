import type { LeaderboardPayload, LeaderboardScore } from './api';

export type LeaderboardAvailability = 'loading' | 'connected' | 'unavailable';

export interface LeaderboardViewState {
  availability: LeaderboardAvailability;
  worldBest: LeaderboardScore | null;
  playerRank: number | null;
  playerScore: number | null;
  total: number;
}

export const initialLeaderboardState: LeaderboardViewState = {
  availability: 'loading',
  worldBest: null,
  playerRank: null,
  playerScore: null,
  total: 0
};

export async function refreshLeaderboard(
  load: () => Promise<LeaderboardPayload>,
  previous: LeaderboardViewState = initialLeaderboardState
): Promise<LeaderboardViewState> {
  try {
    const payload = await load();
    return {
      availability: 'connected',
      worldBest: payload.worldBest ?? payload.entries[0] ?? null,
      playerRank: payload.playerRank,
      playerScore: payload.playerScore,
      total: payload.total
    };
  } catch {
    return { ...previous, availability: 'unavailable' };
  }
}
