import { ArcadeApiError, arcadeApi } from './api';
import { activeQueue, nextQueueItem } from './queue';
import type { ArcadeStore } from '@/lib/storage/store';

export interface SyncResult { submitted: number; expired: number; rejected: number; pending: number; online: boolean }

export async function syncScoreQueue(store: ArcadeStore, at = new Date().toISOString(), online = typeof navigator === 'undefined' || navigator.onLine): Promise<SyncResult> {
  for (const item of activeQueue(store.queued())) { const next = nextQueueItem(item, { type: 'tick', at }); if (next.status === 'expired') store.queue(next); }
  if (!online) return summary(store, false);
  const identity = store.identity();
  try { await arcadeApi.register(identity); } catch { return summary(store, false); }
  for (const item of activeQueue(store.queued())) {
    const attempting = nextQueueItem(item, { type: 'attempt', at }); store.queue(attempting); if (attempting.status !== 'queued') continue;
    try { await arcadeApi.submit(identity, attempting.payload); store.queue(nextQueueItem(attempting, { type: 'accepted', at })); }
    catch (error) {
      if (error instanceof ArcadeApiError && error.detail.status > 0 && error.detail.status < 500) store.queue(nextQueueItem(attempting, { type: 'rejected', at, code: error.detail.code }));
      else store.queue(nextQueueItem(attempting, { type: 'network-failure', at }));
    }
  }
  return summary(store, true);
}

function summary(store: ArcadeStore, online: boolean): SyncResult {
  const items = store.queued(); return { submitted: items.filter((item) => item.status === 'submitted').length, expired: items.filter((item) => item.status === 'expired').length, rejected: items.filter((item) => item.status === 'rejected').length, pending: items.filter((item) => item.status === 'queued').length, online };
}
