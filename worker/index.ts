import { gameIds } from '@/games/registry';
import { advancedModes } from '@/lib/v2/rules';
import { D1ArcadeRepository } from './repository';
import { authenticate, bootstrap, registerPlayer, setAlias, submitScore, type ServiceResult } from './service';
import type { Env } from './types';

const API = '/api/v1';
const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' };
function json(value: unknown, status = 200, extra: HeadersInit = {}): Response { return new Response(JSON.stringify(value), { status, headers: { ...headers, ...extra } }); }
function result<T>(value: ServiceResult<T>): Response { return value.ok ? json(value.value) : json({ error: { code: value.error.code, message: value.error.message } }, value.error.status); }
async function body(request: Request): Promise<unknown> { try { return await request.json(); } catch { return null; } }
function authHeaders(request: Request): [string | null, string | null] { return [request.headers.get('x-player-id'), request.headers.get('x-player-credential')]; }

async function api(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url); const repo = new D1ArcadeRepository(env.DB); const now = new Date().toISOString();
  try {
    if (request.method === 'GET' && url.pathname === `${API}/bootstrap`) return json(await bootstrap(repo, now), 200, { 'cache-control': 'public, max-age=30, s-maxage=60' });
    if (request.method === 'GET' && url.pathname === `${API}/challenge/today`) return json((await bootstrap(repo, now)).daily, 200, { 'cache-control': 'public, max-age=30, s-maxage=60' });
    if (request.method === 'GET' && url.pathname === `${API}/challenge/week`) return json((await bootstrap(repo, now)).weekly, 200, { 'cache-control': 'public, max-age=120, s-maxage=300' });
    if (request.method === 'POST' && url.pathname === `${API}/player`) return result(await registerPlayer(repo, await body(request)));
    if (request.method === 'PATCH' && url.pathname === `${API}/player`) { const auth = await authenticate(repo, ...authHeaders(request)); return auth.ok ? result(await setAlias(repo, auth.value, await body(request))) : result(auth); }
    if (request.method === 'POST' && url.pathname === `${API}/scores`) { const auth = await authenticate(repo, ...authHeaders(request)); return auth.ok ? result(await submitScore(repo, auth.value, await body(request), now)) : result(auth); }
    const leaderboard = url.pathname.match(new RegExp(`^${API}/leaderboards/([^/]+)(?:/(daily|weekly))?$`));
    if (request.method === 'GET' && leaderboard) {
      const game = leaderboard[1]!; if (!gameIds.includes(game as (typeof gameIds)[number])) return json({ error: { code: 'UNKNOWN_GAME', message: 'Game is unknown.' } }, 404);
      const scope = leaderboard[2]; const connected = scope ? await bootstrap(repo, now) : null; const challengeId = scope === 'daily' ? connected!.daily.challengeId : scope === 'weekly' ? connected!.weekly.challengeId : null; const rules = advancedModes[game as (typeof gameIds)[number]]; const [playerId, credential] = authHeaders(request); let verifiedId: string | null = null;
      if (playerId && credential) { const auth = await authenticate(repo, playerId, credential); if (auth.ok) verifiedId = auth.value.internalId; }
      return json(await repo.leaderboard({ game: rules.game, mode: rules.id, challengeId, gameVersion: rules.gameVersion, rulesVersion: rules.rulesVersion }, verifiedId, 50), 200, { 'cache-control': verifiedId ? 'private, no-store' : 'public, max-age=20, s-maxage=30' });
    }
    const publicPlayer = url.pathname.match(new RegExp(`^${API}/player/([A-Z2-9]{3}-[A-Z2-9]{3})$`));
    if (request.method === 'GET' && publicPlayer) { const player = await repo.getPublicPlayer(publicPlayer[1]!); return player ? json(player) : json({ error: { code: 'PLAYER_NOT_FOUND', message: 'Player was not found.' } }, 404); }
    if (request.method === 'GET' && url.pathname === `${API}/releases`) return json({ release: await repo.release() }, 200, { 'cache-control': 'public, max-age=300, s-maxage=900' });
    if (request.method === 'GET' && url.pathname === `${API}/status`) { await repo.release(); return json({ status: 'ok', database: 'ok', version: '2.0.0', serverTime: now }); }
    return json({ error: { code: 'NOT_FOUND', message: 'API route was not found.' } }, 404);
  } catch { return json({ error: { code: 'SERVICE_UNAVAILABLE', message: 'Connected services are temporarily unavailable.' } }, 503); }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url); if (url.pathname.startsWith('/api/')) { const started = Date.now(); const response = await api(request, env); console.log(JSON.stringify({ route: url.pathname, method: request.method, status: response.status, durationMs: Date.now() - started })); return response; }
    if (/^\/challenge\/\d{4}-\d{2}-\d{2}\/?$/.test(url.pathname)) { url.pathname = '/challenge/'; return env.ASSETS.fetch(new Request(url, request)); }
    return env.ASSETS.fetch(request);
  }
};
