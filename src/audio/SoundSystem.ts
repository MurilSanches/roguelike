import type { FloorTheme } from "../config/floorTheme";

const BASE_GAIN = 0.35;

export class SoundSystem {
  private ctx: AudioContext;
  private master: GainNode;
  private ambientOscs: OscillatorNode[] = [];
  private ambientGain: GainNode | null = null;
  private _muted = false;
  private _volume = 1.0;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = BASE_GAIN;
    this.master.connect(ctx.destination);
  }

  get muted(): boolean { return this._muted; }
  get volume(): number { return this._volume; }

  setVolume(v: number): void {
    this._volume = Math.max(0, Math.min(1, v));
    if (!this._muted) {
      this.master.gain.setTargetAtTime(this._volume * BASE_GAIN, this.ctx.currentTime, 0.05);
    }
  }

  toggleMute(): boolean {
    this._muted = !this._muted;
    this.master.gain.setTargetAtTime(
      this._muted ? 0 : this._volume * BASE_GAIN,
      this.ctx.currentTime, 0.05,
    );
    return this._muted;
  }

  // ── SFX ─────────────────────────────────────────────────────────
  playSwing(): void {
    this.sweep(200, 80, 0.08, "triangle", 0.22);
  }

  playHit(): void {
    this.noise(0.03, 0.14);
    this.tone(90, 0.06, "sine", 0.18);
  }

  playHitFlesh(): void {
    this.noise(0.04, 0.12);
    this.tone(80, 0.07, "sine", 0.16);
  }

  playHitMetal(): void {
    this.tone(1200, 0.06, "square", 0.10);
    this.tone(800,  0.10, "triangle", 0.12);
  }

  playHitBone(): void {
    this.noise(0.02, 0.06);
    this.tone(320, 0.04, "square", 0.12);
  }

  playDeath(): void {
    this.sweep(340, 40, 0.35, "sawtooth", 0.26);
  }

  playPlayerDeath(): void {
    this.sweep(440, 55, 0.8, "sawtooth", 0.32);
    this.after(250, () => this.sweep(330, 40, 0.6, "sine", 0.18));
  }

  playPickup(): void {
    [523, 659, 784].forEach((f, i) => this.after(i * 55, () => this.tone(f, 0.1, "sine", 0.16)));
  }

  playLevelUp(): void {
    [262, 330, 392, 523].forEach((f, i) => this.after(i * 75, () => this.tone(f, 0.16, "sine", 0.20)));
  }

  playBowShot(): void {
    this.sweep(760, 280, 0.11, "triangle", 0.18);
  }

  playStep(): void {
    this.noise(0.012, 0.05);
  }

  playSummon(): void {
    [220, 330, 440].forEach((f, i) => this.after(i * 80, () => this.tone(f, 0.2, "sawtooth", 0.12)));
  }

  playIcePulse(): void {
    this.sweep(880, 220, 0.4, "sine", 0.20);
    this.after(100, () => this.sweep(660, 180, 0.3, "triangle", 0.15));
  }

  playBreath(): void {
    this.noise(0.08, 0.22);
    this.sweep(380, 120, 0.5, "sawtooth", 0.18);
  }

  // ── Ambient ──────────────────────────────────────────────────────
  startAmbient(theme?: FloorTheme): void {
    this.stopAmbient(0);

    const ambGain = this.ctx.createGain();
    ambGain.gain.setValueAtTime(0, this.ctx.currentTime);
    ambGain.gain.linearRampToValueAtTime(0.07, this.ctx.currentTime + 3);
    ambGain.connect(this.master);
    this.ambientGain = ambGain;

    const freqs = theme?.ambientFreqs ?? [55, 110, 165, 220];
    const amps  = theme?.ambientAmps  ?? [0.50, 0.32, 0.18, 0.08];
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const g   = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freqs[i]!;
      g.gain.value = amps[i]!;

      const lfo     = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.06 + i * 0.025;
      lfoGain.gain.value  = 0.6;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();

      osc.connect(g);
      g.connect(ambGain);
      osc.start();
      this.ambientOscs.push(osc, lfo);
    }
  }

  stopAmbient(fadeMs = 400): void {
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, fadeMs / 4000);
    }
    const oscs = this.ambientOscs;
    this.ambientOscs = [];
    this.ambientGain = null;
    setTimeout(() => {
      oscs.forEach(o => { try { o.stop(); } catch (_) {} });
    }, fadeMs + 100);
  }

  // ── Primitives ────────────────────────────────────────────────────
  private tone(freq: number, dur: number, type: OscillatorType, vol: number): void {
    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  private sweep(f0: number, f1: number, dur: number, type: OscillatorType, vol: number): void {
    const osc  = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    const t = this.ctx.currentTime;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  private noise(dur: number, vol: number): void {
    const rate   = this.ctx.sampleRate;
    const len    = Math.ceil(rate * dur);
    const buffer = this.ctx.createBuffer(1, len, rate);
    const data   = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src  = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buffer;
    const t = this.ctx.currentTime;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  private after(ms: number, fn: () => void): void {
    if (ms === 0) { fn(); return; }
    setTimeout(fn, ms);
  }
}
