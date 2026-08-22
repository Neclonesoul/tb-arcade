<script lang="ts">
  import { onMount } from 'svelte';
  import { generateDailyChallenge, generateWeeklyChallenge } from '@/lib/v2/challenges';
  import { arcadeApi, type BootstrapPayload } from '@/lib/v2/api';
  import { browserStore } from '@/lib/storage/store';
  import { getGame } from '@/games/registry';
  import { advancedModes } from '@/lib/v2/rules';
  import { syncScoreQueue } from '@/lib/v2/sync';
  import { initialLeaderboardState, refreshLeaderboard, type LeaderboardViewState } from '@/lib/v2/leaderboard-state';

  const initial = new Date().toISOString();
  let data: BootstrapPayload = $state({ serverTime: initial, daily: generateDailyChallenge(initial), weekly: generateWeeklyChallenge(initial), release: null });
  let board: LeaderboardViewState = $state(initialLeaderboardState); let networkOffline = $state(false); let best: number | null = $state(null); let countdown = $state('—'); let timer = 0; let refreshTimer = 0; let refreshing = false;
  let game = $derived(getGame(data.daily.game)!); let mode = $derived(advancedModes[data.daily.game]);
  function tick(): void { const remaining = Math.max(0, Date.parse(data.daily.endsAt) - Date.now()); const seconds = Math.floor(remaining / 1000); countdown = `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; }
  onMount(() => {
    const store = browserStore(); best = store.record(data.daily.game).modeBests[data.daily.mode] ?? null; tick(); timer = window.setInterval(tick, 1000);
    networkOffline = !navigator.onLine;
    if (networkOffline) board = { ...board, availability: 'unavailable' };
    void syncScoreQueue(store);
    let active = true;
    const refreshWorld = async (): Promise<void> => {
      const next = await refreshLeaderboard(() => arcadeApi.leaderboard(data.daily.game, 'daily', store.identity()), board);
      if (!active) return;
      board = next;
      networkOffline = board.availability === 'unavailable' && !navigator.onLine;
    };
    const refresh = async (): Promise<void> => {
      if (refreshing) return; refreshing = true;
      try {
        const remote = await arcadeApi.bootstrap();
        if (!active) return;
        data = remote; best = store.record(remote.daily.game).modeBests[remote.daily.mode] ?? null;
        await refreshWorld();
      } catch {
        if (active) { board = { ...board, availability: 'unavailable' }; networkOffline = !navigator.onLine; }
      } finally { refreshing = false; }
    };
    const online = (): void => { networkOffline = false; void syncScoreQueue(store).finally(() => refresh()); };
    const offline = (): void => { networkOffline = true; board = { ...board, availability: 'unavailable' }; };
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    void refresh();
    refreshTimer = window.setInterval(() => { void (board.availability === 'unavailable' ? refresh() : refreshWorld()); }, 30_000);
    return () => { active = false; window.clearInterval(timer); window.clearInterval(refreshTimer); window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  });
</script>

<section class="daily" style={`--daily:${game.accent}`} aria-labelledby="daily-title">
  <div class="daily-label"><span>TODAY / {data.daily.date.slice(5).replace('-', '·')}</span><span class:offline={board.availability === 'unavailable'}>{board.availability === 'connected' ? `NEXT ${countdown}` : board.availability === 'loading' ? 'CONNECTING' : networkOffline ? 'OFFLINE · CACHED RULES' : 'CONNECTED DATA UNAVAILABLE'}</span></div>
  <div class="daily-body">
    <div><p>{game.number} / {game.title}</p><h2 id="daily-title">{mode.title}</h2><span>ONE WORLD · SAME RULES · EVERYONE</span></div>
    <dl><div><dt>YOUR BEST</dt><dd>{best === null ? '—' : best.toLocaleString()}</dd></div><div><dt>WORLD BEST</dt><dd>{board.availability === 'connected' ? board.worldBest === null ? 'NO SCORES' : board.worldBest.score.toLocaleString() : board.availability === 'loading' ? '…' : networkOffline ? 'OFFLINE' : 'UNAVAILABLE'}</dd></div><div><dt>YOUR RANK</dt><dd>{board.availability === 'connected' ? board.playerRank === null ? 'UNRANKED' : `#${board.playerRank}` : '—'}</dd></div></dl>
  </div>
  <a href={`/challenge/${data.daily.date}/`}>PLAY DAILY <span>→</span></a>
  <a class="weekly-link" href="/weekly/">{data.weekly.week} · ARCADE SIX <span>WEEKLY →</span></a>
</section>

<style>
  .daily{margin-bottom:34px;border:1px solid color-mix(in srgb,var(--daily) 42%,var(--line));border-radius:8px;background:linear-gradient(145deg,color-mix(in srgb,var(--daily) 6%,transparent),rgba(255,255,255,.01));overflow:hidden}.daily-label,.daily-body{display:flex;justify-content:space-between;gap:20px}.daily-label{padding:13px 16px;border-bottom:1px solid var(--line);color:var(--muted);font:700 .52rem/1 var(--mono);letter-spacing:.13em}.daily-label span:first-child{color:var(--daily)}.offline{color:var(--warning)}.daily-body{align-items:end;padding:25px 22px}.daily-body p,.daily-body span{margin:0;color:var(--muted);font:700 .55rem/1.4 var(--mono);letter-spacing:.13em}.daily-body h2{margin:7px 0 9px;font-size:clamp(1.8rem,7vw,3.4rem);line-height:.9;letter-spacing:-.055em}.daily dl{display:grid;grid-template-columns:repeat(3,minmax(78px,1fr));gap:18px;margin:0}.daily dl div{display:grid;gap:6px}.daily dt{color:var(--muted);font:700 .5rem/1 var(--mono);letter-spacing:.13em}.daily dd{margin:0;text-align:right;font:800 clamp(.68rem,2.4vw,1rem)/1 var(--mono);font-variant-numeric:tabular-nums}.daily>a{display:flex;justify-content:space-between;padding:16px 22px;border-top:1px solid var(--line);color:#080b0d;background:var(--daily);font:850 .64rem/1 var(--mono);letter-spacing:.14em;text-decoration:none}.daily>a.weekly-link{background:transparent;color:var(--muted);font-size:.52rem}.daily>a.weekly-link span{color:var(--text)}.daily>a:active{filter:brightness(.88)}@media(max-width:600px){.daily-body{align-items:start;flex-direction:column}.daily dl{width:100%;gap:9px}.daily dd{text-align:left}.daily-label span:last-child{max-width:165px;text-align:right}}
</style>
