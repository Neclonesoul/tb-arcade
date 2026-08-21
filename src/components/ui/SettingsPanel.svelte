<script lang="ts">
  import { onMount } from 'svelte';
  import { browserStore, type ArcadeSettings } from '@/lib/storage/store';
  import { SITE } from '@/config';
  let open = $state(false); let confirming = $state(false);
  let settings: ArcadeSettings = $state({ sound: true, haptics: true, reducedEffects: false, installDismissed: false });
  const store = browserStore();
  onMount(() => { settings = store.settings(); });
  function change(patch: Partial<ArcadeSettings>): void { settings = store.updateSettings(patch); }
  function reset(): void { store.resetScores(); confirming = false; open = false; window.dispatchEvent(new CustomEvent('tb-arcade:reset')); location.reload(); }
</script>

<button class="settings-trigger" on:click={() => open = true}>SETTINGS</button>
{#if open}
  <div class="scrim" role="presentation" on:click={(event) => { if (event.currentTarget === event.target) open = false; }}>
    <section class="panel" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div class="panel-head"><div><p>TB–SYS / V{SITE.version}</p><h2 id="settings-title">SETTINGS</h2></div><button class="close" on:click={() => open = false} aria-label="Close settings">×</button></div>
      <div class="setting"><div><strong>SOUND</strong><small>Synthesised game feedback</small></div><button class:active={settings.sound} on:click={() => change({ sound: !settings.sound })}>{settings.sound ? 'ON' : 'OFF'}</button></div>
      <div class="setting"><div><strong>HAPTICS</strong><small>Supported devices only</small></div><button class:active={settings.haptics} on:click={() => change({ haptics: !settings.haptics })}>{settings.haptics ? 'ON' : 'OFF'}</button></div>
      <div class="setting"><div><strong>REDUCED EFFECTS</strong><small>Quieter particles and motion</small></div><button class:active={settings.reducedEffects} on:click={() => change({ reducedEffects: !settings.reducedEffects })}>{settings.reducedEffects ? 'ON' : 'OFF'}</button></div>
      <div class="danger-zone">
        {#if confirming}<p>DELETE ALL LOCAL BEST SCORES?</p><div><button on:click={reset}>CONFIRM RESET</button><button on:click={() => confirming = false}>CANCEL</button></div>
        {:else}<button class="reset" on:click={() => confirming = true}>RESET SCORES</button>{/if}
      </div>
      <p class="privacy">Personal state stays on this device. Ranked scores sync only when you play a connected challenge.</p>
    </section>
  </div>
{/if}

<style>
  .settings-trigger{border:0;background:none;color:var(--muted);padding:10px 0;font:700 .59rem/1 var(--mono);letter-spacing:.13em}.settings-trigger:hover{color:var(--text)}.scrim{position:fixed;z-index:50;inset:0;display:grid;place-items:end center;padding:16px;background:rgba(0,0,0,.68);backdrop-filter:blur(5px)}.panel{width:min(100%,520px);padding:22px;border:1px solid var(--line-strong);border-radius:10px;background:#101416;box-shadow:0 20px 80px #000}.panel-head{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:17px;border-bottom:1px solid var(--line)}.panel-head p{margin:0 0 5px;color:var(--signal);font:700 .55rem/1 var(--mono);letter-spacing:.14em}.panel-head h2{margin:0;font-size:1.25rem}.close{border:0;background:none;color:var(--muted);font:300 1.8rem/1 sans-serif;padding:0 4px}.setting{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:17px 0;border-bottom:1px solid var(--line)}.setting>div{display:grid;gap:5px}.setting strong{font:700 .69rem/1 var(--mono);letter-spacing:.11em}.setting small{color:var(--muted);font-size:.72rem}.setting button{min-width:54px;padding:9px;border:1px solid var(--line-strong);border-radius:3px;background:#171d20;color:var(--muted);font:750 .59rem/1 var(--mono)}.setting button.active{border-color:var(--signal);color:var(--signal)}.danger-zone{padding-top:22px}.danger-zone p{color:var(--critical);font:700 .66rem var(--mono);letter-spacing:.1em}.danger-zone div{display:flex;gap:8px}.danger-zone button{border:1px solid var(--line-strong);background:transparent;color:var(--muted);padding:10px;font:700 .58rem var(--mono);letter-spacing:.08em}.danger-zone .reset{border-color:color-mix(in srgb,var(--critical) 50%,transparent);color:var(--critical)}.privacy{margin:20px 0 0;color:var(--muted);font-size:.7rem}
</style>
