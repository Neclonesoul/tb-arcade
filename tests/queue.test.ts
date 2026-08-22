import { describe, expect, it } from 'vitest';
import type { QueuedScore } from '@/lib/v2/model';
import { nextQueueItem } from '@/lib/v2/queue';

const item: QueuedScore = { status: 'queued', attempts: 0, lastAttemptAt: null, payload: { runId: 'run_0123456789abcdef0123456789abcdef', game: 'void-drop', mode: 'daily-descent', score: 100, durationMs: 10_000, seed: 'abc', challengeId: 'daily:test', gameVersion: '2.0.0', rulesVersion: 'void-drop/2', createdAt: '2026-08-21T12:00:00Z', expiresAt: '2026-08-22T00:00:00Z' } };

describe('offline queue state machine', () => {
  it('keeps network failures retryable and counts attempts exactly once', () => { const attempted = nextQueueItem(item, { type: 'attempt', at: '2026-08-21T12:01:00Z' }); expect(attempted.attempts).toBe(1); expect(nextQueueItem(attempted, { type: 'network-failure', at: '2026-08-21T12:01:01Z' }).status).toBe('queued'); });
  it('makes acceptance terminal and retry safe', () => { const accepted = nextQueueItem(item, { type: 'accepted', at: '2026-08-21T12:01:00Z' }); expect(nextQueueItem(accepted, { type: 'attempt', at: '2026-08-21T12:02:00Z' })).toEqual(accepted); });
  it('expires at the authoritative challenge boundary', () => { expect(nextQueueItem(item, { type: 'tick', at: item.payload.expiresAt }).status).toBe('expired'); });
  it('contains server rejections without discarding the local run', () => { expect(nextQueueItem(item, { type: 'rejected', at: '2026-08-21T13:00:00Z', code: 'WRONG_SEED' })).toMatchObject({ status: 'rejected', rejectionCode: 'WRONG_SEED' }); });
});
