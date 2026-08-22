import { describe, expect, it } from 'vitest';
import { Reactor } from '@/games/reactor/game';
import { meltdownDifficulty } from '@/games/reactor/rules';
import type { GameHost } from '@/lib/game/types';

function host(mode: 'classic' | 'meltdown' = 'meltdown'): GameHost {
  return {
    width: 360,
    height: 640,
    reducedEffects: false,
    mode,
    elapsed: 0,
    feedback: () => undefined,
    setScore: () => undefined,
    markPerfect: () => undefined,
    end: () => undefined
  };
}

function control(game: Reactor, seconds: number): void {
  const steps = Math.floor(seconds * 120);
  for (let step = 0; step < steps && game.snapshot().alive; step += 1) {
    game.update(1 / 120);
    const snapshot = game.snapshot();
    snapshot.gauges.forEach((gauge, index) => {
      if (Math.abs(gauge.value - gauge.safe) <= gauge.width * 0.42) game.key(index === 0 ? 'Space' : index === 1 ? 'ArrowDown' : 'ArrowUp', true);
    });
  }
}

function idle(game: Reactor, seconds: number): void {
  for (let step = 0; step < Math.floor(seconds * 120); step += 1) game.update(1 / 120);
}

describe('Reactor Meltdown progression', () => {
  it('starts with one readable gauge and a protected opening', () => {
    const game = new Reactor(host(), 0x12345678); game.start();
    expect(game.snapshot()).toMatchObject({ hits: 0, health: 100, alive: true, gauges: [{ name: 'TEMP' }], difficulty: { gaugeCount: 1, phase: 'CALIBRATION' } });
    idle(game, 3.9);
    expect(game.snapshot()).toMatchObject({ health: 100, alive: true, difficulty: { gaugeCount: 1 } });
  });

  it('keeps a reasonably controlled player alive through the first 20 seconds', () => {
    const game = new Reactor(host(), 0x10203040); game.start(); control(game, 20);
    expect(game.snapshot().alive).toBe(true);
    expect(game.snapshot().hits).toBeGreaterThanOrEqual(4);
  });

  it('activates extra gauges only after both survival and demonstrated control', () => {
    const game = new Reactor(host(), 0xabcdef01); game.start();
    control(game, 11.5);
    expect(game.snapshot().gauges).toHaveLength(1);
    control(game, 1);
    expect(game.snapshot().gauges).toHaveLength(2);
    control(game, 27);
    expect(game.snapshot().hits).toBeGreaterThanOrEqual(12);
    expect(game.snapshot().gauges).toHaveLength(3);
  });

  it('ramps smoothly from forgiving calibration to a substantially harder endgame', () => {
    const opening = meltdownDifficulty(0, 0); const rising = meltdownDifficulty(20, 6); const endgame = meltdownDifficulty(90, 30);
    expect(opening).toMatchObject({ gaugeCount: 1, safeWidth: 0.34, speed: 0.3 });
    expect(rising.pressure).toBeGreaterThan(opening.pressure);
    expect(endgame.gaugeCount).toBe(3);
    expect(endgame.safeWidth).toBeLessThan(rising.safeWidth);
    expect(endgame.speed).toBeGreaterThan(rising.speed);
    expect(endgame.healthDrain).toBeGreaterThan(opening.healthDrain * 3);
  });

  it('reproduces seeded simulation for the same fixed input sequence', () => {
    const first = new Reactor(host(), 0xdecafbad); const second = new Reactor(host(), 0xdecafbad); first.start(); second.start();
    for (let step = 0; step < 2_400; step += 1) {
      first.update(1 / 120); second.update(1 / 120);
      const snapshot = first.snapshot();
      snapshot.gauges.forEach((gauge, index) => {
        if (Math.abs(gauge.value - gauge.safe) <= gauge.width * 0.35) {
          const key = index === 0 ? 'Space' : index === 1 ? 'ArrowDown' : 'ArrowUp'; first.key(key, true); second.key(key, true);
        }
      });
    }
    expect(second.snapshot()).toEqual(first.snapshot());
  });
});
