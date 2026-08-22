<script lang="ts">
  import { onMount } from 'svelte';
  import { games } from '@/games/registry';
  import { generateWeeklyChallenge, normaliseWeeklyScore } from '@/lib/v2/challenges';
  import { advancedModes } from '@/lib/v2/rules';
  import { browserStore } from '@/lib/storage/store';
  import { arcadeApi } from '@/lib/v2/api';
  let challenge = $state(generateWeeklyChallenge(new Date())); let connected = $state(false); let scores = $state<Record<string, number>>({});
  let total = $derived(normaliseWeeklyScore(scores)); let completed = $derived(Object.keys(scores).length);
  onMount(() => { const store = browserStore(); scores = store.snapshot().weeklyProgress[challenge.challengeId] ?? {}; void arcadeApi.bootstrap().then((data) => { challenge = data.weekly; connected = true; scores = store.snapshot().weeklyProgress[data.weekly.challengeId] ?? {}; }).catch(() => { connected = false; }); });
</script>
<section class="weekly-head"><p class="eyebrow">{challenge.week} / ARCADE SIX</p><h1>SET A SCORE<br/>IN ALL SIX.</h1><div><span>{completed}/6 COMPLETE</span><strong>{total.toLocaleString()} / 6,000</strong><span>{connected ? 'GLOBAL SYNC ACTIVE' : 'OFFLINE · LOCAL PROGRESS'}</span></div></section>
<div class="weekly-games">{#each games as game}{@const mode = advancedModes[game.id]}<a style={`--accent:${game.accent}`} href={`/games/${game.id}/?mode=${mode.id}&seed=${challenge.seeds[game.id]}&challenge=${encodeURIComponent(challenge.challengeId)}&expires=${encodeURIComponent(challenge.endsAt)}`}><span>{game.number}</span><div><h2>{game.title}</h2><p>{mode.title}</p></div><strong>{scores[game.id]?.toLocaleString() ?? '—'}</strong><b>PLAY →</b></a>{/each}</div>
<p class="note">Each result is normalised to 1,000 points using fixed v2 targets. Your best valid score in each game counts.</p>
<style>.weekly-head{padding:64px 0 36px}.weekly-head h1{margin:16px 0 30px;font-size:clamp(2.8rem,11vw,7rem);line-height:.85;letter-spacing:-.075em}.weekly-head>div{display:flex;flex-wrap:wrap;gap:12px 25px;color:var(--muted);font:700 .56rem var(--mono);letter-spacing:.12em}.weekly-head strong{color:var(--text)}.weekly-games{display:grid;gap:8px}.weekly-games a{display:grid;grid-template-columns:36px 1fr auto auto;align-items:center;gap:18px;padding:17px;border:1px solid var(--line);border-radius:6px;color:var(--text);text-decoration:none}.weekly-games a:hover{border-color:var(--accent)}.weekly-games>a>span,.weekly-games b{color:var(--accent);font:800 .6rem var(--mono);letter-spacing:.12em}.weekly-games h2{margin:0;font-size:.9rem}.weekly-games p{margin:4px 0 0;color:var(--muted);font:650 .52rem var(--mono);letter-spacing:.1em}.weekly-games strong{font:800 .8rem var(--mono)}.note{max-width:590px;margin:24px 0;color:var(--muted);font-size:.78rem;line-height:1.6}@media(max-width:560px){.weekly-games a{grid-template-columns:28px 1fr auto}.weekly-games b{display:none}}</style>
