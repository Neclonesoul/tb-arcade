<script lang="ts">
  import { onMount } from 'svelte';
  import type { GameId, GameMeta } from '@/games/registry';
  import { GameRuntime } from '@/lib/game/runtime';
  import type { GameFactory, RuntimeSnapshot } from '@/lib/game/types';
  import { runOptionsFromUrl } from '@/lib/v2/launch';
  import { advancedModes } from '@/lib/v2/rules';
  import { browserStore } from '@/lib/storage/store';
  import { syncScoreQueue } from '@/lib/v2/sync';

  let { game }: { game: GameMeta } = $props();
  let canvas: HTMLCanvasElement;
  let runtime: GameRuntime | undefined;
  let state: RuntimeSnapshot = $state({ phase: 'ready', score: 0, best: null, message: '', newBest: false, mode: 'classic', runId: null, rewards: null, submission: null });
  let error = $state('');
  let sound = $state(true);
  let rankState = $state('');
  let syncedRun = '';

  const loaders: Record<GameId, () => Promise<{ createGame: GameFactory }>> = {
    'void-drop': () => import('@/games/void-drop/game'),
    reactor: () => import('@/games/reactor/game'),
    signal: () => import('@/games/signal/game'),
    'stack-01': () => import('@/games/stack-01/game'),
    'lane-90': () => import('@/games/lane-90/game'),
    orbit: () => import('@/games/orbit/game')
  };

  onMount(() => {
    let disposed = false;
    void loaders[game.id]().then(({ createGame }) => {
      if (disposed) return;
      try {
        runtime = new GameRuntime(canvas, game.id, createGame, runOptionsFromUrl(game.id, new URL(location.href)));
        sound = runtime.settings.sound;
        return runtime.subscribe((next) => { state = next; if (next.phase === 'over' && next.submission === 'queued' && next.runId && next.runId !== syncedRun) { syncedRun = next.runId; rankState = 'QUEUED'; void syncScoreQueue(browserStore()).then((summary) => { rankState = summary.pending ? 'QUEUED' : summary.rejected || summary.expired ? 'LOCAL ONLY' : 'SUBMITTED'; }); } });
      } catch { error = 'CANVAS 2D IS REQUIRED TO PLAY.'; }
    }).then((unsubscribe) => {
      if (disposed) unsubscribe?.();
    }).catch(() => { error = 'GAME INITIALISATION FAILED.'; });
    return () => { disposed = true; runtime?.destroy(); };
  });

  function start(): void { runtime?.start(); canvas?.focus(); }
  function pause(): void { state.phase === 'paused' ? runtime?.resume() : runtime?.pause(); }
  function toggleSound(): void { if (!runtime) return; sound = runtime.updateSettings({ sound: !sound }).sound; }
  async function share(): Promise<void> {
    const text = `${game.title} — ${state.score.toLocaleString()}${state.mode === 'classic' ? '' : '\nTODAY'}\nTB–ARCADE`;
    try { if (navigator.share) await navigator.share({ text, url: location.href }); else await navigator.clipboard.writeText(`${text}\n${location.href}`); } catch { /* user cancelled */ }
  }
</script>

