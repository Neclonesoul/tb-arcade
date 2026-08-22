import type { PlayerIdentity, ScoreSubmission } from './model';

const API = '/api/v1';
const TIMEOUT_MS = 5_000;
export interface ApiError { code: string; message: string; status: number }
export class ArcadeApiError extends Error { constructor(public readonly detail: ApiError) { super(detail.message); } }

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API}${path}`, { ...init, signal: controller.signal, headers: { accept: 'application/json', ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers } });
    const payload = await response.json() as T | { error?: { code?: string; message?: string } };
    if (!response.ok) { const error = 'error' in (payload as object) ? (payload as { error?: { code?: string; message?: string } }).error : undefined; throw new ArcadeApiError({ code: error?.code ?? 'REQUEST_FAILED', message: error?.message ?? 'Connected service is unavailable.', status: response.status }); }
    return payload as T;
  } catch (error) { if (error instanceof ArcadeApiError) throw error; throw new ArcadeApiError({ code: 'NETWORK_UNAVAILABLE', message: 'Connected service is unavailable.', status: 0 }); }
  finally { clearTimeout(timeout); }
}

function auth(identity: PlayerIdentity): HeadersInit { return { 'x-player-id': identity.internalId, 'x-player-credential': identity.credential }; }
export interface BootstrapPayload { serverTime: string; daily: import('./challenges').DailyChallenge; weekly: import('./challenges').WeeklyChallenge; release: { version: string; publishedAt: string; notes: string } | null }
export interface LeaderboardScore { publicId: string; alias: string | null; score: number; durationMs: number; createdAt: string; rank: number }
export interface LeaderboardPayload { entries: LeaderboardScore[]; worldBest: LeaderboardScore | null; playerRank: number | null; playerScore: number | null; total: number }

export const arcadeApi = {
  bootstrap: (): Promise<BootstrapPayload> => request('/bootstrap'),
  register: (identity: PlayerIdentity): Promise<{ publicId: string; alias: string | null }> => request('/player', { method: 'POST', body: JSON.stringify(identity) }),
  setAlias: (identity: PlayerIdentity, alias: string | null): Promise<{ alias: string | null }> => request('/player', { method: 'PATCH', headers: auth(identity), body: JSON.stringify({ alias }) }),
  submit: (identity: PlayerIdentity, score: ScoreSubmission): Promise<{ duplicate: boolean; rank: number | null; total: number }> => request('/scores', { method: 'POST', headers: auth(identity), body: JSON.stringify(score) }),
  leaderboard: (game: string, scope: 'daily' | 'weekly' | 'all' = 'daily', identity?: PlayerIdentity): Promise<LeaderboardPayload> => request(`/leaderboards/${encodeURIComponent(game)}${scope === 'all' ? '' : `/${scope}`}`, { headers: identity ? auth(identity) : {} }),
  player: (publicId: string): Promise<{ publicId: string; alias: string | null; createdAt: string }> => request(`/player/${encodeURIComponent(publicId)}`)
};
