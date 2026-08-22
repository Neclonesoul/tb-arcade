import { difficulty01 } from '@/lib/game/difficulty';
import { clearStage, label } from '@/lib/game/draw';
import { clamp } from '@/lib/game/math';
import { SeededRandom } from '@/lib/game/rng';
import type { GameFactory, GameHost, GameLogic, Point } from '@/lib/game/types';
import { meltdownDifficulty, type MeltdownDifficulty } from './rules';

interface Gauge {
  name: string;
  value: number;
  velocity: number;
  safe: number;
  width: number;
  drift: number;
  driftPhase: number;
  driftFrequency: number;
  speedScale: number;
  graceUntil: number;
}

export interface ReactorSnapshot {
  elapsed: number;
  hits: number;
  health: number;
  alive: boolean;
  gauges: ReadonlyArray<Pick<Gauge, 'name' | 'value' | 'safe' | 'width' | 'graceUntil'>>;
  difficulty: MeltdownDifficulty;
}

const names = ['TEMP', 'PRESS', 'FLOW', 'VIB', 'POWER'] as const;
const FIXED_STEP = 1 / 120;

export class Reactor implements GameLogic {
  readonly id = 'reactor' as const;
  readonly instruction = 'Tap inside the safe zone.';
  private readonly random: SeededRandom;
  private gauges: Gauge[] = [];
  private score = 0;
  private hits = 0;
  private alive = false;
  private health = 100;
  private simulationTime = 0;
  private accumulator = 0;
  private activationLabel = '';
  private activationUntil = 0;

  constructor(private readonly host: GameHost, seed: number) { this.random = new SeededRandom(seed); }

  start(): void {
    this.alive = true;
    this.score = 0;
    this.hits = 0;
    this.health = 100;
    this.simulationTime = 0;
    this.accumulator = 0;
    this.activationLabel = '';
    this.activationUntil = 0;
    this.gauges = [this.host.mode === 'meltdown' ? this.makeMeltdownGauge('TEMP', 4) : this.makeClassicGauge('TEMP')];
  }

  private makeClassicGauge(name = this.random.pick(names)): Gauge {
    return { name, value: this.random.range(0.05, 0.3), velocity: this.random.next() < 0.5 ? 1 : -1, safe: this.random.range(0.28, 0.72), width: 0.28, drift: this.random.range(-0.25, 0.25), driftPhase: 0, driftFrequency: 0, speedScale: 1, graceUntil: 0 };
  }

  private makeMeltdownGauge(name: string, graceSeconds: number): Gauge {
    const difficulty = meltdownDifficulty(this.simulationTime, this.hits);
    const safe = this.random.range(0.38, 0.62);
    const side = this.random.next() < 0.5 ? -1 : 1;
    return {
      name,
      value: clamp(safe + side * difficulty.safeWidth * 0.92, 0.02, 0.98),
      velocity: -side,
      safe,
      width: difficulty.safeWidth,
      drift: 0,
      driftPhase: this.random.range(0, Math.PI * 2),
      driftFrequency: this.random.range(0.55, 1.15),
      speedScale: this.random.range(0.92, 1.08),
      graceUntil: this.simulationTime + graceSeconds
    };
  }

  update(dt: number): void {
    if (!this.alive) return;
    if (this.host.mode !== 'meltdown') { this.updateClassic(dt); return; }
    this.accumulator = Math.min(this.accumulator + Math.max(0, dt), 0.1);
    while (this.accumulator >= FIXED_STEP && this.alive) {
      this.stepMeltdown(FIXED_STEP);
      this.accumulator -= FIXED_STEP;
    }
  }

  private updateClassic(dt: number): void {
    const difficulty = difficulty01(this.hits, 12);
    for (const gauge of this.gauges) {
      gauge.drift += this.random.range(-0.45, 0.45) * dt;
      gauge.drift = clamp(gauge.drift, -0.42, 0.42);
      gauge.value += gauge.velocity * (0.42 + difficulty * 0.62 + gauge.drift) * dt;
      this.bounce(gauge);
    }
  }

