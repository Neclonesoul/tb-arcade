import { clearStage, label } from '@/lib/game/draw';
import { SeededRandom } from '@/lib/game/rng';
import type { GameFactory, GameHost, GameLogic, Point } from '@/lib/game/types';

type Mode = 'lead' | 'show' | 'input';
const symbols = ['△', '○', '□', '×'] as const;

class Signal implements GameLogic {
  readonly id = 'signal' as const;
  readonly instruction = 'Watch the transmission. Repeat it.';
  private readonly random: SeededRandom; private sequence: number[] = []; private playback: number[] = []; private mode: Mode = 'lead';
  private active = -1; private index = 0; private timer = .55; private response = 5; private alive = false;
  private burstScore = 0;
  constructor(private readonly host: GameHost, seed: number) { this.random = new SeededRandom(seed); }
  start(): void { this.sequence = []; this.burstScore = 0; this.alive = true; this.nextRound(); }
  private nextRound(): void {
    if (this.host.mode === 'burst') this.sequence = Array.from({ length: Math.min(6, 3 + Math.floor(this.burstScore / 700)) }, () => this.random.int(0, 3));
    else this.sequence.push(this.random.int(0, 3));
    this.playback = this.sequence.length >= 6 && this.sequence.length % 5 === 0 ? [...this.sequence].reverse() : [...this.sequence];
    this.mode = 'lead'; this.timer = this.host.mode === 'burst' ? .25 : .62; this.index = 0; this.active = -1; this.response = this.host.mode === 'burst' ? 2.2 : Math.max(2.7, 5 - this.sequence.length * .12);
  }
  update(dt: number): void {
    if (!this.alive) return;
    if (this.host.mode === 'burst' && this.host.elapsed >= 90) { this.alive = false; this.host.end(this.burstScore, 'BURST COMPLETE', 'success'); return; }
    this.timer -= dt;
    if (this.mode === 'lead' && this.timer <= 0) { this.mode = 'show'; this.timer = .18; this.index = 0; }
    else if (this.mode === 'show' && this.timer <= 0) {
      const flash = this.host.mode === 'burst' ? .22 : Math.max(.2, .48 - this.sequence.length * .015);
      if (this.active === -1 && this.index < this.playback.length) { this.active = this.playback[this.index]!; this.timer = flash * .55; this.host.feedback('tap'); }
      else if (this.active !== -1) { this.active = -1; this.index += 1; this.timer = flash * .45; }
      else { this.mode = 'input'; this.index = 0; this.timer = 999; }
    } else if (this.mode === 'input') {
      this.response -= dt;
      if (this.response <= 0) { this.alive = false; this.host.end(this.host.mode === 'burst' ? this.burstScore : Math.max(0, this.sequence.length - 1), 'SIGNAL LOST'); }
    }
  }
  private choose(value: number): void {
    if (this.mode !== 'input' || !this.alive) return;
    if (value !== this.playback[this.index]) { this.alive = false; this.host.end(this.host.mode === 'burst' ? this.burstScore : Math.max(0, this.sequence.length - 1), 'SIGNAL LOST'); return; }
    this.active = value; this.index += 1; this.host.feedback('success');
    if (this.index === this.playback.length) { const score = this.sequence.length; if (this.host.mode === 'burst') this.burstScore += 100 + Math.ceil(this.response * 25) + score * 10; this.host.setScore(this.host.mode === 'burst' ? this.burstScore : score); if ((this.host.mode === 'burst' ? this.burstScore : score) % 5 === 0) this.host.markPerfect(); this.host.feedback(score % 5 === 0 ? 'perfect' : 'success'); this.nextRound(); }
  }
  render(ctx: CanvasRenderingContext2D): void {
    clearStage(ctx, this.host.width, this.host.height, '#9cb8ff');
    label(ctx, this.playback.length >= 6 && this.playback.length % 5 === 0 ? 'TRANSMISSION / REVERSE' : 'TRANSMISSION / DIRECT', 18, 26);
    const size = 116; const gap = 12; const left = (this.host.width - size * 2 - gap) / 2; const top = (this.host.height - size * 2 - gap) / 2;
    for (let i = 0; i < 4; i += 1) {
      const x = left + (i % 2) * (size + gap); const y = top + Math.floor(i / 2) * (size + gap); const on = i === this.active;
      ctx.fillStyle = on ? '#9cb8ff' : '#151b22'; ctx.strokeStyle = on ? '#eaf0ff' : 'rgba(156,184,255,.28)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(x, y, size, size, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = on ? '#080b0d' : '#d8e2ff'; ctx.font = '400 46px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(symbols[i]!, x + size / 2, y + size / 2 + 1);
      label(ctx, `0${i + 1}`, x + 10, y + 17);
    }
    const status = this.mode === 'input' ? `REPEAT ${this.index}/${this.playback.length}` : this.mode === 'show' ? `RECEIVING ${Math.min(this.index + 1, this.playback.length)}/${this.playback.length}` : 'SYNC';
    label(ctx, this.host.mode === 'burst' ? `${status} / ${Math.max(0, Math.ceil(90 - this.host.elapsed))}S` : status, this.host.width / 2, top + size * 2 + gap + 34, 'center');
  }
  pointer(point: Point, pressed: boolean): void {
    if (!pressed) { this.active = -1; return; }
    const col = point.x < this.host.width / 2 ? 0 : 1; const row = point.y < this.host.height / 2 ? 0 : 1; this.choose(row * 2 + col);
  }
  key(code: string, pressed: boolean): void { if (!pressed) { this.active = -1; return; } const map: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }; if (code in map) this.choose(map[code]!); }
}
export const createGame: GameFactory = (host, seed) => new Signal(host, seed);
