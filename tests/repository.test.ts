import { describe, expect, it } from 'vitest';
import type { LeaderboardScope } from '@/lib/v2/ranking';
import { D1ArcadeRepository } from '../worker/repository';
import type { D1Database, D1PreparedStatement, D1Result } from '../worker/types';

interface Row { public_id: string; alias: string | null; score: number; duration_ms: number; created_at: string; rank: number }

class Statement implements D1PreparedStatement {
  values: unknown[] = [];
  constructor(private readonly database: FakeD1, readonly query: string) {}
  bind(...values: unknown[]): D1PreparedStatement { this.values = values; return this; }
  async first<T>(): Promise<T | null> {
    if (this.query.includes('COUNT(*) AS count')) return { count: this.database.rows.length } as T;
    if (this.query.includes('WHERE player_id = ?')) return this.database.player as T | null;
    return null;
  }
  async all<T>(): Promise<D1Result<T>> { return { success: true, results: this.database.rows as T[] }; }
  async run<T>(): Promise<D1Result<T>> { return { success: true, results: [] }; }
}

class FakeD1 implements D1Database {
  statements: Statement[] = [];
  constructor(readonly rows: Row[], readonly player: { score: number; rank: number } | null = null) {}
  prepare(query: string): D1PreparedStatement { const statement = new Statement(this, query); this.statements.push(statement); return statement; }
  async batch<T>(): Promise<D1Result<T>[]> { return []; }
}

const scope: LeaderboardScope = { game: 'reactor', mode: 'meltdown', challengeId: 'daily:2026-08-22:reactor:reactor/3', gameVersion: '2.0.0', rulesVersion: 'reactor/3' };

describe('D1 leaderboard repository', () => {
  it('returns authoritative world best and the player rank', async () => {
    const rows: Row[] = [
      { public_id: 'AAA-222', alias: null, score: 4200, duration_ms: 42_000, created_at: '2026-08-22T08:00:00.000Z', rank: 1 },
      { public_id: 'BBB-222', alias: 'ORB1T', score: 3900, duration_ms: 40_000, created_at: '2026-08-22T08:01:00.000Z', rank: 2 }
    ];
    const database = new FakeD1(rows, { score: 3900, rank: 2 });
    const result = await new D1ArcadeRepository(database).leaderboard(scope, 'player-2', 50);
    expect(result).toMatchObject({ worldBest: { publicId: 'AAA-222', score: 4200, rank: 1 }, playerRank: 2, playerScore: 3900, total: 2 });
  });

  it('uses coherent per-player runs and every competitive boundary in SQL', async () => {
    const database = new FakeD1([]);
    const result = await new D1ArcadeRepository(database).leaderboard(scope, null, 50);
    expect(result).toMatchObject({ entries: [], worldBest: null, playerRank: null, total: 0 });
    const queries = database.statements.map((statement) => statement.query).join('\n');
    expect(queries).toContain('ROW_NUMBER() OVER (PARTITION BY s.player_id');
    expect(queries).toContain('s.game = ? AND s.mode = ? AND s.game_version = ? AND s.rules_version = ? AND s.challenge_id = ?');
    expect(queries).not.toContain('MAX(s.score)');
    expect(database.statements[0]?.values.slice(0, 5)).toEqual(['reactor', 'meltdown', '2.0.0', 'reactor/3', scope.challengeId]);
  });
});
