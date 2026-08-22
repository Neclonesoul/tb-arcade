import { clearStage, label } from '@/lib/game/draw';
import { circleHit, clamp, wrapAngle } from '@/lib/game/math';
import { SeededRandom } from '@/lib/game/rng';
import type { GameFactory, GameHost, GameLogic, Point } from '@/lib/game/types';

interface Debris { angle: number; radius: number; speed: number; size: number }

class Orbit implements GameLogic {
  readonly id = 'orbit' as const;
  readonly instruction = 'Tap to thrust. Stay in orbit.';
  private readonly random: SeededRandom; private radius = 128; private radialV = 0; private angle = -Math.PI / 2; private rotations = 0; private previous = this.angle; private debris: Debris[] = []; private alive = false; private pulse = 0; private targetAngle = 0; private targetRadius = 128; private rendezvous = 0; private targetCooldown = 0;
  constructor(private readonly host: GameHost, seed: number) { this.random = new SeededRandom(seed); }
  start(): void { this.radius = 128; this.radialV = 0; this.angle = -Math.PI / 2; this.previous = this.angle; this.rotations = 0; this.debris = []; this.alive = true; this.pulse = 0; this.rendezvous = 0; this.targetCooldown = 0; this.nextTarget(); }
  private nextTarget(): void { this.targetAngle = this.random.range(0, Math.PI * 2); this.targetRadius = this.random.range(108, 150); }
  update(dt: number): void {
    if (!this.alive) return;
    const angular = 1.22 + Math.min(.52, this.rotations * .025); this.previous = this.angle; this.angle = wrapAngle(this.angle + angular * dt);
    if (this.previous > 5.4 && this.angle < .9) { this.rotations += 1; this.host.setScore(this.rotations); this.host.feedback('success'); if (this.rotations >= 3 && this.debris.length < 4) this.debris.push({ angle: this.random.range(0, Math.PI * 2), radius: this.random.range(108, 150), speed: this.random.range(-.75, -.35), size: this.random.range(5, 8) }); }
    this.radialV += (-6.4 - this.rotations * .08) * dt; this.radialV *= Math.pow(.74, dt); this.radius += this.radialV * dt; this.pulse = Math.max(0, this.pulse - dt * 3);
    const cx = this.host.width / 2; const cy = this.host.height / 2; const satellite = { x: cx + Math.cos(this.angle) * this.radius, y: cy + Math.sin(this.angle) * this.radius };
    if (this.host.mode === 'rendezvous') {
      this.targetCooldown = Math.max(0, this.targetCooldown - dt); const angleDistance = Math.abs(Math.atan2(Math.sin(this.angle - this.targetAngle), Math.cos(this.angle - this.targetAngle)));
      if (this.targetCooldown === 0 && angleDistance < .09 && Math.abs(this.radius - this.targetRadius) < 9) { this.rendezvous += 1; this.targetCooldown = 1.2; this.host.markPerfect(); this.host.feedback('perfect'); this.host.setScore(this.rendezvous * 1000 + Math.round(100 - Math.abs(this.radius - this.targetRadius) * 8)); if (this.rendezvous >= 3) { this.alive = false; this.host.end(this.rendezvous * 1000 + Math.max(0, Math.floor(10_000 - this.host.elapsed * 100)), 'RENDEZVOUS COMPLETE', 'success'); return; } this.nextTarget(); }
      if (this.host.elapsed >= 90) { this.alive = false; this.host.end(this.rendezvous * 1000, 'RENDEZVOUS LOST'); return; }
    }
    for (const item of this.debris) {
      item.angle = wrapAngle(item.angle + item.speed * dt);
      const point = { x: cx + Math.cos(item.angle) * item.radius, y: cy + Math.sin(item.angle) * item.radius };
      if (circleHit(satellite, 6, point, item.size)) { this.alive = false; this.host.end(this.rotations, 'COLLISION'); return; }
    }
    if (this.radius < 92) { this.alive = false; this.host.end(this.rotations, 'ORBIT DECAY'); }
    else if (this.radius > 166) { this.alive = false; this.host.end(this.rotations, 'SIGNAL LOST'); }
  }
  private thrust(): void { if (!this.alive) return; this.radialV = clamp(this.radialV + 10.5, -25, 24); this.pulse = 1; this.host.feedback('tap'); }
  render(ctx: CanvasRenderingContext2D): void {
    clearStage(ctx, this.host.width, this.host.height, '#78d4ff'); const cx = this.host.width / 2; const cy = this.host.height / 2;
    ctx.strokeStyle = 'rgba(120,212,255,.2)'; ctx.lineWidth = 24; ctx.beginPath(); ctx.arc(cx, cy, 128, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#78d4ff'; ctx.lineWidth = 1; for (const r of [92, 166]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
    if (this.host.mode === 'rendezvous') { const tx = cx + Math.cos(this.targetAngle) * this.targetRadius; const ty = cy + Math.sin(this.targetAngle) * this.targetRadius; ctx.strokeStyle = '#ffbf69'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(tx, ty, 11, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(tx - 16, ty); ctx.lineTo(tx + 16, ty); ctx.moveTo(tx, ty - 16); ctx.lineTo(tx, ty + 16); ctx.stroke(); }
    const planet = ctx.createRadialGradient(cx - 15, cy - 18, 5, cx, cy, 61); planet.addColorStop(0, '#6d8791'); planet.addColorStop(.6, '#263a42'); planet.addColorStop(1, '#0e1518'); ctx.fillStyle = planet; ctx.beginPath(); ctx.arc(cx, cy, 58, 0, Math.PI * 2); ctx.fill();
    for (const item of this.debris) { const x = cx + Math.cos(item.angle) * item.radius; const y = cy + Math.sin(item.angle) * item.radius; ctx.fillStyle = '#ff876f'; ctx.save(); ctx.translate(x, y); ctx.rotate(item.angle); ctx.fillRect(-item.size, -3, item.size * 2, 6); ctx.restore(); }
    const sx = cx + Math.cos(this.angle) * this.radius; const sy = cy + Math.sin(this.angle) * this.radius;
    if (this.pulse > 0) { ctx.strokeStyle = `rgba(120,212,255,${this.pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - Math.cos(this.angle) * 18, sy - Math.sin(this.angle) * 18); ctx.stroke(); }
    ctx.fillStyle = '#f3f8fa'; ctx.save(); ctx.translate(sx, sy); ctx.rotate(this.angle); ctx.fillRect(-6, -4, 12, 8); ctx.fillStyle = '#78d4ff'; ctx.fillRect(-13, -2, 6, 4); ctx.fillRect(7, -2, 6, 4); ctx.restore();
    label(ctx, this.host.mode === 'rendezvous' ? `RENDEZVOUS ${this.rendezvous}/3 / ${Math.max(0, Math.ceil(90 - this.host.elapsed))}S` : `ORBIT ${this.rotations} / STABILITY ${Math.round(100 - Math.abs(this.radius - 128) / 38 * 100)}%`, 18, 26);
  }
  pointer(_point: Point, pressed: boolean): void { if (pressed) this.thrust(); }
  key(code: string, pressed: boolean): void { if (pressed && (code === 'Space' || code === 'Enter')) this.thrust(); }
}
export const createGame: GameFactory = (host, seed) => new Orbit(host, seed);
