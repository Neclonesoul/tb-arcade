import type { QueuedScore, QueueStatus } from './model';

export type QueueEvent = { type: 'attempt'; at: string } | { type: 'accepted'; at: string } | { type: 'rejected'; at: string; code: string } | { type: 'network-failure'; at: string } | { type: 'tick'; at: string };

export function nextQueueItem(item: QueuedScore, event: QueueEvent): QueuedScore {
  if (item.status === 'submitted' || item.status === 'expired' || item.status === 'rejected') return { ...item };
  const expired = Date.parse(event.at) >= Date.parse(item.payload.expiresAt);
  if (expired) return { ...item, status: 'expired', lastAttemptAt: event.type === 'attempt' ? event.at : item.lastAttemptAt };
  switch (event.type) {
    case 'attempt': return { ...item, attempts: item.attempts + 1, lastAttemptAt: event.at };
    case 'accepted': return { ...item, status: 'submitted', lastAttemptAt: event.at };
    case 'rejected': return { ...item, status: event.code === 'CHALLENGE_EXPIRED' ? 'expired' : 'rejected', lastAttemptAt: event.at, rejectionCode: event.code };
    case 'network-failure': case 'tick': return { ...item };
  }
}

export function activeQueue(items: readonly QueuedScore[]): QueuedScore[] { return items.filter((item) => item.status === 'queued'); }
export function queueStatusLabel(status: QueueStatus): string { return status === 'queued' ? 'QUEUED' : status === 'submitted' ? 'SUBMITTED' : status === 'expired' ? 'EXPIRED' : 'REJECTED'; }
