<script lang="ts">
  import { onMount } from 'svelte';
  import { getGame } from '@/games/registry';
  import { generateDailyChallenge, challengeIsActive } from '@/lib/v2/challenges';
  import { arcadeApi } from '@/lib/v2/api';
  import { advancedModes } from '@/lib/v2/rules';
  let date = new Date().toISOString().slice(0, 10); let serverTime = $state(new Date().toISOString()); let connected = $state(false);
  let challenge = $state(generateDailyChallenge(date));
  let game = $derived(getGame(challenge.game)!); let mode = $derived(advancedModes[challenge.game]); let active = $derived(challengeIsActive(challenge, serverTime));
  let launch = $derived(`/games/${game.id}/?mode=${mode.id}${active ? `&seed=${challenge.seed}&challenge=${encodeURIComponent(challenge.challengeId)}&expires=${encodeURIComponent(challenge.endsAt)}` : ''}`);
  onMount(() => { const match = location.pathname.match(/\/challenge\/(\d{4}-\d{2}-\d{2})/); if (match) { date = match[1]!; challenge = generateDailyChallenge(`${date}T12:00:00Z`); } void arcadeApi.bootstrap().then((data) => { serverTime = data.serverTime; connected = true; if (data.daily.date === date) challenge = data.daily; }).catch(() => { connected = false; }); });
</script>
<section class="challenge shell" style={`--accent:${game.accent}`}>
  <p class="eyebrow">DAILY / {challenge.date}</p><p class="number">{game.number} / {game.title}</p><h1>{mode.title}</h1><p class="instruction">{mode.instruction}</p>
  <div class="contract"><span>SEED {challenge.seed.toUpperCase()}</span><span>RULES {challenge.rulesVersion}</span><span>{connected ? active ? 'RANKED · ACTIVE' : 'CHALLENGE ENDED' : 'OFFLINE · LOCAL'}</span></div>
  <a class="launch" href={launch}>{active ? 'PLAY DAILY' : 'PRACTISE MODE'} <span>→</span></a><a class="back-link" href="/">← ARCADE</a>
</section>
<style>.challenge{padding:clamp(60px,12vw,120px) 0}.number{margin:42px 0 8px;color:var(--muted);font:700 .64rem/1 var(--mono);letter-spacing:.14em}.challenge h1{margin:0;color:var(--accent);font-size:clamp(3rem,12vw,8rem);line-height:.82;letter-spacing:-.075em}.instruction{max-width:520px;margin:28px 0;color:#bbc3c1;font-size:clamp(1.05rem,3vw,1.3rem);line-height:1.6}.contract{display:flex;flex-wrap:wrap;gap:8px;margin:26px 0}.contract span{padding:8px 10px;border:1px solid var(--line);color:var(--muted);font:700 .55rem/1 var(--mono);letter-spacing:.11em}.launch{display:flex;justify-content:space-between;max-width:520px;margin-top:38px;padding:18px 20px;background:var(--accent);color:#080b0d;font:850 .7rem/1 var(--mono);letter-spacing:.15em;text-decoration:none}.back-link{display:block}</style>
