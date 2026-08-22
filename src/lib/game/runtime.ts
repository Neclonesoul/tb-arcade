import type { GameId } from '@/games/registry';
import { Feedback } from '@/lib/audio/synth';
import { browserStore, type ArcadeSettings } from '@/lib/storage/store';
import { dailySeed, hashSeed } from './rng';
import type { GameFactory, GameLogic, GamePhase, GameRunOptions, Point, RuntimeSnapshot } from './types';

type Listener = (snapshot: RuntimeSnapshot) => void;

export class GameRuntime {
  private readonly context: CanvasRenderingContext2D;
  private readonly store = browserStore();
  private readonly feedbackEngine: Feedback;
  private game: GameLogic;
  private frame = 0;
  private lastTime = 0;
  private startedAt = 0;
  private run = 0;
  private score = 0;
  private phase: GamePhase = 'ready';
  private message = '';
  private newBest = false;
  private completedRunId: string | null = null;
  private rewards: RuntimeSnapshot['rewards'] = null;
  private submission: RuntimeSnapshot['submission'] = null;
  private perfects = 0;
  private listeners = new Set<Listener>();
  private abort = new AbortController();
  private logicalWidth = 360;
  private logicalHeight = 640;
  private settingsValue: ArcadeSettings;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly id: GameId,
    private readonly factory: GameFactory,
    private readonly options: GameRunOptions = { mode: 'classic' }
  ) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D is unavailable');
    this.context = context;
    this.settingsValue = this.store.settings();
    this.feedbackEngine = new Feedback(this.settingsValue.sound, this.settingsValue.haptics);
    this.game = this.createGame();
    this.bind();
    this.resize();
    this.frame = requestAnimationFrame(this.loop);
  }

  get instruction(): string { return this.game.instruction; }
  get settings(): ArcadeSettings { return { ...this.settingsValue }; }

  private createGame(): GameLogic {
    const seed = this.options.seed ? Number.parseInt(this.options.seed, 16) >>> 0 : dailySeed(this.id) ^ hashSeed(`${performance.now()}:${this.run++}`);
    const runtime = this;
    return this.factory({
      get width() { return runtime.logicalWidth; },
      get height() { return runtime.logicalHeight; },
      get reducedEffects() { return runtime.settingsValue.reducedEffects; },
      get mode() { return runtime.options.mode; },
      get elapsed() { return runtime.phase === 'playing' ? Math.max(0, performance.now() - runtime.startedAt) / 1000 : 0; },
      feedback: (kind) => this.feedbackEngine.trigger(kind),
      setScore: (score) => { this.score = Math.max(0, Math.floor(score)); this.emit(); },
      markPerfect: () => { this.perfects += 1; },
      end: (score, message, outcome = 'fail') => this.end(score, message, outcome)
    }, seed, this.options);
  }

  private bind(): void {
    const options = { signal: this.abort.signal };
    window.addEventListener('resize', this.resize, options);
    window.addEventListener('orientationchange', this.resize, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); }, options);
    window.addEventListener('pagehide', () => this.pause(), options);
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault(), options);
    this.canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.canvas.setPointerCapture(event.pointerId);
      if (this.phase === 'playing') this.game.pointer(this.point(event), true);
    }, options);
    const release = (event: PointerEvent) => {
      event.preventDefault();
      if (this.phase === 'playing') this.game.pointer(this.point(event), false);
    };
    this.canvas.addEventListener('pointerup', release, options);
    this.canvas.addEventListener('pointercancel', release, options);
    window.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (event.code === 'Escape') { this.phase === 'playing' ? this.pause() : this.resume(); return; }
      if (this.phase === 'playing') this.game.key(event.code, true);
    }, options);
    window.addEventListener('keyup', (event) => {
      if (this.phase === 'playing') this.game.key(event.code, false);
    }, options);
  }

  private point(event: PointerEvent): Point {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (this.logicalWidth / rect.width),
      y: (event.clientY - rect.top) * (this.logicalHeight / rect.height)
    };
  }

  private resize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.max(1, Math.min(window.devicePixelRatio || 1, 2.5));
    this.logicalWidth = 360;
    this.logicalHeight = Math.max(540, Math.min(760, 360 * (rect.height / rect.width)));
    this.canvas.width = Math.max(1, Math.round(rect.width * ratio));
    this.canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const scale = rect.width / this.logicalWidth;
    this.context.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0);
    this.game.resize?.();
  };

  private loop = (time: number): void => {
    const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.05) : 0;
    this.lastTime = time;
    if (this.phase === 'playing') this.game.update(dt);
    this.context.save();
    this.context.setTransform(this.context.getTransform());
    this.game.render(this.context);
    this.context.restore();
    this.frame = requestAnimationFrame(this.loop);
  };

  private end(score: number, message: string, outcome: 'success' | 'fail'): void {
    if (this.phase !== 'playing') return;
    this.score = Math.max(0, Math.floor(score));
    const durationMs = Math.max(0, performance.now() - this.startedAt);
    const result = this.store.finish(this.id, this.score, durationMs, { mode: this.options.mode, perfects: this.perfects, ...(this.options.challengeId ? { challengeId: this.options.challengeId } : {}), ...(this.options.dailyId ? { dailyId: this.options.dailyId } : {}), ...(this.options.weeklyId ? { weeklyId: this.options.weeklyId } : {}) });
    this.newBest = result.newBest;
    this.completedRunId = result.run.runId;
    this.rewards = result.rewards;
    if (this.options.ranked && this.options.seed && this.options.challengeId && this.options.expiresAt && this.options.gameVersion && this.options.rulesVersion) {
      this.store.queue({ status: 'queued', attempts: 0, lastAttemptAt: null, payload: { runId: result.run.runId, game: this.id, mode: this.options.mode, score: this.score, durationMs: Math.floor(durationMs), seed: this.options.seed, challengeId: this.options.challengeId, gameVersion: this.options.gameVersion, rulesVersion: this.options.rulesVersion, createdAt: result.run.playedAt, expiresAt: this.options.expiresAt } });
      this.submission = 'queued';
    } else this.submission = 'local';
    this.message = message;
    this.phase = 'over';
    this.feedbackEngine.trigger(outcome === 'success' ? 'success' : 'fail');
    this.emit();
  }

  private snapshot(): RuntimeSnapshot {
    const record = this.store.record(this.id); const best = this.options.mode === 'classic' ? record.best : record.modeBests[this.options.mode] ?? null;
    return { phase: this.phase, score: this.score, best, message: this.message, newBest: this.newBest, mode: this.options.mode, runId: this.completedRunId, rewards: this.rewards, submission: this.submission };
  }
  private emit(): void { const value = this.snapshot(); this.listeners.forEach((listener) => listener(value)); }
  subscribe(listener: Listener): () => void { this.listeners.add(listener); listener(this.snapshot()); return () => this.listeners.delete(listener); }

  start(): void {
    this.game.destroy?.();
    this.score = 0; this.message = ''; this.newBest = false; this.completedRunId = null; this.rewards = null; this.submission = null; this.perfects = 0;
    this.game = this.createGame();
    this.game.start();
    this.phase = 'playing';
    this.startedAt = performance.now();
    this.store.begin(this.id);
    this.feedbackEngine.trigger('tap');
    this.emit();
  }
  restart(): void { this.start(); }
  pause(): void { if (this.phase === 'playing') { this.phase = 'paused'; this.emit(); } }
  resume(): void { if (this.phase === 'paused') { this.lastTime = performance.now(); this.phase = 'playing'; this.emit(); } }
  updateSettings(patch: Partial<ArcadeSettings>): ArcadeSettings {
    this.settingsValue = this.store.updateSettings(patch);
    this.feedbackEngine.configure(this.settingsValue.sound, this.settingsValue.haptics);
    this.emit();
    return this.settings;
  }
  destroy(): void {
    cancelAnimationFrame(this.frame);
    this.abort.abort();
    this.game.destroy?.();
    this.listeners.clear();
  }
}
