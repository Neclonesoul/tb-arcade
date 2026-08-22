import { clearStage, label } from '@/lib/game/draw';
import { clamp } from '@/lib/game/math';
import type { GameFactory, GameHost, GameLogic, Point } from '@/lib/game/types';

interface Block { x: number; w: number; level: number }
interface Scrap { x: number; y: number; w: number; vy: number }

class Stack01 implements GameLogic {
  readonly id = 'stack-01' as const;
  readonly instruction = 'Tap to place. Build higher.';
  private blocks: Block[] = []; private scraps: Scrap[] = [];
  private x = 0; private w = 270; private direction = 1; private level = 0; private alive = false; private perfect = 0; private totalPerfect = 0;
  constructor(private readonly host: GameHost) {}
  start(): void { this.w = 270; this.x = (this.host.width - this.w) / 2; this.level = 0; this.perfect = 0; this.totalPerfect = 0; this.alive = true; this.scraps = []; this.blocks = [{ x: this.x, w: this.w, level: 0 }]; this.prepareMover(); }
  private score(): number { return this.host.mode === 'precision' ? Math.floor(this.level * 500 + this.w * 20 + this.totalPerfect * 250) : this.level; }
  private prepareMover(): void { this.direction = this.level % 2 === 0 ? 1 : -1; this.x = this.direction > 0 ? -this.w * .6 : this.host.width - this.w * .4; }
  update(dt: number): void {
    if (this.alive) {
      const speed = Math.min(305, 108 + this.level * 9);
      this.x += this.direction * speed * dt;
      if (this.x <= 0) { this.x = 0; this.direction = 1; }
      if (this.x + this.w >= this.host.width) { this.x = this.host.width - this.w; this.direction = -1; }
    }
    for (const scrap of this.scraps) { scrap.vy += 560 * dt; scrap.y += scrap.vy * dt; }
    this.scraps = this.scraps.filter((scrap) => scrap.y < this.host.height + 60);
  }
  private place(): void {
    if (!this.alive) return;
    const below = this.blocks.at(-1)!; const left = Math.max(this.x, below.x); const right = Math.min(this.x + this.w, below.x + below.w); const overlap = right - left;
    if (overlap <= 0) { this.alive = false; this.host.end(this.score(), 'STRUCTURE LOST'); return; }
    const delta = Math.abs(this.x - below.x); const isPerfect = delta <= Math.max(2.5, 5 - this.level * .08);
    if (isPerfect) {
      this.perfect += 1; this.totalPerfect += 1; this.host.markPerfect(); this.w = Math.min(280, below.w + 4); this.x = clamp(below.x - 2, 0, this.host.width - this.w); this.host.feedback('perfect');
    } else {
      this.perfect = 0; const scrapX = this.x < below.x ? this.x : right; const scrapW = this.w - overlap;
      this.scraps.push({ x: scrapX, y: this.blockY(this.level + 1), w: scrapW, vy: 30 }); this.x = left; this.w = overlap; this.host.feedback('tap');
    }
    this.level += 1; this.blocks.push({ x: this.x, w: this.w, level: this.level }); this.host.setScore(this.score());
    if (this.host.mode === 'precision' && this.level >= 25) { this.alive = false; this.host.end(this.score(), '25 BLOCKS COMPLETE', 'success'); return; }
    this.prepareMover();
  }
  private camera(): number { return Math.max(0, this.level * 25 - this.host.height * .56); }
  private blockY(level: number): number { return this.host.height - 55 - level * 25 + this.camera(); }
  render(ctx: CanvasRenderingContext2D): void {
    clearStage(ctx, this.host.width, this.host.height, '#f299ff'); label(ctx, this.host.mode === 'precision' ? `BLOCK ${this.level}/25 / WIDTH ${Math.round(this.w)}` : `HEIGHT ${this.level} / WIDTH ${Math.round(this.w)}`, 18, 26);
    const shown = this.blocks.filter((block) => this.blockY(block.level) < this.host.height + 30 && this.blockY(block.level) > -40);
    for (const block of shown) { const y = this.blockY(block.level); ctx.fillStyle = block.level === this.level ? '#f299ff' : `hsl(${286 - block.level * 2} 38% ${22 + Math.min(block.level, 20)}%)`; ctx.fillRect(block.x, y, block.w, 23); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(block.x, y, block.w, 1); }
    if (this.alive) { const y = this.blockY(this.level + 1); ctx.fillStyle = '#f4d9f7'; ctx.fillRect(this.x, y, this.w, 23); }
    ctx.fillStyle = '#754d78'; for (const scrap of this.scraps) ctx.fillRect(scrap.x, scrap.y, scrap.w, 23);
    if (this.perfect > 0) { ctx.fillStyle = '#fff'; ctx.font = '700 12px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(`PERFECT ×${this.perfect}`, this.host.width / 2, 54); }
  }
  pointer(_point: Point, pressed: boolean): void { if (pressed) this.place(); }
  key(code: string, pressed: boolean): void { if (pressed && (code === 'Space' || code === 'Enter')) this.place(); }
}
export const createGame: GameFactory = (host) => new Stack01(host);
