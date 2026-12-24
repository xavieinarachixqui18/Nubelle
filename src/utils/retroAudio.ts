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

    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };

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
    // Bright metallic bell chime with harmonic partials
    const partials: Array<[number, number, number]> = [
      [1046.5, 0.085, 0.42], // C6 fundamental
      [2093.0, 0.05, 0.32],  // C7 octave
      [1567.98, 0.04, 0.28], // G6 shimmer
      [2637.02, 0.025, 0.2], // E7 bright ring
    ];
    for (const [freq, amp, dur] of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp * volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  // Sonido de chupón (suction-cup pop) al dar cada paso
  playStepChupon(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Suction pop upward sweep
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.055);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.085);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085 * volume, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.1);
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
    noise.onended = () => {
      noise.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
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

  // Sonido de bolsa plástica aplastándose al golpear
  playPunch(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.27;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Crinkle impulse clusters simulating crushed plastic film
    let hold = 0;
    for (let i = 0; i < bufferSize; i++) {
      const progress = i / bufferSize;
      const squishEnv =
        0.55 +
        0.45 * Math.sin(progress * Math.PI * 6.5) * Math.sin(progress * Math.PI);
      if (i % 18 === 0 || Math.random() < 0.07) {
        hold = (Math.random() * 2 - 1) * (Math.random() < 0.25 ? 1.0 : 0.42);
      } else {
        hold *= 0.86;
      }
      data[i] = hold * squishEnv * (1 - progress * 0.4);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1350;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.linearRampToValueAtTime(4400, now + 0.11);
    bp.frequency.linearRampToValueAtTime(1950, now + duration);
    bp.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22 * volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(hp);
    hp.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    noise.onended = () => {
      noise.disconnect();
      hp.disconnect();
      bp.disconnect();
      gain.disconnect();
    };
    noise.start(now);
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

  playHitPlayer(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.1 * volume;
    this.playTone(240, 0.07, 'square', v, 0);
    this.playTone(145, 0.11, 'triangle', v, 0.03);
  }

  playWhistle(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2750, now);
    osc.frequency.linearRampToValueAtTime(2950, now + 0.15);
    lfo.frequency.value = 34;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11 * volume, now + 0.02);
    gain.gain.setValueAtTime(0.11 * volume, now + 0.34);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.5);
    lfo.stop(now + 0.5);
  }

  playPowerup(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.07 * volume;
    this.playTone(523.25, 0.07, 'triangle', v, 0);
    this.playTone(659.25, 0.07, 'triangle', v, 0.06);
    this.playTone(783.99, 0.07, 'triangle', v, 0.12);
    this.playTone(1046.5, 0.16, 'sine', v * 1.15, 0.18);
  }

  playSuccess(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.075 * volume;
    this.playTone(659.25, 0.08, 'triangle', v, 0);
    this.playTone(783.99, 0.08, 'triangle', v, 0.08);
    this.playTone(1046.5, 0.22, 'sine', v * 1.1, 0.16);
  }

  playFail(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.07 * volume;
    this.playTone(349.23, 0.11, 'sawtooth', v * 0.7, 0);
    this.playTone(277.18, 0.2, 'sawtooth', v * 0.7, 0.12);
  }

  playDuelStart(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.08 * volume;
    this.playTone(440, 0.07, 'square', v * 0.7, 0);
    this.playTone(587.33, 0.07, 'square', v * 0.7, 0.07);
    this.playTone(880, 0.09, 'triangle', v, 0.14);
    this.playTone(1046.5, 0.2, 'triangle', v * 1.1, 0.22);
  }

  playAppleEat(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.075 * volume;
    this.playTone(240, 0.045, 'sawtooth', v * 0.65, 0);
    this.playTone(190, 0.045, 'sawtooth', v * 0.65, 0.085);
    this.playTone(659.25, 0.07, 'sine', v, 0.17);
    this.playTone(880, 0.08, 'sine', v, 0.23);
    this.playTone(1174.66, 0.14, 'triangle', v * 1.1, 0.29);
  }

  playAppleBounce(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(270, now + 0.15);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1 * volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playAppleSplat(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.3);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration);
    filter.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    this.playTone(155, 0.11, 'triangle', 0.09 * volume, 0);
  }

  playRainbowThrow(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.065 * volume;
    this.playTone(523.25, 0.05, 'sine', v, 0);
    this.playTone(783.99, 0.06, 'triangle', v, 0.035);
    this.playTone(1046.5, 0.08, 'sine', v, 0.07);
  }

  playSlash(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09 * volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
    this.playTone(1318.5, 0.07, 'sine', 0.045 * volume, 0.02);
  }

  playSideDodge(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085 * volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playCountdownBeep(finalGo = false, enabled = true, volume = 0.7) {
    if (!enabled) return;
    if (finalGo) {
      this.playTone(784, 0.14, 'triangle', 0.12 * volume, 0);
      this.playTone(1046.5, 0.22, 'sine', 0.13 * volume, 0.08);
    } else {
      this.playTone(523.25, 0.14, 'triangle', 0.1 * volume, 0);
    }
  }

  playRouletteTick(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(980, 0.04, 'square', 0.045 * volume, 0);
  }

  playRouletteLand(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(659.25, 0.09, 'triangle', 0.1 * volume, 0);
    this.playTone(880, 0.11, 'triangle', 0.11 * volume, 0.07);
    this.playTone(1174.66, 0.18, 'sine', 0.11 * volume, 0.14);
  }

  playLavaErupt(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.36;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 0.75);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    this.playTone(145, 0.28, 'sawtooth', 0.09 * volume, 0);
  }

  playLavaBurn(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.35);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14 * volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.37);
    this.playTone(220, 0.25, 'square', 0.07 * volume, 0.05);
  }

  playSinisterLaugh(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitches = [360, 310, 270, 225];
    pitches.forEach((p, idx) => {
      const start = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(p * 1.15, start);
      osc.frequency.exponentialRampToValueAtTime(p * 0.65, start + 0.09);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.07 * volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.095);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.1);
    });
  }

  playRopeWhoosh(speedFactor = 1, enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.11;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650 * Math.min(2, speedFactor), now);
    bp.Q.value = 2.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  playRopeSnap(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(170, 0.16, 'sawtooth', 0.12 * volume, 0);
    this.playTone(110, 0.25, 'triangle', 0.12 * volume, 0.08);
  }

  /** Sharp whip-crack ("chicotazo") + ground impact thud when the fiery rope slaps the floor. */
  playWhipCrack(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // 1. Supersonic whip snap noise burst
    const dur = 0.16;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.pow(1 - i / bufSize, 3.4);
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.frequency.exponentialRampToValueAtTime(720, now + dur);
    bp.Q.value = 1.25;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      gain.disconnect();
    };
    src.start(now);

    // 2. Heavy ground slap bass punch
    this.playTone(125, 0.09, 'sawtooth', 0.14 * volume, 0);
    this.playTone(62, 0.14, 'sine', 0.16 * volume, 0.01);
  }

  /** Crunchy crackling fire embers & low volcanic sizzle for the fiery rock jump rope. */
  playFireEmbersCrackle(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.28;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      // Sparse sharp crackle pops over warm hiss
      const pop = Math.random() > 0.992 ? (Math.random() * 2 - 1) * 1.0 : 0;
      const hiss = (Math.random() * 2 - 1) * 0.22;
      d[i] = (hiss + pop) * Math.sin((i / bufSize) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1650 + Math.random() * 550, now);
    hp.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.085 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      src.disconnect();
      hp.disconnect();
      gain.disconnect();
    };
    src.start(now);
  }

  /** Sharp warning tick for Parkour 4-tick spike plates. */
  playParkourSpikeTick(tickNum: number, enabled = true, volume = 0.7) {
    if (!enabled) return;
    const freq = 520 + Math.min(3, Math.max(0, tickNum)) * 185;
    this.playTone(freq, 0.065, 'square', 0.075 * volume, 0);
  }

  /** Metallic upward snap when Parkour spikes erupt after 4 ticks. */
  playParkourSpikeSnap(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(220, 0.09, 'sawtooth', 0.14 * volume, 0);
    this.playTone(980, 0.11, 'triangle', 0.12 * volume, 0.01);
  }

  /** Quick splashy slip cue when stepping into a Parkour water puddle. */
  playParkourSplash(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(340, 0.08, 'sine', 0.08 * volume, 0);
    this.playTone(540, 0.09, 'triangle', 0.06 * volume, 0.03);
  }

  /** Fiery sizzle zap when touching a Parkour fire zone. */
  playParkourFireBurn(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playFireEmbersCrackle(enabled, Math.min(1, volume * 1.4));
    this.playTone(190, 0.18, 'sawtooth', 0.14 * volume, 0);
  }

  /** Loud comedic cartoon giant-hand slap ("¡BOFETADA!") sound effect. */
  playGiantSlap(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.17;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.0);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + dur);
    bp.Q.value = 1.1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      gain.disconnect();
    };
    src.start(now);
    this.playTone(165, 0.11, 'triangle', 0.18 * volume, 0);
    this.playTone(480, 0.06, 'sine', 0.1 * volume, 0.02);
  }

  /**
   * Shrill creepy demonic opening yell ("¡AHHHH SALTAAAAAR!") followed by
   * a playful melodic "je-je-je" giggle for Demonic Nubelle.
   */
  playDemonJumpStartScream(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Subtle creepy cave echo bus
    const echoIn = ctx.createGain();
    echoIn.gain.setValueAtTime(1.0, now);
    const delay = ctx.createDelay(0.45);
    delay.delayTime.setValueAtTime(0.16, now);
    const fb = ctx.createGain();
    fb.gain.setValueAtTime(0.32, now);
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.setValueAtTime(2400, now);
    echoIn.connect(ctx.destination);
    echoIn.connect(delay);
    delay.connect(echoLp);
    echoLp.connect(fb);
    fb.connect(delay);
    echoLp.connect(ctx.destination);

    // Helper for shrill formant vowel tone with spooky vibrato
    const spawnShrillVoice = (
      start: number,
      dur: number,
      fStart: number,
      fMid: number,
      fEnd: number,
      fForm1: number,
      fForm2: number,
      amp: number,
      vibRate = 9.5,
      vibDepth = 26
    ) => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const bp1 = ctx.createBiquadFilter();
      const bp2 = ctx.createBiquadFilter();
      const mix = ctx.createGain();
      const out = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(fStart, start);
      osc1.frequency.exponentialRampToValueAtTime(fMid, start + dur * 0.42);
      osc1.frequency.exponentialRampToValueAtTime(fEnd, start + dur);
      osc2.frequency.setValueAtTime(fStart * 1.995, start);
      osc2.frequency.exponentialRampToValueAtTime(fMid * 2.01, start + dur * 0.42);
      osc2.frequency.exponentialRampToValueAtTime(fEnd * 1.98, start + dur);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(vibRate, start);
      lfoGain.gain.setValueAtTime(vibDepth, start);
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);
      lfoGain.connect(osc2.frequency);

      bp1.type = 'bandpass';
      bp1.frequency.setValueAtTime(fForm1, start);
      bp1.Q.value = 3.2;
      bp2.type = 'bandpass';
      bp2.frequency.setValueAtTime(fForm2, start);
      bp2.Q.value = 4.0;

      mix.gain.setValueAtTime(0.65, start);
      out.gain.setValueAtTime(0.0001, start);
      out.gain.linearRampToValueAtTime(amp * volume, start + Math.min(0.045, dur * 0.18));
      out.gain.setValueAtTime(amp * volume * 0.88, start + dur * 0.65);
      out.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc1.connect(mix);
      osc2.connect(mix);
      mix.connect(bp1);
      mix.connect(bp2);
      bp1.connect(out);
      bp2.connect(out);
      out.connect(echoIn);

      osc1.onended = () => {
        osc1.disconnect();
        osc2.disconnect();
        lfo.disconnect();
        lfoGain.disconnect();
        bp1.disconnect();
        bp2.disconnect();
        mix.disconnect();
        out.disconnect();
      };
      osc1.start(start);
      osc2.start(start);
      lfo.start(start);
      osc1.stop(start + dur + 0.03);
      osc2.stop(start + dur + 0.03);
      lfo.stop(start + dur + 0.03);
    };

    // 1. Eerie shrill "¡AHHHH...!"
    spawnShrillVoice(now, 0.56, 590, 1180, 940, 880, 2050, 0.15, 11.5, 34);

    // 2. Sharp "S-" hiss for "SALTAAAAAR!"
    const hissDur = 0.11;
    const hissBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * hissDur), ctx.sampleRate);
    const hd = hissBuf.getChannelData(0);
    for (let i = 0; i < hd.length; i++) {
      hd[i] = (Math.random() * 2 - 1) * Math.sin((i / hd.length) * Math.PI);
    }
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = hissBuf;
    const hissHp = ctx.createBiquadFilter();
    hissHp.type = 'highpass';
    hissHp.frequency.setValueAtTime(4200, now + 0.54);
    const hissG = ctx.createGain();
    hissG.gain.setValueAtTime(0.11 * volume, now + 0.54);
    hissSrc.connect(hissHp);
    hissHp.connect(hissG);
    hissG.connect(echoIn);
    hissSrc.onended = () => {
      hissSrc.disconnect();
      hissHp.disconnect();
      hissG.disconnect();
    };
    hissSrc.start(now + 0.54);

    // 3. Stretched haunting shriek "ALTAAAAAR!"
    spawnShrillVoice(now + 0.61, 0.17, 720, 920, 620, 940, 1850, 0.13, 8, 16);
    spawnShrillVoice(now + 0.77, 0.52, 820, 1260, 660, 980, 2240, 0.16, 13, 42);

    // 4. Melodious teasing demonic "je-je-je-je-jé!" (creepy minor-key motif: E5-G5-F#5-D#5-E5)
    const melody = [
      { t: 1.32, f: 659.25, d: 0.12 }, // E5  "je"
      { t: 1.46, f: 783.99, d: 0.12 }, // G5  "je"
      { t: 1.60, f: 739.99, d: 0.13 }, // F#5 "je"
      { t: 1.75, f: 622.25, d: 0.13 }, // D#5 "je"
      { t: 1.90, f: 659.25, d: 0.28 }, // E5  "jé!"
    ];
    for (const n of melody) {
      spawnShrillVoice(
        now + n.t,
        n.d,
        n.f * 0.98,
        n.f * 1.05,
        n.f * 0.92,
        1320,
        2450,
        0.13,
        14,
        18
      );
    }

    // Cleanup echo bus safely after tail decays
    setTimeout(() => {
      try {
        echoIn.disconnect();
        delay.disconnect();
        fb.disconnect();
        echoLp.disconnect();
      } catch {
        // ignore if context closed
      }
    }, 3400);
  }

  /** Mocking macabre demonic laugh ("mua-ha-ha-ha!") for Demonic Nubelle. */
  playDemonicLaugh(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bursts = [
      { t: 0.0, f0: 250, f1: 185, d: 0.14 },
      { t: 0.17, f0: 225, f1: 155, d: 0.15 },
      { t: 0.35, f0: 195, f1: 125, d: 0.16 },
      { t: 0.54, f0: 165, f1: 92, d: 0.28 },
    ];
    for (const b of bursts) {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      sub.type = 'square';
      osc.frequency.setValueAtTime(b.f0, now + b.t);
      osc.frequency.exponentialRampToValueAtTime(b.f1, now + b.t + b.d);
      sub.frequency.setValueAtTime(b.f0 * 0.5, now + b.t);
      sub.frequency.exponentialRampToValueAtTime(b.f1 * 0.48, now + b.t + b.d);
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(640, now + b.t);
      lp.Q.value = 1.9;
      gain.gain.setValueAtTime(0.001, now + b.t);
      gain.gain.linearRampToValueAtTime(0.11 * volume, now + b.t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + b.t + b.d);
      osc.connect(lp);
      sub.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        sub.disconnect();
        lp.disconnect();
        gain.disconnect();
      };
      osc.start(now + b.t);
      sub.start(now + b.t);
      osc.stop(now + b.t + b.d + 0.02);
      sub.stop(now + b.t + b.d + 0.02);
    }
  }

  playKartTurbo(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.26);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11 * volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.33);
    this.playTone(587.33, 0.12, 'triangle', 0.08 * volume, 0.04);
    this.playTone(880, 0.18, 'sine', 0.09 * volume, 0.1);
  }

  /** Choked/bogged-down engine sputter that coughs and then roars into boost! */
  playKartBoostBog(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Low sputtering engine oscillator (choked glug-glug -> revving roar)
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.linearRampToValueAtTime(52, now + 0.12);
    osc.frequency.linearRampToValueAtTime(92, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.62);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.88);
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(22, now);
    lfo.frequency.linearRampToValueAtTime(38, now + 0.45);
    lfoGain.gain.setValueAtTime(28, now);
    lfoGain.gain.exponentialRampToValueAtTime(3, now + 0.65);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    lp.frequency.exponentialRampToValueAtTime(1600, now + 0.52);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18 * volume, now + 0.04);
    gain.gain.setValueAtTime(0.14 * volume, now + 0.22);
    gain.gain.linearRampToValueAtTime(0.19 * volume, now + 0.48);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.94);
    lfo.stop(now + 0.94);

    // Exhaust cough/smoke noise puff
    const bufLen = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      const env = Math.pow(1 - i / bufLen, 1.5);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = buf;
    const nFilt = ctx.createBiquadFilter();
    nFilt.type = 'bandpass';
    nFilt.frequency.setValueAtTime(340, now);
    nFilt.frequency.exponentialRampToValueAtTime(980, now + 0.36);
    nFilt.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.15 * volume, now + 0.06);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    nSrc.connect(nFilt);
    nFilt.connect(nGain);
    nGain.connect(ctx.destination);
    nSrc.start(now + 0.06);
  }

  playScreamStun(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(980, 0.08, 'square', 0.1 * volume, 0);
    this.playTone(740, 0.09, 'sawtooth', 0.1 * volume, 0.06);
    this.playTone(1240, 0.12, 'square', 0.09 * volume, 0.12);
    this.playTone(520, 0.18, 'triangle', 0.11 * volume, 0.18);
  }

  playSparkleDig(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(783.99, 0.08, 'sine', 0.11 * volume, 0);
    this.playTone(1046.5, 0.1, 'triangle', 0.12 * volume, 0.06);
    this.playTone(1318.5, 0.14, 'sine', 0.13 * volume, 0.12);
    this.playTone(1568, 0.22, 'sine', 0.12 * volume, 0.18);
  }

  playKartSpinout(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.095 * volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
    this.playTone(340, 0.14, 'triangle', 0.08 * volume, 0.12);
    this.playTone(230, 0.18, 'triangle', 0.08 * volume, 0.24);
  }

  playRabbitFound(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(659.25, 0.08, 'triangle', 0.1 * volume, 0);
    this.playTone(783.99, 0.09, 'triangle', 0.1 * volume, 0.06);
    this.playTone(1046.5, 0.12, 'sine', 0.11 * volume, 0.12);
    this.playTone(1318.5, 0.2, 'sine', 0.12 * volume, 0.19);
  }

  private playSleighShake(volume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.065;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.025 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      src.disconnect();
      hp.disconnect();
      gain.disconnect();
    };
    src.start(now);
  }

  // Canción original libre de derechos con cascabeles y celesta navideña ("Nieve en Arcoíris")
  startBgm(volume = 0.5) {
    if (this.bgmTimer !== null) return;
    // Original festive celesta melody (0 = rest) in C major with warm winter bell voicings
    const lead: number[] = [
      783.99, 1046.5, 987.77, 783.99, 880.0, 1046.5, 783.99, 0,
      698.46, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99, 0,
      1046.5, 1174.66, 1318.51, 1046.5, 1174.66, 987.77, 880.0, 783.99,
      698.46, 880.0, 987.77, 783.99, 1046.5, 0, 783.99, 0,
    ];
    const bass: number[] = [
      261.63, 0, 392.0, 0, 349.23, 0, 261.63, 0,
      174.61, 0, 261.63, 0, 196.0, 0, 293.66, 0,
      261.63, 0, 329.63, 0, 196.0, 0, 246.94, 0,
      174.61, 0, 196.0, 0, 261.63, 329.63, 261.63, 0,
    ];
    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      const idx = this.bgmStep % lead.length;
      const n = lead[idx];
      const b = bass[idx];
      if (n > 0) {
        // Music-box / celesta bell tone + subtle harmonic octave
        this.playTone(n, 0.26, 'sine', 0.036 * volume, 0);
        this.playTone(n * 2, 0.14, 'sine', 0.011 * volume, 0);
      }
      if (b > 0) {
        this.playTone(b, 0.34, 'triangle', 0.028 * volume, 0);
      }
      if (idx % 2 === 1) {
        this.playSleighShake(volume);
      }
      this.bgmStep += 1;
    }, 220);
  }

  playSleepLullaby(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.055 * volume;
    this.playTone(523.25, 0.22, 'sine', v, 0);
    this.playTone(659.25, 0.22, 'sine', v, 0.16);
    this.playTone(783.99, 0.34, 'sine', v * 0.9, 0.32);
  }

  playMirrorSparkle(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.05 * volume;
    this.playTone(880, 0.08, 'sine', v, 0);
    this.playTone(1174.66, 0.09, 'sine', v, 0.06);
    this.playTone(1567.98, 0.14, 'triangle', v * 0.9, 0.12);
  }

  playCookChime(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const v = 0.06 * volume;
    this.playTone(587.33, 0.08, 'triangle', v, 0);
    this.playTone(783.99, 0.08, 'triangle', v, 0.08);
    this.playTone(1046.5, 0.16, 'sine', v, 0.16);
  }

  playPainScream(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.44);

    osc2.frequency.setValueAtTime(760, now);
    osc2.frequency.exponentialRampToValueAtTime(1180, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(420, now + 0.44);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, now);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      osc2.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.48);
    osc2.stop(now + 0.48);
  }

  playGiantStomp(enabled = true, volume = 0.7, tier = 0) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = Math.max(52, 108 - tier * 10);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.8, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.28);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2 * volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.32);
  }

  playTomatoSplat(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.32;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const p = i / bufSize;
      const wet = 0.65 + 0.35 * Math.sin(p * Math.PI * 9);
      d[i] = (Math.random() * 2 - 1) * wet * Math.pow(1 - p, 0.9);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + dur);
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(now);

    this.playTone(130, 0.14, 'triangle', 0.11 * volume, 0);
  }

  playTagTouch(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.14, 'triangle', 0.14 * volume, idx * 0.045);
    });
  }

  playSpeedBoost(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.24);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11 * volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Sonido campanoso trompetoso para cada luz del semáforo de carreras (3, 2, 1)
  playBellTrumpetCountdown(step: number, enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = step >= 3 ? 349.23 : step === 2 ? 440 : 523.25; // F4, A4, C5

    // Metallic bell ring ("¡DING!")
    const bellPartials: Array<[number, number, number]> = [
      [baseFreq * 2, 0.11, 0.45],
      [baseFreq * 4, 0.06, 0.3],
      [baseFreq * 3.01, 0.045, 0.28],
    ];
    for (const [freq, amp, dur] of bellPartials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(amp * volume, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    // Brassy trumpet stab ("¡BAP!")
    const tOsc = ctx.createOscillator();
    const tOsc2 = ctx.createOscillator();
    const tFilter = ctx.createBiquadFilter();
    const tGain = ctx.createGain();
    tOsc.type = 'sawtooth';
    tOsc2.type = 'square';
    tOsc.frequency.setValueAtTime(baseFreq * 0.97, now);
    tOsc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.04);
    tOsc2.frequency.setValueAtTime(baseFreq * 1.005, now);
    tFilter.type = 'lowpass';
    tFilter.frequency.setValueAtTime(2200, now);
    tFilter.frequency.exponentialRampToValueAtTime(850, now + 0.32);
    tFilter.Q.value = 2.4;
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.095 * volume, now + 0.025);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    tOsc.connect(tFilter);
    tOsc2.connect(tFilter);
    tFilter.connect(tGain);
    tGain.connect(ctx.destination);
    tOsc.onended = () => {
      tOsc.disconnect();
      tOsc2.disconnect();
      tFilter.disconnect();
      tGain.disconnect();
    };
    tOsc.start(now);
    tOsc2.start(now);
    tOsc.stop(now + 0.36);
    tOsc2.stop(now + 0.36);
  }

  // Fanfarria campanosa y trompetosa al salir ("¡YA!")
  playBellTrumpetGo(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, idx) => {
      const start = idx * 0.055;
      const dur = idx === fanfare.length - 1 ? 0.55 : 0.14;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.985, now + start);
      osc.frequency.exponentialRampToValueAtTime(f, now + start + 0.025);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now + start);
      filter.frequency.exponentialRampToValueAtTime(1100, now + start + dur);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.linearRampToValueAtTime(0.095 * volume, now + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });
    // Celebratory high church-bell chime
    this.playTone(1567.98, 0.55, 'sine', 0.085 * volume, 0.08);
    this.playTone(2093.0, 0.45, 'sine', 0.06 * volume, 0.12);
  }

  // Sonido chusco de silbato/resorte al lanzar el Tomate Morado Gigante
  playGiantTomatoLaunch(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.34);
    osc.frequency.exponentialRampToValueAtTime(1260, now + 0.52);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14 * volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.58);
  }

  // Sonido chusco de resorte ("¡BOING!") para barridas, robos y premios
  playSillyBoing(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    lfo.frequency.setValueAtTime(26, now);
    lfoGain.gain.setValueAtTime(58, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15 * volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      lfo.disconnect();
      lfoGain.disconnect();
      gain.disconnect();
    };
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.36);
    osc.stop(now + 0.36);
  }

  // Sonido chusco de resbalón caricaturesco ("¡fiuuu-wobble!")
  playSillySlip(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.45);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13 * volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.47);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.49);
  }

  // Sonido chusco de comer galleta de premio ("¡Ñam-ñam-clin!")
  playSillyCookieMunch(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const bites = [0, 0.11, 0.22];
    bites.forEach((delay, idx) => {
      const f = idx % 2 === 0 ? 320 : 255;
      this.playTone(f, 0.065, 'square', 0.08 * volume, delay);
      this.playTone(f * 1.9, 0.045, 'triangle', 0.06 * volume, delay + 0.025);
    });
    this.playTone(880, 0.12, 'sine', 0.075 * volume, 0.34);
    this.playTone(1174.66, 0.18, 'sine', 0.08 * volume, 0.42);
  }

  // Grito chusco y grave para la habilidad "¡PISOOOOOOOTON!" del Scream
  playPisotonShout(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.18);
    osc.frequency.linearRampToValueAtTime(220, now + 0.62);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.92);
    osc2.frequency.setValueAtTime(320, now);
    osc2.frequency.linearRampToValueAtTime(480, now + 0.18);
    osc2.frequency.exponentialRampToValueAtTime(140, now + 0.92);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * volume, now + 0.05);
    gain.gain.linearRampToValueAtTime(0.12 * volume, now + 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      osc2.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.98);
    osc2.stop(now + 0.98);
    // Optional Spanish Web Speech shout if supported
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('¡PISOOOOOOOTÓN!');
        utter.lang = 'es-MX';
        utter.rate = 0.88;
        utter.pitch = 0.45;
        utter.volume = Math.min(1, volume * 0.95);
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis errors on restricted webviews
      }
    }
  }

  // Sonido mágico de transformación "MÍMICA" del Scream
  playMimicPoof(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(640, 0.09, 'triangle', 0.1 * volume, 0);
    this.playTone(420, 0.11, 'sine', 0.11 * volume, 0.06);
    this.playTone(960, 0.12, 'triangle', 0.09 * volume, 0.13);
  }

  // Sonido de colocar la máscara de Scream
  playMaskSlap(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(210, 0.08, 'square', 0.13 * volume, 0);
    this.playTone(135, 0.18, 'sawtooth', 0.11 * volume, 0.05);
    this.playTone(540, 0.12, 'triangle', 0.09 * volume, 0.02);
  }

  // Burbuja / chapuzón de lava en Equilibrion
  playLavaSplashPop(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(190, 0.14, 'sawtooth', 0.11 * volume, 0);
    this.playTone(110, 0.22, 'triangle', 0.13 * volume, 0.08);
    this.playTone(520, 0.06, 'sine', 0.07 * volume, 0.04);
  }

  /** Cute metallic beep-boop sound played ONLY for AI robot bots (never real players). */
  playRobotBeep(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const base = 760 + Math.random() * 280;
    const step2 = Math.random() > 0.5 ? base * 1.32 : base * 0.76;
    this.playTone(base, 0.065, 'square', 0.055 * volume, 0);
    this.playTone(step2, 0.08, 'square', 0.05 * volume, 0.075);
    if (Math.random() > 0.45) {
      this.playTone(base * 1.5, 0.055, 'triangle', 0.045 * volume, 0.16);
    }
  }

  /** Bright arrival fanfare when a new real player joins the room. */
  playNewPlayerJoinFanfare(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playTone(523.25, 0.11, 'triangle', 0.11 * volume, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.11 * volume, 0.09);
    this.playTone(783.99, 0.12, 'triangle', 0.12 * volume, 0.18);
    this.playTone(1046.5, 0.26, 'sine', 0.13 * volume, 0.28);
  }

  /** Squeaky doll-like 3-2-1-AHORA countdown voice + high toy chime for Rompeventanas. */
  playDollCountdown(step: 3 | 2 | 1 | 0, enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (ctx) {
      const now = ctx.currentTime;
      const isGo = step === 0;
      const freqs = isGo ? [1180, 1560, 1980] : [920 + (4 - step) * 140, 1320 + (4 - step) * 160];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isGo ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f * 0.92, now + idx * 0.045);
        osc.frequency.exponentialRampToValueAtTime(f * 1.18, now + idx * 0.045 + (isGo ? 0.22 : 0.14));
        gain.gain.setValueAtTime(0.001, now + idx * 0.045);
        gain.gain.linearRampToValueAtTime((isGo ? 0.16 : 0.12) * volume, now + idx * 0.045 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + (isGo ? 0.34 : 0.18));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + (isGo ? 0.36 : 0.2));
      });
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const word =
          step === 3 ? 'Tres' : step === 2 ? 'Dos' : step === 1 ? 'Uno' : '¡Ahoraaaa!';
        const utter = new SpeechSynthesisUtterance(word);
        utter.lang = 'es-MX';
        utter.pitch = 2.0; // Super squeaky doll voice
        utter.rate = step === 0 ? 1.12 : 1.28;
        utter.volume = Math.min(1, volume * 0.95);
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis failures in restricted WebViews
      }
    }
  }

  /** Classic two-tone wee-woo Police patrol siren for Rompeventanas. */
  playPoliceSiren(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    // Wee-woo-wee-woo sweep
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.linearRampToValueAtTime(1020, now + 0.28);
    osc.frequency.linearRampToValueAtTime(620, now + 0.56);
    osc.frequency.linearRampToValueAtTime(1040, now + 0.84);
    osc.frequency.linearRampToValueAtTime(600, now + 1.12);
    osc2.frequency.setValueAtTime(646, now);
    osc2.frequency.linearRampToValueAtTime(1028, now + 0.28);
    osc2.frequency.linearRampToValueAtTime(626, now + 0.56);
    osc2.frequency.linearRampToValueAtTime(1048, now + 0.84);
    osc2.frequency.linearRampToValueAtTime(606, now + 1.12);
    filter.type = 'bandpass';
    filter.frequency.value = 1150;
    filter.Q.value = 1.6;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14 * volume, now + 0.04);
    gain.gain.setValueAtTime(0.13 * volume, now + 0.96);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.16);
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      osc2.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.18);
    osc2.stop(now + 1.18);
  }

  /** Playful or frantic rooftop dog bark ("¡GUAU GUAU!"). */
  playDogBark(intense = false, enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const yips = intense ? [0, 0.14, 0.28, 0.42] : [0, 0.18];
    yips.forEach((offset, idx) => {
      const start = now + offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const baseF = (intense ? 420 : 350) + (idx % 2) * 55;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseF * 0.72, start);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.48, start + 0.032);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.58, start + 0.11);
      filter.type = 'bandpass';
      filter.frequency.value = 950;
      filter.Q.value = 2.0;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime((intense ? 0.16 : 0.11) * volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
      osc.start(start);
      osc.stop(start + 0.13);
    });
  }

  /** Varied multi-layer exploding glass burst effects for Rompeventanas. */
  playGlassBurst(variant = 0, enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playGlassBreak(enabled, Math.min(1, volume * 1.1));
    const v = 0.08 * volume;
    const pitchShift = 1 + (variant % 4) * 0.14;
    this.playTone(2150 * pitchShift, 0.06, 'sine', v, 0.015);
    this.playTone(2780 * pitchShift, 0.08, 'triangle', v * 0.9, 0.045);
    this.playTone(1640 * pitchShift, 0.11, 'sine', v * 0.8, 0.09);
    if (variant % 2 === 1) {
      // Extra heavy pane thud + cascade tinkle
      this.playTone(165, 0.09, 'triangle', 0.11 * volume, 0);
      this.playTone(3120, 0.07, 'sine', v * 0.7, 0.13);
    }
  }

  /** Squishy bubbling splat when throwing or getting hit by a stinky tomato. */
  playStinkySplat(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playAppleSplat(enabled, volume);
    this.playTone(260, 0.09, 'sawtooth', 0.075 * volume, 0.04);
    this.playTone(175, 0.14, 'triangle', 0.09 * volume, 0.09);
  }

  /** Warning descending whistle + rock rumble before a giant boulder slams the Crimson Night track. */
  playCrimsonBoulderWarn(enabled = true, volume = 0.7) {
    if (!enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.72);
    osc2.frequency.setValueAtTime(140, now);
    osc2.frequency.exponentialRampToValueAtTime(52, now + 0.78);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14 * volume, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      osc2.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.82);
    osc2.stop(now + 0.82);
  }

  /** Dramatic crash shatter + high-revving sport motorcycle ignition when kart transforms into moto. */
  playVehicleSwap(enabled = true, volume = 0.7) {
    if (!enabled) return;
    this.playGlassBreak(enabled, Math.min(1, volume * 0.9));
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.36);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.48);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.76);
    gain.gain.setValueAtTime(0.001, now + 0.05);
    gain.gain.linearRampToValueAtTime(0.16 * volume, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now + 0.05);
    osc.stop(now + 0.84);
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
