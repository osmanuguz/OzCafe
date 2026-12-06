class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, dur = 0.12, type = 'sine', vol = 0.08, delay = 0) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  pop() {
    this.tone(520, 0.07, 'triangle', 0.07);
  }

  cookStart() {
    this.tone(330, 0.08, 'sine', 0.06);
    this.tone(440, 0.1, 'sine', 0.06, 0.07);
  }

  readyDing() {
    this.tone(880, 0.16, 'sine', 0.08);
    this.tone(1174, 0.22, 'sine', 0.08, 0.1);
  }

  coin() {
    this.tone(987, 0.09, 'triangle', 0.07);
    this.tone(1318, 0.16, 'triangle', 0.08, 0.07);
  }

  clean() {
    this.tone(620, 0.08, 'sine', 0.05);
    this.tone(780, 0.1, 'sine', 0.05, 0.06);
  }

  levelUp() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.09, i * 0.09));
  }

  party() {
    [587, 740, 880, 1174, 1480].forEach((f, i) => this.tone(f, 0.16, 'sine', 0.08, i * 0.07));
  }
}

export const sfx = new SoundEngine();
