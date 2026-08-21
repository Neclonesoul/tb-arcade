<script lang="ts">
  import { onMount } from 'svelte';
  import { browserStore } from '@/lib/storage/store';
  interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
  let installEvent: InstallEvent | undefined = $state(); let updateWorker: ServiceWorker | undefined = $state(); let iosHelp = $state(false);
  const store = browserStore();
  onMount(() => {
    const install = (event: Event) => { event.preventDefault(); if (!store.settings().installDismissed) installEvent = event as InstallEvent; };
    window.addEventListener('beforeinstallprompt', install);
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').then((registration) => {
        if (registration.waiting) updateWorker = registration.waiting;
        registration.addEventListener('updatefound', () => { registration.installing?.addEventListener('statechange', () => { if (registration.waiting && navigator.serviceWorker.controller) updateWorker = registration.waiting; }); });
      }).catch(() => undefined);
      navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    }
    const ua = navigator.userAgent.toLowerCase(); iosHelp = /iphone|ipad|ipod/.test(ua) && !('standalone' in navigator && (navigator as Navigator & { standalone?: boolean }).standalone);
    return () => window.removeEventListener('beforeinstallprompt', install);
  });
  async function install(): Promise<void> { if (!installEvent) return; await installEvent.prompt(); const choice = await installEvent.userChoice; if (choice.outcome === 'dismissed') store.updateSettings({ installDismissed: true }); installEvent = undefined; }
  function reload(): void { updateWorker?.postMessage({ type: 'SKIP_WAITING' }); }
</script>

{#if installEvent}
  <aside class="pwa-notice"><div><strong>INSTALL ARCADE</strong><span>Play offline from your home screen.</span></div><button on:click={install}>INSTALL</button><button class="dismiss" aria-label="Dismiss install suggestion" on:click={() => { installEvent = undefined; store.updateSettings({ installDismissed: true }); }}>×</button></aside>
{:else if iosHelp}
  <aside class="ios-note"><strong>OFFLINE APP</strong><span>In Safari, use Share → Add to Home Screen.</span></aside>
{/if}
{#if updateWorker}<aside class="update"><span><strong>UPDATE AVAILABLE</strong> A new build is ready.</span><button on:click={reload}>RELOAD</button></aside>{/if}

<style>
  .pwa-notice,.update{position:fixed;z-index:30;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));max-width:620px;margin:auto;display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid var(--line-strong);border-radius:6px;background:#161c1f;box-shadow:0 12px 40px #000}.pwa-notice>div{display:grid;gap:4px;flex:1}.pwa-notice strong,.update strong{font:750 .62rem/1 var(--mono);letter-spacing:.11em}.pwa-notice span,.update span{color:var(--muted);font-size:.7rem}.pwa-notice button,.update button{border:1px solid var(--signal);border-radius:2px;background:transparent;color:var(--signal);padding:9px 11px;font:750 .58rem/1 var(--mono);letter-spacing:.08em}.pwa-notice .dismiss{border:0;color:var(--muted);font-size:1rem}.ios-note{display:flex;gap:10px;margin-top:18px;padding:13px 0;border-top:1px solid var(--line);color:var(--muted);font-size:.7rem}.ios-note strong{color:var(--text);font:700 .58rem var(--mono);letter-spacing:.1em}.update{justify-content:space-between}.update span{display:grid;gap:3px}
</style>
