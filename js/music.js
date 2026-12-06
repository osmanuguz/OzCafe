// Procedural Web Audio Jukebox — 6 cozy Turkish Kıraathane & Cafe tracks (0 lag, 0 external MP3 errors)

export const SONGS = [
  {
    id: 'hicaz',
    title: 'Hicaz Fasıl (Kıraathane)',
    icon: '🎻',
    bpm: 108,
    wave: 'triangle',
    bassWave: 'sine',
    // Hicaz scale melody (Hz)
    notes: [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 311.13, 293.66, 369.99, 440.0, 466.16, 440.0, 392.0, 369.99, 293.66],
    bass: [146.83, 146.83, 196.0, 196.0, 220.0, 196.0, 146.83, 146.83],
  },
  {
    id: 'baglama',
    title: 'Anadolu Bağlama Havası',
    icon: '🎸',
    bpm: 118,
    wave: 'sawtooth',
    bassWave: 'triangle',
    notes: [220.0, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94, 220.0, 293.66, 329.63, 349.23, 329.63, 293.66, 261.63, 220.0, 220.0],
    bass: [110.0, 110.0, 146.83, 146.83, 164.81, 146.83, 110.0, 110.0],
  },
  {
    id: 'lofi_jazz',
    title: 'Lo-Fi Kahve Cazı',
    icon: '☕',
    bpm: 84,
    wave: 'sine',
    bassWave: 'sine',
    notes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66, 349.23, 440.0, 523.25, 493.88, 392.0, 329.63, 293.66, 261.63],
    bass: [130.81, 130.81, 174.61, 174.61, 146.83, 146.83, 196.0, 130.81],
  },
  {
    id: 'bossa',
    title: 'Akşam Bossa Nova',
    icon: '🎷',
    bpm: 102,
    wave: 'triangle',
    bassWave: 'sine',
    notes: [329.63, 392.0, 440.0, 493.88, 440.0, 392.0, 349.23, 329.63, 293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63],
    bass: [130.81, 164.81, 174.61, 196.0, 146.83, 196.0, 130.81, 130.81],
  },
  {
    id: 'nostalji90',
    title: 'Nostaljik 90\'lar Pop',
    icon: '🎹',
    bpm: 124,
    wave: 'triangle',
    bassWave: 'triangle',
    notes: [392.0, 440.0, 493.88, 523.25, 493.88, 440.0, 392.0, 329.63, 349.23, 392.0, 440.0, 493.88, 440.0, 392.0, 329.63, 293.66],
    bass: [196.0, 196.0, 164.81, 164.81, 174.61, 174.61, 146.83, 196.0],
  },
  {
    id: 'oyun_havasi',
    title: 'Neşeli Kıraathane Ritmi',
    icon: '💃',
    bpm: 136,
    wave: 'square',
    bassWave: 'triangle',
    notes: [329.63, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63, 293.66, 329.63, 440.0, 493.88, 554.37, 493.88, 440.0, 369.99, 329.63],
    bass: [164.81, 146.83, 164.81, 196.0, 164.81, 146.83, 164.81, 164.81],
  },
];

class MusicJukebox {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.playing = false;
    this.currentSong = SONGS[0];
    this.step = 0;
    this._timer = null;
    this.volume = 0.055;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playSong(songId) {
    const found = SONGS.find((s) => s.id === songId) || SONGS[0];
    this.currentSong = found;
    this.step = 0;
    this.playing = true;
    this._restartLoop();
  }

  toggleMute(muted) {
    this.enabled = !muted;
    if (!this.enabled) {
      this.stop();
    } else if (this.playing) {
      this._restartLoop();
    }
  }

  stop() {
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
  }

  _restartLoop() {
    this.stop();
    if (!this.enabled || !this.playing) return;
    const stepMs = Math.round((60 / this.currentSong.bpm) * 500);
    this._tick();
    this._timer = setInterval(() => this._tick(), stepMs);
  }

  _tick() {
    if (!this.enabled || !this.playing) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const song = this.currentSong;
    const now = ctx.currentTime;
    const freq = song.notes[this.step % song.notes.length];
    const bassFreq = song.bass[Math.floor(this.step / 2) % song.bass.length];

    // Melody note
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = song.wave;
    osc.frequency.setValueAtTime(freq, now);
    const vol = song.wave === 'sawtooth' || song.wave === 'square' ? this.volume * 0.45 : this.volume;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);

    // Warm bass every 2 steps
    if (this.step % 2 === 0) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = song.bassWave;
      bOsc.frequency.setValueAtTime(bassFreq, now);
      bGain.gain.setValueAtTime(this.volume * 0.55, now);
      bGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
      bOsc.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.5);
    }

    this.step = (this.step + 1) % song.notes.length;
  }
}

export const jukebox = new MusicJukebox();