<section class="machine" style={`--game-accent:${game.accent}`} aria-label={`${game.title} game`}>
  <div class="machine-bar">
    <a class="machine-action" href="/" aria-label="Return to arcade">← <span>ARCADE</span></a>
    <div class="live-score" aria-live="polite"><small>SCORE</small><strong>{state.score.toLocaleString()}</strong></div>
    <div class="machine-actions">
      <button class="machine-action" on:click={toggleSound} aria-label={`Sound ${sound ? 'on' : 'off'}`}>{sound ? 'SOUND' : 'MUTED'}</button>
      <button class="machine-action" on:click={pause} aria-label={state.phase === 'paused' ? 'Resume game' : 'Pause game'} disabled={state.phase === 'ready' || state.phase === 'over'}>{state.phase === 'paused' ? 'RESUME' : 'PAUSE'}</button>
    </div>
  </div>
  <div class="viewport">
    <canvas bind:this={canvas} tabindex="0" aria-label={`${game.title}. ${game.mechanic}`}></canvas>
    {#if error}
      <div class="game-overlay"><p class="status">SYSTEM ERROR</p><h2>{error}</h2><a class="primary-control" href="/">ARCADE</a></div>
    {:else if state.phase === 'ready'}
      <div class="game-overlay intro">
        <p class="status">{game.number} / {game.title}</p><h1>{state.mode === 'classic' ? game.mechanic : advancedModes[game.id].instruction}</h1>
        {#if state.mode !== 'classic'}<p class="mode-label">{advancedModes[game.id].title}</p>{/if}
        <p class="best-label">BEST <strong>{state.best === null ? '—' : state.best.toLocaleString()}</strong></p>
        <button class="primary-control" on:click={start}>PLAY</button>
      </div>
    {:else if state.phase === 'paused'}
      <div class="game-overlay"><p class="status">PAUSED</p><h2>RUN HELD</h2><button class="primary-control" on:click={() => runtime?.resume()}>RESUME</button><button class="text-control" on:click={() => runtime?.restart()}>RESTART</button></div>
    {:else if state.phase === 'over'}
      <div class="game-overlay over">
        <p class="status">{state.message}</p>{#if state.newBest}<p class="new-best">NEW BEST</p>{/if}
        <div class="score-lockup"><span>SCORE</span><strong>{state.score.toLocaleString()}</strong><span>BEST</span><strong>{state.best?.toLocaleString() ?? '—'}</strong></div>
        {#if state.rewards}<p class="reward">+{state.rewards.arc} ARC · LEVEL {String(state.rewards.level).padStart(2, '0')}</p>{/if}
        {#if state.rewards?.unlocked?.length}<p class="achievement">ACHIEVEMENT · {state.rewards.unlocked[0]?.replaceAll('-', ' ').toUpperCase()}</p>{/if}
        {#if rankState}<p class="rank-state">GLOBAL · {rankState}</p>{/if}
        <button class="primary-control" on:click={() => runtime?.restart()}>RETRY</button>
        <div class="secondary-controls"><button class="text-control" on:click={share}>SHARE</button><a class="text-control" href="/">ARCADE</a></div>
      </div>
    {/if}
    <div class="landscape-note" aria-hidden="true">BEST PLAYED PORTRAIT</div>
  </div>
</section>

<style>
  .machine{width:min(100%,480px);margin:0 auto}.machine-bar{min-height:54px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;padding:7px 4px}.machine-actions{display:flex;justify-content:flex-end;gap:5px}.machine-action{color:var(--muted);background:transparent;border:0;padding:11px 7px;font:650 .62rem/1 var(--mono);letter-spacing:.08em;text-decoration:none}.machine-action:hover,.machine-action:focus-visible{color:var(--text)}.machine-action:disabled{opacity:.25}.live-score{text-align:center;font-family:var(--mono)}.live-score small{display:block;color:var(--muted);font-size:.54rem;letter-spacing:.14em}.live-score strong{font-size:1.05rem;font-variant-numeric:tabular-nums;color:var(--game-accent)}
  .viewport{position:relative;height:min(760px,calc(100dvh - 132px));min-height:540px;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#080b0d;box-shadow:0 20px 70px rgba(0,0,0,.35)}canvas{display:block;width:100%;height:100%;touch-action:none;user-select:none;outline:none}canvas:focus-visible{box-shadow:inset 0 0 0 2px var(--game-accent)}
  .game-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:32px;background:rgba(8,11,13,.84);backdrop-filter:blur(5px)}.game-overlay.intro{background:linear-gradient(180deg,rgba(8,11,13,.62),rgba(8,11,13,.92))}.status{margin:0 0 14px;color:var(--game-accent);font:700 .68rem/1 var(--mono);letter-spacing:.18em}.game-overlay h1,.game-overlay h2{max-width:310px;margin:0 0 22px;font-size:clamp(1.35rem,6vw,2rem);letter-spacing:-.04em}.best-label{display:grid;gap:5px;color:var(--muted);font:650 .58rem/1 var(--mono);letter-spacing:.16em}.best-label strong{color:var(--text);font-size:1.25rem;font-variant-numeric:tabular-nums}.primary-control{min-width:138px;margin-top:22px;padding:15px 26px;border:1px solid var(--game-accent);border-radius:3px;background:var(--game-accent);color:#080b0d;font:800 .74rem/1 var(--mono);letter-spacing:.16em}.primary-control:active{transform:translateY(1px)}.text-control{display:inline-flex;justify-content:center;border:0;background:none;color:var(--text);padding:14px;font:700 .65rem/1 var(--mono);letter-spacing:.13em;text-decoration:none}.secondary-controls{display:flex;margin-top:5px}.score-lockup{display:grid;grid-template-columns:auto auto;align-items:baseline;gap:8px 22px;text-align:left;font-family:var(--mono)}.score-lockup span{color:var(--muted);font-size:.62rem;letter-spacing:.15em}.score-lockup strong{color:var(--text);font-size:1.65rem;text-align:right;font-variant-numeric:tabular-nums}.new-best{margin:0 0 20px;color:#080b0d;background:var(--game-accent);padding:5px 9px;font:800 .62rem/1 var(--mono);letter-spacing:.14em}.landscape-note{display:none;position:absolute;inset:auto 12px 12px;background:#111719;border:1px solid var(--line);padding:8px;text-align:center;color:var(--muted);font:650 .55rem/1 var(--mono);letter-spacing:.12em}
  .mode-label,.reward,.achievement,.rank-state{margin:0 0 10px;color:var(--muted);font:700 .58rem/1.4 var(--mono);letter-spacing:.12em}.mode-label,.achievement{color:var(--game-accent)}
  @media (orientation:landscape) and (max-height:520px){.viewport{height:calc(100dvh - 78px);min-height:300px}.machine-bar{min-height:42px}.landscape-note{display:block}}
  @media (max-width:390px){.machine-action span{display:none}.viewport{border-radius:9px}}
</style>
