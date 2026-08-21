import { difficulty01 } from '@/lib/game/difficulty';
import { clearStage, label } from '@/lib/game/draw';
import { clamp } from '@/lib/game/math';
import { SeededRandom } from '@/lib/game/rng';
import type { GameFactory, GameHost, GameLogic, Point } from '@/lib/game/types';

interface Gauge { name: string; value: number; velocity: number; safe: number; width: number; drift: number }
const names = ['TEMP', 'PRESS', 'FLOW', 'VIB', 'POWER'] as const;

class Reactor implements GameLogic {
  readonly id = 'reactor' as const;
  readonly instruction = 'Tap inside the safe zone.';
  private readonly random: SeededRandom; private gauges: Gauge[] = []; private score = 0; private hits = 0; private alive = false; private health = 100;
  constructor(private readonly host: GameHost, seed: number) { this.random = new SeededRandom(seed); }
  start(): void { this.alive = true; this.score = 0; this.hits = 0; this.health = 100; this.gauges = this.host.mode === 'meltdown' ? [this.makeGauge('TEMP'), this.makeGauge('PRESS')] : [this.makeGauge('TEMP')]; }
  private makeGauge(name = this.random.pick(names)): Gauge {
    return { name, value: this.random.range(0.05, 0.3), velocity: this.random.next() < .5 ? 1 : -1, safe: this.random.range(.28, .72), width: .28, drift: this.random.range(-.25, .25) };
  }
  update(dt: number): void {
    if (!this.alive) return;
    const d = difficulty01(this.hits, 12);
    for (const gauge of this.gauges) {
      gauge.drift += this.random.range(-.45, .45) * dt;
      gauge.drift = clamp(gauge.drift, -.42, .42);
      gauge.value += gauge.velocity * (0.42 + d * 0.62 + gauge.drift) * dt;
      if (gauge.value >= 1) { gauge.value = 1; gauge.velocity = -1; }
      if (gauge.value <= 0) { gauge.value = 0; gauge.velocity = 1; }
      if (this.host.mode === 'meltdown' && Math.abs(gauge.value - gauge.safe) > gauge.width / 2) this.health -= dt * (9 + this.gauges.length * 2);
    }
    if (this.host.mode === 'meltdown' && this.health <= 0) { this.alive = false; this.host.end(this.score, 'CORE FAILURE'); }
  }
  private stabilise(index: number): void {
    const gauge = this.gauges[index]; if (!gauge || !this.alive) return;
    const distance = Math.abs(gauge.value - gauge.safe);
    if (distance > gauge.width / 2 && this.host.mode !== 'meltdown') { this.alive = false; this.host.end(this.score, gauge.value < gauge.safe ? 'LOW TRIP' : 'HIGH TRIP'); return; }
    if (distance > gauge.width / 2) { this.health = Math.max(0, this.health - 12); this.host.feedback('warning'); return; }
    const accuracy = 1 - distance / (gauge.width / 2);
    this.hits += 1; this.score += 100 + Math.floor(accuracy * 100) + Math.floor(this.hits * 4);
    if (accuracy > .86) this.host.markPerfect(); this.host.feedback(accuracy > .86 ? 'perfect' : 'success'); this.host.setScore(this.score);
    if (this.host.mode === 'meltdown') this.health = Math.min(100, this.health + 9);
    const count = this.host.mode === 'meltdown' ? Math.min(3, 2 + Math.floor(this.hits / 8)) : this.hits >= 7 ? 2 : 1;
    this.gauges = Array.from({ length: count }, (_, i) => {
      const next = this.makeGauge(names[(this.hits + i) % names.length]);
      next.width = Math.max(.105, .28 - this.hits * .009); return next;
    });
  }
  render(ctx: CanvasRenderingContext2D): void {
    clearStage(ctx, this.host.width, this.host.height, '#ffbf69');
    label(ctx, this.host.mode === 'meltdown' ? `CORE ${Math.ceil(this.health)}% / STABLE ${this.hits}` : `STABILISATIONS ${this.hits}`, 18, 26);
    const areaH = Math.min(230, (this.host.height - 100) / this.gauges.length);
    this.gauges.forEach((gauge, index) => {
      const cy = this.host.height / 2 + (index - (this.gauges.length - 1) / 2) * areaH;
      const cx = this.host.width / 2; const radius = 102;
      ctx.lineWidth = 13; ctx.strokeStyle = '#202729'; ctx.beginPath(); ctx.arc(cx, cy, radius, Math.PI * .82, Math.PI * 2.18); ctx.stroke();
      const start = Math.PI * .82 + gauge.safe * Math.PI * 1.36;
      ctx.strokeStyle = '#ffbf69'; ctx.beginPath(); ctx.arc(cx, cy, radius, start - gauge.width * Math.PI * .68, start + gauge.width * Math.PI * .68); ctx.stroke();
      const angle = Math.PI * .82 + gauge.value * Math.PI * 1.36;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle); ctx.fillStyle = '#f4f7f6'; ctx.fillRect(0, -1.5, radius + 9, 3); ctx.restore();
      ctx.fillStyle = '#f2f5f4'; ctx.font = '700 20px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(gauge.name, cx, cy + 8);
      label(ctx, index === 0 ? 'TAP GAUGE' : 'SELECT GAUGE', cx, cy + 35, 'center');
    });
  }
  pointer(point: Point, pressed: boolean): void { if (!pressed) return; const section = this.host.height / this.gauges.length; this.stabilise(clamp(Math.floor(point.y / section), 0, this.gauges.length - 1)); }
  key(code: string, pressed: boolean): void { if (pressed && (code === 'Space' || code === 'Enter')) this.stabilise(0); if (pressed && code === 'ArrowDown') this.stabilise(1); }
}
export const createGame: GameFactory = (host, seed) => new Reactor(host, seed);
