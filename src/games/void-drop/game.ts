import { difficulty01, safeGap } from '@/lib/game/difficulty';
import { clearStage, label } from '@/lib/game/draw';
import { aabb, clamp } from '@/lib/game/math';
import { SeededRandom } from '@/lib/game/rng';
import type { GameFactory, GameHost, GameLogic, Point, Rect } from '@/lib/game/types';

interface Gate { y: number; gapX: number; gapW: number; h: number; phase: number; moving: boolean }

class VoidDrop implements GameLogic {
  readonly id = 'void-drop' as const;
  readonly instruction = 'Tap left or right. Avoid everything.';
  private readonly random: SeededRandom;
  private gates: Gate[] = [];
  private x = 180; private vx = 0; private direction = 0; private score = 0; private alive = false;

  constructor(private readonly host: GameHost, seed: number) { this.random = new SeededRandom(seed); }
  start(): void {
    this.alive = true; this.x = this.host.width / 2; this.vx = 0; this.score = 0; this.gates = [];
    for (let i = 0; i < 6; i += 1) this.spawn(this.host.height * 0.55 + i * 135);
  }
  private spawn(y = this.host.height + 80): void {
    const gapW = safeGap(this.host.width, this.score) * (this.host.mode === 'daily-descent' ? .92 : 1);
    const prior = this.gates.at(-1)?.gapX ?? (this.host.width - gapW) / 2;
    const maxShift = 105;
    const gapX = clamp(prior + this.random.range(-maxShift, maxShift), 18, this.host.width - gapW - 18);
    this.gates.push({ y, gapX, gapW, h: this.random.range(18, 30), phase: this.random.range(0, Math.PI * 2), moving: this.score > 80 && this.random.next() < 0.28 });
  }
  update(dt: number): void {
    if (!this.alive) return;
    const d = difficulty01(this.score, 150);
    const speed = (122 + d * 132) * (this.host.mode === 'daily-descent' ? 1.15 : 1);
    this.vx += this.direction * 440 * dt;
    this.vx *= Math.pow(0.065, dt);
    this.vx = clamp(this.vx, -175, 175);
    this.x = clamp(this.x + this.vx * dt, 14, this.host.width - 14);
    this.score += speed * dt * 0.12;
    if (this.host.mode === 'daily-descent' && this.host.elapsed >= 60) { this.alive = false; this.host.end(this.score, 'DESCENT COMPLETE', 'success'); return; }
    const player: Rect = { x: this.x - 8, y: this.host.height * 0.29 - 8, w: 16, h: 16 };
    for (const gate of this.gates) {
      gate.y -= speed * dt;
      if (gate.moving) {
        gate.phase += dt * 1.8;
        gate.gapX = clamp(gate.gapX + Math.sin(gate.phase) * 18 * dt, 14, this.host.width - gate.gapW - 14);
      }
      const left: Rect = { x: 0, y: gate.y, w: gate.gapX, h: gate.h };
      const right: Rect = { x: gate.gapX + gate.gapW, y: gate.y, w: this.host.width - gate.gapX - gate.gapW, h: gate.h };
      if (aabb(player, left) || aabb(player, right)) { this.alive = false; this.host.end(this.score, 'IMPACT'); return; }
    }
    this.gates = this.gates.filter((gate) => gate.y > -50);
    if ((this.gates.at(-1)?.y ?? 0) < this.host.height - 125) this.spawn();
    this.host.setScore(this.score);
  }
  render(ctx: CanvasRenderingContext2D): void {
    clearStage(ctx, this.host.width, this.host.height, '#7df9d0');
    ctx.fillStyle = 'rgba(125,249,208,.12)'; ctx.fillRect(0, this.host.height * 0.29 - 1, this.host.width, 2);
    for (const gate of this.gates) {
      ctx.fillStyle = '#20282a'; ctx.fillRect(0, gate.y, gate.gapX, gate.h); ctx.fillRect(gate.gapX + gate.gapW, gate.y, this.host.width, gate.h);
      ctx.fillStyle = gate.moving ? '#ffbf69' : '#7df9d0'; ctx.fillRect(gate.gapX - 2, gate.y, 2, gate.h); ctx.fillRect(gate.gapX + gate.gapW, gate.y, 2, gate.h);
    }
    const y = this.host.height * 0.29;
    ctx.save(); ctx.translate(this.x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#effff9'; ctx.shadowColor = '#7df9d0'; ctx.shadowBlur = 12; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
    label(ctx, this.host.mode === 'daily-descent' ? `DEPTH ${Math.floor(this.score)}M / ${Math.max(0, Math.ceil(60 - this.host.elapsed))}S` : `DEPTH ${Math.floor(this.score)}M`, 18, 26);
  }
  pointer(point: Point, pressed: boolean): void { this.direction = pressed ? (point.x < this.host.width / 2 ? -1 : 1) : 0; }
  key(code: string, pressed: boolean): void { if (code === 'ArrowLeft' || code === 'KeyA') this.direction = pressed ? -1 : 0; if (code === 'ArrowRight' || code === 'KeyD') this.direction = pressed ? 1 : 0; }
}
export const createGame: GameFactory = (host, seed) => new VoidDrop(host, seed);
