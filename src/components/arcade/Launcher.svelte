<script lang="ts">
  import { onMount } from 'svelte';
  import { games, type GameId } from '@/games/registry';
  import { browserStore } from '@/lib/storage/store';
  let bests: Partial<Record<GameId, number | null>> = $state({});
  let mastery: Partial<Record<GameId, number>> = $state({});
  onMount(() => { const store = browserStore(); bests = Object.fromEntries(games.map((game) => [game.id, store.record(game.id).best])); mastery = Object.fromEntries(games.map((game) => [game.id, store.record(game.id).mastery])); });
</script>

<div class="game-grid" aria-label="Six games">
  {#each games as game}
    <a class={`game-card motif-${game.id}`} href={`/games/${game.id}/`} style={`--accent:${game.accent}`}>
      <div class="card-head"><span>{game.number}</span><span class="availability">READY</span></div>
      <div class="motif" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="card-copy"><h2>{game.title}</h2><p>{game.mechanic}</p></div>
      <div class="card-foot"><div><small>BEST · MASTERY {mastery[game.id] ?? 0}</small><strong>{bests[game.id] == null ? '—' : bests[game.id]?.toLocaleString()}</strong></div><span class="play">PLAY <b>→</b></span></div>
    </a>
  {/each}
</div>

<style>
  .game-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.game-card{position:relative;min-height:270px;display:flex;flex-direction:column;padding:18px;border:1px solid var(--line);border-radius:7px;background:linear-gradient(145deg,rgba(255,255,255,.025),rgba(255,255,255,.006));color:var(--text);text-decoration:none;overflow:hidden;transition:border-color .18s,transform .18s,background .18s}.game-card:hover,.game-card:focus-visible{border-color:color-mix(in srgb,var(--accent) 65%,transparent);background:linear-gradient(145deg,color-mix(in srgb,var(--accent) 6%,transparent),rgba(255,255,255,.012));transform:translateY(-2px)}.game-card:active{transform:translateY(1px)}.card-head,.card-foot{display:flex;justify-content:space-between;align-items:center;font-family:var(--mono)}.card-head>span:first-child{color:var(--accent);font-size:.7rem;font-weight:800}.availability{font-size:.5rem;letter-spacing:.16em;color:var(--muted)}.motif{position:relative;flex:1;min-height:95px;margin:10px 0}.motif i{position:absolute;display:block;border-color:var(--accent);opacity:.68}.motif-void-drop .motif i{width:64%;height:13px;border:1px solid;left:18%;transform:skewX(-18deg)}.motif-void-drop .motif i:nth-child(1){top:12%}.motif-void-drop .motif i:nth-child(2){top:43%;left:5%}.motif-void-drop .motif i:nth-child(3){top:74%;left:28%}.motif-reactor .motif i{border:1px solid;border-radius:50%;inset:10% 28%}.motif-reactor .motif i:nth-child(2){inset:25% 36%}.motif-reactor .motif i:nth-child(3){width:1px;height:42%;left:50%;top:32%;background:var(--accent);transform:rotate(38deg);transform-origin:bottom}.motif-signal .motif{display:grid;grid-template-columns:repeat(2,36px);grid-template-rows:repeat(2,36px);place-content:center;gap:7px}.motif-signal .motif i{position:static;border:1px solid}.motif-signal .motif:after{content:'×';display:grid;place-items:center;border:1px solid var(--accent);color:var(--accent)}.motif-stack-01 .motif i{height:18px;border:1px solid;left:22%;right:22%;bottom:12%}.motif-stack-01 .motif i:nth-child(2){bottom:31%;left:28%;right:18%}.motif-stack-01 .motif i:nth-child(3){bottom:50%;left:16%;right:29%}.motif-lane-90 .motif{margin-inline:28%;border-inline:1px solid color-mix(in srgb,var(--accent) 60%,transparent)}.motif-lane-90 .motif i{width:2px;height:23%;background:var(--accent);left:50%}.motif-lane-90 .motif i:nth-child(1){top:2%}.motif-lane-90 .motif i:nth-child(2){top:38%}.motif-lane-90 .motif i:nth-child(3){top:74%}.motif-orbit .motif i{border:1px solid;border-radius:50%;inset:8% 25%}.motif-orbit .motif i:nth-child(2){inset:32% 41%;background:var(--accent);opacity:.25}.motif-orbit .motif i:nth-child(3){width:7px;height:7px;inset:14% auto auto 68%;background:var(--accent)}.card-copy h2{margin:0 0 6px;font-size:1.05rem;letter-spacing:-.03em}.card-copy p{margin:0;color:var(--muted);font-size:.76rem;line-height:1.4}.card-foot{margin-top:18px;padding-top:13px;border-top:1px solid var(--line)}.card-foot>div{display:grid;gap:3px}.card-foot small{font-size:.47rem;letter-spacing:.14em;color:var(--muted)}.card-foot strong{font-size:.78rem;font-variant-numeric:tabular-nums}.play{font-size:.6rem;font-weight:800;letter-spacing:.12em;color:var(--accent)}.play b{font-size:.9rem}
  @media(max-width:560px){.game-grid{grid-template-columns:1fr}.game-card{min-height:230px}.motif{min-height:76px}}
</style>
