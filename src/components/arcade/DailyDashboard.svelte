<script lang="ts">
  import { onMount } from 'svelte';
  import { generateDailyChallenge, generateWeeklyChallenge } from '@/lib/v2/challenges';
  import { arcadeApi, type BootstrapPayload } from '@/lib/v2/api';
  import { browserStore } from '@/lib/storage/store';
  import { getGame } from '@/games/registry';
  import { advancedModes } from '@/lib/v2/rules';
  import { syncScoreQueue } from '@/lib/v2/sync';

  const initial = new Date().toISOString();
  let data: BootstrapPayload = $state({ serverTime: initial, daily: generateDailyChallenge(initial), weekly: generateWeeklyChallenge(initial), release: null });
  let connected = $state(false); let rank: number | null = $state(null); let best: number | null = $state(null); let countdown = $state('—'); let timer = 0;
  let game = $derived(getGame(data.daily.game)!); let mode = $derived(advancedModes[data.daily.game]);
  function tick(): void { const remaining = Math.max(0, Date.parse(data.daily.endsAt) - Date.now()); const seconds = Math.floor(remaining / 1000); countdown = `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`; }
  onMount(() => {
    const store = browserStore(); best = store.record(data.daily.game).modeBests[data.daily.mode] ?? null; tick(); timer = window.setInterval(tick, 1000);
    void syncScoreQueue(store);
    void arcadeApi.bootstrap().then(async (remote) => { data = remote; connected = true; best = store.record(remote.daily.game).modeBests[remote.daily.mode] ?? null; const board = await arcadeApi.leaderboard(remote.daily.game, 'daily', store.identity()); rank = board.playerRank; }).catch(() => { connected = false; });
    return () => window.clearInterval(timer);
  });
</script>

<section class="daily" style={`--daily:${game.accent}`} aria-labelledby="daily-title">
  <div class="daily-label"><span>TODAY / {data.daily.date.slice(5).replace('-', '·')}</span><span class:offline={!connected}>{connected ? `NEXT ${countdown}` : 'OFFLINE · CACHED RULES'}</span></div>
  <div class="daily-body">
    <div><p>{game.number} / {game.title}</p><h2 id="daily-title">{mode.title}</h2><span>ONE WORLD · SAME RULES · EVERYONE</span></div>
    <dl><div><dt>YOUR BEST</dt><dd>{best === null ? '—' : best.toLocaleString()}</dd></div><div><dt>WORLD</dt><dd>{connected ? rank === null ? '—' : `#${rank}` : 'OFFLINE'}</dd></div></dl>
  </div>
  <a href={`/challenge/${data.daily.date}/`}>PLAY DAILY <span>→</span></a>
  <a class="weekly-link" href="/weekly/">{data.weekly.week} · ARCADE SIX <span>WEEKLY →</span></a>
</section>

<style>
  .daily{margin-bottom:34px;border:1px solid color-mix(in srgb,var(--daily) 42%,var(--line));border-radius:8px;background:linear-gradient(145deg,color-mix(in srgb,var(--daily) 6%,transparent),rgba(255,255,255,.01));overflow:hidden}.daily-label,.daily-body{display:flex;justify-content:space-between;gap:20px}.daily-label{padding:13px 16px;border-bottom:1px solid var(--line);color:var(--muted);font:700 .52rem/1 var(--mono);letter-spacing:.13em}.daily-label span:first-child{color:var(--daily)}.offline{color:var(--warning)}.daily-body{align-items:end;padding:25px 22px}.daily-body p,.daily-body span{margin:0;color:var(--muted);font:700 .55rem/1.4 var(--mono);letter-spacing:.13em}.daily-body h2{margin:7px 0 9px;font-size:clamp(1.8rem,7vw,3.4rem);line-height:.9;letter-spacing:-.055em}.daily dl{display:flex;gap:24px;margin:0}.daily dl div{display:grid;gap:6px}.daily dt{color:var(--muted);font:700 .5rem/1 var(--mono);letter-spacing:.13em}.daily dd{margin:0;text-align:right;font:800 1rem/1 var(--mono);font-variant-numeric:tabular-nums}.daily>a{display:flex;justify-content:space-between;padding:16px 22px;border-top:1px solid var(--line);color:#080b0d;background:var(--daily);font:850 .64rem/1 var(--mono);letter-spacing:.14em;text-decoration:none}.daily>a.weekly-link{background:transparent;color:var(--muted);font-size:.52rem}.daily>a.weekly-link span{color:var(--text)}.daily>a:active{filter:brightness(.88)}@media(max-width:600px){.daily-body{align-items:start;flex-direction:column}.daily dl{width:100%;justify-content:space-between}.daily dd{text-align:left}.daily-label span:last-child{max-width:150px;text-align:right}}
</style>