  private stepMeltdown(dt: number): void {
    this.simulationTime += dt;
    const difficulty = meltdownDifficulty(this.simulationTime, this.hits);
    this.activateGauges(difficulty.gaugeCount);
    for (const gauge of this.gauges) {
      gauge.width += (difficulty.safeWidth - gauge.width) * Math.min(1, dt * 0.65);
      const drift = Math.sin(this.simulationTime * gauge.driftFrequency + gauge.driftPhase) * difficulty.driftAmplitude;
      gauge.value += gauge.velocity * Math.max(0.16, difficulty.speed * gauge.speedScale + drift) * dt;
      this.bounce(gauge);
      if (this.simulationTime >= gauge.graceUntil && Math.abs(gauge.value - gauge.safe) > gauge.width / 2) this.health -= difficulty.healthDrain * dt;
    }
    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
      this.host.end(this.score, 'CORE FAILURE');
    }
  }

  private bounce(gauge: Gauge): void {
    if (gauge.value >= 1) { gauge.value = 1; gauge.velocity = -1; }
    if (gauge.value <= 0) { gauge.value = 0; gauge.velocity = 1; }
  }

  private activateGauges(target: 1 | 2 | 3): void {
    while (this.gauges.length < target) {
      const name = names[this.gauges.length] ?? this.random.pick(names);
      this.gauges.push(this.makeMeltdownGauge(name, 3));
      this.activationLabel = `${name} ONLINE`;
      this.activationUntil = this.simulationTime + 2.4;
      this.host.feedback('warning');
    }
  }

  private resetMeltdownGauge(index: number): void {
    const name = this.gauges[index]?.name ?? names[index] ?? this.random.pick(names);
    this.gauges[index] = this.makeMeltdownGauge(name, Math.max(0.55, 1.15 - meltdownDifficulty(this.simulationTime, this.hits).pressure * 0.5));
  }

  private stabilise(index: number): void {
    const gauge = this.gauges[index];
    if (!gauge || !this.alive) return;
    const distance = Math.abs(gauge.value - gauge.safe);
    if (this.host.mode !== 'meltdown') { this.stabiliseClassic(distance, gauge); return; }
    const difficulty = meltdownDifficulty(this.simulationTime, this.hits);
    if (distance > gauge.width / 2) {
      this.health = Math.max(0, this.health - difficulty.missPenalty);
      this.host.feedback('warning');
      return;
    }
    const accuracy = 1 - distance / (gauge.width / 2);
    this.hits += 1;
    this.score += 100 + Math.floor(accuracy * 100) + Math.floor(this.hits * 4);
    if (accuracy > 0.86) this.host.markPerfect();
    this.host.feedback(accuracy > 0.86 ? 'perfect' : 'success');
    this.host.setScore(this.score);
    this.health = Math.min(100, this.health + difficulty.recovery);
    this.resetMeltdownGauge(index);
  }

  private stabiliseClassic(distance: number, gauge: Gauge): void {
    if (distance > gauge.width / 2) {
      this.alive = false;
      this.host.end(this.score, gauge.value < gauge.safe ? 'LOW TRIP' : 'HIGH TRIP');
      return;
    }
    const accuracy = 1 - distance / (gauge.width / 2);
    this.hits += 1;
    this.score += 100 + Math.floor(accuracy * 100) + Math.floor(this.hits * 4);
    if (accuracy > 0.86) this.host.markPerfect();
    this.host.feedback(accuracy > 0.86 ? 'perfect' : 'success');
    this.host.setScore(this.score);
    const count = this.hits >= 7 ? 2 : 1;
    this.gauges = Array.from({ length: count }, (_, gaugeIndex) => {
      const next = this.makeClassicGauge(names[(this.hits + gaugeIndex) % names.length]);
      next.width = Math.max(0.105, 0.28 - this.hits * 0.009);
      return next;
    });
  }

  snapshot(): ReactorSnapshot {
    return {
      elapsed: this.simulationTime,
      hits: this.hits,
      health: this.health,
      alive: this.alive,
      gauges: this.gauges.map(({ name, value, safe, width, graceUntil }) => ({ name, value, safe, width, graceUntil })),
      difficulty: meltdownDifficulty(this.simulationTime, this.hits)
    };
  }

  render(ctx: CanvasRenderingContext2D): void {
    clearStage(ctx, this.host.width, this.host.height, '#ffbf69');
    const difficulty = meltdownDifficulty(this.simulationTime, this.hits);
    label(ctx, this.host.mode === 'meltdown' ? `CORE ${Math.ceil(this.health)}% / ${difficulty.phase} / STABLE ${this.hits}` : `STABILISATIONS ${this.hits}`, 18, 26);
    if (this.host.mode === 'meltdown' && this.simulationTime < this.activationUntil) label(ctx, this.activationLabel, this.host.width / 2, 52, 'center');
    const areaHeight = Math.min(230, (this.host.height - 100) / this.gauges.length);
    this.gauges.forEach((gauge, index) => {
      const centerY = this.host.height / 2 + (index - (this.gauges.length - 1) / 2) * areaHeight;
      const centerX = this.host.width / 2;
      const radius = 102;
      const outside = Math.abs(gauge.value - gauge.safe) > gauge.width / 2;
      ctx.lineWidth = 13;
      ctx.strokeStyle = '#202729';
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, Math.PI * 0.82, Math.PI * 2.18);
      ctx.stroke();
      const start = Math.PI * 0.82 + gauge.safe * Math.PI * 1.36;
      ctx.strokeStyle = '#ffbf69';
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, start - gauge.width * Math.PI * 0.68, start + gauge.width * Math.PI * 0.68);
      ctx.stroke();
      const angle = Math.PI * 0.82 + gauge.value * Math.PI * 1.36;
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle);
      ctx.fillStyle = '#f4f7f6';
      ctx.fillRect(0, -1.5, radius + 9, 3);
      ctx.restore();
      ctx.fillStyle = '#f2f5f4';
      ctx.font = '700 20px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(gauge.name, centerX, centerY + 8);
      label(ctx, this.host.mode === 'meltdown' && outside ? gauge.value < gauge.safe ? 'LOW · WAIT' : 'HIGH · WAIT' : index === 0 ? 'TAP GAUGE' : 'SELECT GAUGE', centerX, centerY + 35, 'center');
    });
  }

  pointer(point: Point, pressed: boolean): void {
    if (!pressed) return;
    const section = this.host.height / this.gauges.length;
    this.stabilise(clamp(Math.floor(point.y / section), 0, this.gauges.length - 1));
  }

  key(code: string, pressed: boolean): void {
    if (pressed && (code === 'Space' || code === 'Enter')) this.stabilise(0);
    if (pressed && code === 'ArrowDown') this.stabilise(1);
    if (pressed && code === 'ArrowUp') this.stabilise(2);
  }
}

export const createGame: GameFactory = (host, seed) => new Reactor(host, seed);
