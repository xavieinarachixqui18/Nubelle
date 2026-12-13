// Pure Web Audio API retro chiptune sound effects & optional melody

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.07 * volume;
    this.playTone(784, 0.06, 'triangle', v, 0);
    this.playTone(1046.5, 0.08, 'triangle', v, 0.045);
  }

  playStart(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.07 * volume;
    this.playTone(523.25, 0.08, 'square', v * 0.7, 0);
    this.playTone(659.25, 0.08, 'square', v * 0.7, 0.07);
    this.playTone(783.99, 0.08, 'square', v * 0.7, 0.14);
    this.playTone(1046.5, 0.18, 'triangle', v, 0.21);
  }

  playHeart(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.065 * volume;
    this.playTone(659.25, 0.06, 'sine', v, 0);
    this.playTone(880, 0.07, 'sine', v, 0.05);
    this.playTone(1174.66, 0.12, 'triangle', v, 0.1);
  }

  playBack(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.06 * volume;
    this.playTone(659.25, 0.06, 'triangle', v, 0);
    this.playTone(493.88, 0.09, 'triangle', v, 0.055);
  }

  playJump(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
    gain.gain.setValueAtTime(0.06 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playSit(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.055 * volume;
    this.playTone(440, 0.05, 'triangle', v, 0);
    this.playTone(554.37, 0.07, 'triangle', v, 0.045);
  }

  playDoor(open: boolean, enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.06 * volume;
    if (open) {
      this.playTone(320, 0.07, 'triangle', v, 0);
      this.playTone(480, 0.1, 'triangle', v, 0.06);
    } else {
      this.playTone(420, 0.06, 'triangle', v, 0);
      this.playTone(220, 0.09, 'triangle', v, 0.05);
    }
  }

  playWindow(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.05 * volume;
    this.playTone(587.33, 0.05, 'sine', v, 0);
    this.playTone(880, 0.08, 'sine', v, 0.05);
  }

  playChalk(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.045 * volume;
    this.playTone(980, 0.04, 'triangle', v, 0);
    this.playTone(1240, 0.04, 'triangle', v, 0.05);
    this.playTone(1100, 0.05, 'triangle', v, 0.1);
  }

  playFaucet(on: boolean, enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bufferSize = Math.floor(ctx.sampleRate * (on ? 0.35 : 0.14));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = on ? 2200 : 1200;
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.08 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (on ? 0.34 : 0.13));

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  playToiletFlush(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const duration = 0.95;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const now = ctx.currentTime;
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14 * volume, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  playCoin(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.065 * volume;
    this.playTone(987.77, 0.06, 'triangle', v, 0); // B5
    this.playTone(1318.51, 0.11, 'sine', v * 1.1, 0.055); // E6
    this.playTone(1567.98, 0.14, 'triangle', v * 0.85, 0.11); // G6
  }

  playTrade(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.07 * volume;
    this.playTone(587.33, 0.07, 'triangle', v, 0);
    this.playTone(783.99, 0.07, 'triangle', v, 0.065);
    this.playTone(987.77, 0.08, 'triangle', v, 0.13);
    this.playTone(1174.66, 0.18, 'sine', v * 1.1, 0.195);
  }

  playSlide(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.65);
    gain.gain.setValueAtTime(0.055 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.7);
  }

  playPunch(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.11);
    gain.gain.setValueAtTime(0.08 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playHitWood(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.08 * volume;
    this.playTone(195, 0.06, 'square', v, 0);
    this.playTone(130, 0.08, 'triangle', v, 0.03);
  }

  playWoodBreak(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const duration = 0.24;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.16 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    this.playTone(110, 0.12, 'square', 0.07 * volume, 0);
  }

  playGlassBreak(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const duration = 0.3;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2200;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.14 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    this.playTone(1760, 0.05, 'sine', 0.06 * volume, 0);
    this.playTone(2349, 0.06, 'sine', 0.05 * volume, 0.04);
    this.playTone(1480, 0.08, 'triangle', 0.05 * volume, 0.08);
  }

  startBgm(volume = 0.5) {
    if (this.bgmTimer !== null) return;
    const melody = [
      523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33,
      523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 523.25,
    ];
    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      const note = melody[this.bgmStep % melody.length];
      this.playTone(note, 0.14, 'triangle', 0.035 * volume, 0);
      this.bgmStep += 1;
    }, 230);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const retroAudio = new RetroAudioEngine();

export function triggerAndroidHaptic(enabled: boolean, ms = 16) {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(ms);
  }
}
