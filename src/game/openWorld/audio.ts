import { readMuted, writeMuted } from './storage';

export type SfxId = 'pulse' | 'hit' | 'pickup' | 'sync' | 'ui' | 'dash' | 'win' | 'lose';

/** Runtime-synthesized score and effects; no remote audio assets. */
export class AudioSystem {
  muted = readMuted();
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private shimmer: GainNode | null = null;
  private readonly oscillators: OscillatorNode[] = [];
  private disposed = false;

  private ensureContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume();
    return this.context;
  }

  unlock(): void {
    if (!this.disposed && !this.muted) this.ensureContext();
  }

  startMusic(): void {
    if (this.disposed || this.muted || this.oscillators.length > 0) return;
    const context = this.ensureContext();
    if (!this.master) return;
    this.music = context.createGain();
    this.music.gain.value = 0.12;
    this.music.connect(this.master);
    this.shimmer = context.createGain();
    this.shimmer.gain.value = 0.005;
    this.shimmer.connect(this.master);
    const voices: Array<[number, OscillatorType, GainNode, number]> = [
      [55, 'sine', this.music, 0.42],
      [82.41, 'triangle', this.music, 0.12],
      [220, 'sine', this.shimmer, 0.09],
      [329.63, 'sine', this.shimmer, 0.045],
    ];
    for (const [frequency, type, destination, volume] of voices) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.value = volume;
      oscillator.connect(gain).connect(destination);
      oscillator.start();
      this.oscillators.push(oscillator);
    }
  }

  setProgress(synced: number): void {
    if (!this.context || !this.shimmer) return;
    this.shimmer.gain.setTargetAtTime(0.005 + synced * 0.007, this.context.currentTime, 0.6);
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    writeMuted(this.muted);
    if (this.master && this.context) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.context.currentTime, 0.03);
    if (!this.muted) this.startMusic();
    return this.muted;
  }

  sfx(id: SfxId): void {
    if (this.disposed || this.muted) return;
    const context = this.ensureContext();
    if (!this.master) return;
    const specs: Record<SfxId, [OscillatorType, number, number, number, number]> = {
      pulse: ['sine', 260, 720, 0.19, 0.2],
      hit: ['square', 150, 55, 0.13, 0.18],
      pickup: ['sine', 660, 1180, 0.16, 0.18],
      sync: ['triangle', 330, 990, 0.55, 0.22],
      ui: ['sine', 440, 540, 0.06, 0.12],
      dash: ['sawtooth', 180, 90, 0.1, 0.09],
      win: ['sine', 523, 1568, 0.85, 0.24],
      lose: ['sawtooth', 190, 45, 0.7, 0.2],
    };
    const [type, from, to, duration, volume] = specs[id];
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + duration);
    envelope.gain.setValueAtTime(volume, now);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(envelope).connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const oscillator of this.oscillators) {
      try { oscillator.stop(); } catch { /* Already stopped. */ }
      oscillator.disconnect();
    }
    this.oscillators.length = 0;
    this.music?.disconnect();
    this.shimmer?.disconnect();
    this.master?.disconnect();
    if (this.context && this.context.state !== 'closed') void this.context.close();
    this.context = null;
    this.master = null;
  }
}
