import type { FeedbackKind } from '@/lib/game/types';

const tones: Record<FeedbackKind, readonly [number, number, OscillatorType]> = {
  tap: [210, 0.035, 'sine'], success: [520, 0.07, 'sine'], warning: [150, 0.1, 'square'],
  perfect: [760, 0.13, 'triangle'], fail: [82, 0.2, 'sawtooth']
};

export class Feedback {
  private context?: AudioContext;
  constructor(private sound = true, private haptics = true) {}
  configure(sound: boolean, haptics: boolean): void { this.sound = sound; this.haptics = haptics; }
  trigger(kind: FeedbackKind): void {
    if (this.haptics && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      const pattern = kind === 'fail' ? [25, 20, 45] : kind === 'perfect' ? [10, 25, 10] : kind === 'warning' ? 20 : 8;
      try { navigator.vibrate(pattern); } catch { /* optional */ }
    }
    if (!this.sound || typeof window === 'undefined') return;
    try {
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') void this.context.resume();
      const [frequency, duration, type] = tones[kind];
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
      if (kind === 'fail') oscillator.frequency.exponentialRampToValueAtTime(42, this.context.currentTime + duration);
      gain.gain.setValueAtTime(0.0001, this.context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, this.context.currentTime + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + duration);
      oscillator.connect(gain).connect(this.context.destination);
      oscillator.start(); oscillator.stop(this.context.currentTime + duration + 0.01);
    } catch { /* silent mode */ }
  }
}
