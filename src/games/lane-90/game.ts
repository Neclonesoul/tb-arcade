import { difficulty01 } from '@/lib/game/difficulty';
import { clearStage, label } from '@/lib/game/draw';
import { aabb, lerp } from '@/lib/game/math';
import { SeededRandom } from '@/lib/game/rng';
import type { GameFactory, GameHost, GameLogic, Point, Rect } from '@/lib/game/types';

type HazardType = 'CAR' | 'TRUCK' | 'TAXI' | 'HOLE' | 'WORK';
interface Hazard { lane: number; y: number; type: HazardType; w: number; h: number }
const types: readonly HazardType[] = ['CAR', 'TRUCK', 'TAXI', 'HOLE', 'WORK'];

class Lane90 implements GameLogic {
  readonly id = 'lane-90' as const;
  readonly instruction = "Move lanes. Don't hit anything.";
  private readonly random: SeededRandom; private hazards: Hazard[] = []; private lane = 1; private x = 180; private distance = 0; private spawnY = -80; private alive = false; private roadOffset = 0;
  constructor(private readonly host: GameHost, seed: number) { this.random = new SeededRandom(seed); }
  start(): void { this.alive = true; this.lane = 1; this.x = this.laneX(1); this.distance = 0; this.hazards = []; this.spawnY = -90; this.roadOffset = 0; for (let i = 0; i < 6; i += 1) this.spawnRow(-100 - i * 150); }
  private laneX(lane: number): number { return 52 + lane * 128; }
  private spawnRow(y = this.spawnY): void {
    const blocked = this.random.next() < .38 ? 2 : 1; const lanes = [0, 1, 2];
    for (let i = lanes.length - 1; i > 0; i -= 1) { const j = this.random.int(0, i); [lanes[i], lanes[j]] = [lanes[j]!, lanes[i]!]; }
    for (const lane of lanes.slice(0, blocked)) { const type = this.random.pick(types); const truck = type === 'TRUCK'; this.hazards.push({ lane, y, type, w: truck ? 44 : type === 'WORK' ? 54 : 38, h: truck ? 82 : type === 'HOLE' ? 24 : 55 }); }
    this.spawnY = y - this.random.range(125, 165);
  }
  update(dt: number): void {
    if (!this.alive) return;
    const d = difficulty01(this.distance, 48); const speed = (158 + d * 158) * (this.host.mode === 'time-trial' ? 1.08 : 1);
    this.distance += speed * dt / 32; this.roadOffset = (this.roadOffset + speed * dt) % 56;
    this.x = lerp(this.x, this.laneX(this.lane), 1 - Math.pow(.0005, dt));
    const car: Rect = { x: this.x - 17, y: this.host.height - 132, w: 34, h: 58 };
    for (const hazard of this.hazards) {
      hazard.y += speed * dt;
      const rect: Rect = { x: this.laneX(hazard.lane) - hazard.w / 2, y: hazard.y, w: hazard.w, h: hazard.h };
      if (aabb(car, rect)) { this.alive = false; this.host.end(this.host.mode === 'time-trial' ? 0 : this.distance, 'ROAD CLOSED'); return; }
    }
    this.hazards = this.hazards.filter((hazard) => hazard.y < this.host.height + 100);
    const highest = Math.min(...this.hazards.map((hazard) => hazard.y), 0);
    if (highest > -220 || this.hazards.length < 4) this.spawnRow(Math.min(-90, highest - 145));
    if (this.host.mode === 'time-trial' && this.distance >= 120) { this.alive = false; const score = Math.max(1, Math.floor(1_000_000 - this.host.elapsed * 10_000)); this.host.end(score, 'TIME TRIAL COMPLETE', 'success'); return; }
    this.host.setScore(this.host.mode === 'time-trial' ? Math.max(0, Math.floor(this.distance / 120 * 100_000)) : this.distance);
  }
  private move(delta: number): void { const next = Math.max(0, Math.min(2, this.lane + delta)); if (next !== this.lane) { this.lane = next; this.host.feedback('tap'); } }
  render(ctx: CanvasRenderingContext2D): void {
    clearStage(ctx, this.host.width, this.host.height, '#ff876f');
    ctx.fillStyle = '#111719'; ctx.fillRect(20, 0, this.host.width - 40, this.host.height);
    ctx.fillStyle = '#d9d3a9'; ctx.fillRect(22, 0, 3, this.host.height); ctx.fillRect(this.host.width - 25, 0, 3, this.host.height);
    ctx.fillStyle = 'rgba(255,255,255,.42)';
    for (const x of [116, 244]) for (let y = -56 + this.roadOffset; y < this.host.height; y += 56) ctx.fillRect(x - 1, y, 2, 24);
    for (const hazard of this.hazards) {
      const x = this.laneX(hazard.lane); const c = hazard.type === 'TAXI' ? '#e7d66e' : hazard.type === 'HOLE' ? '#020304' : hazard.type === 'WORK' ? '#ff876f' : '#5f6c70';
      ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x - hazard.w / 2, hazard.y, hazard.w, hazard.h, hazard.type === 'HOLE' ? 12 : 5); ctx.fill();
      if (hazard.type !== 'HOLE') { ctx.fillStyle = 'rgba(8,11,13,.65)'; ctx.fillRect(x - hazard.w * .3, hazard.y + 8, hazard.w * .6, 10); }
    }
    const cy = this.host.height - 132; ctx.fillStyle = '#f2f5f4'; ctx.beginPath(); ctx.roundRect(this.x - 17, cy, 34, 58, 6); ctx.fill(); ctx.fillStyle = '#151b1d'; ctx.fillRect(this.x - 11, cy + 8, 22, 14); ctx.fillStyle = '#ff876f'; ctx.fillRect(this.x - 13, cy + 47, 6, 4); ctx.fillRect(this.x + 7, cy + 47, 6, 4);
    label(ctx, this.host.mode === 'time-trial' ? `TRIAL ${Math.min(120, Math.floor(this.distance))}/120KM / ${this.host.elapsed.toFixed(1)}S` : `NORTH / ${Math.floor(this.distance)}KM`, 34, 26);
  }
  pointer(point: Point, pressed: boolean): void { if (pressed) this.move(point.x < this.host.width / 2 ? -1 : 1); }
  key(code: string, pressed: boolean): void { if (!pressed) return; if (code === 'ArrowLeft' || code === 'KeyA') this.move(-1); if (code === 'ArrowRight' || code === 'KeyD') this.move(1); }
}
export const createGame: GameFactory = (host, seed) => new Lane90(host, seed);
