// Synthesized Web Audio sound effects for ShakePet (zero external audio files needed)

class PetAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  _ready() {
    if (this.muted) return false;
    this.unlock();
    return Boolean(this.ctx);
  }

  _tone({
    type = 'sine',
    freq = 440,
    endFreq = null,
    duration = 0.16,
    gain = 0.16,
    delay = 0
  }) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + Math.min(0.02, duration * 0.2));
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playWhoosh() {
    this._tone({ type: 'triangle', freq: 520, endFreq: 140, duration: 0.26, gain: 0.12 });
    this._tone({ type: 'sine', freq: 760, endFreq: 210, duration: 0.22, gain: 0.08, delay: 0.04 });
  }

  playBounce(strength = 1) {
    const g = Math.min(0.22, 0.1 + strength * 0.08);
    this._tone({ type: 'sine', freq: 170, endFreq: 75, duration: 0.14, gain: g });
    this._tone({ type: 'triangle', freq: 240, endFreq: 380, duration: 0.1, gain: g * 0.5, delay: 0.02 });
  }

  playChomp() {
    for (let i = 0; i < 3; i++) {
      this._tone({
        type: 'square',
        freq: 220 + i * 35,
        endFreq: 110,
        duration: 0.075,
        gain: 0.07,
        delay: i * 0.12
      });
    }
    this._tone({ type: 'sine', freq: 523, endFreq: 784, duration: 0.16, gain: 0.1, delay: 0.36 });
  }

  playPlay() {
    this._tone({ type: 'sine', freq: 392, endFreq: 659, duration: 0.14, gain: 0.14 });
    this._tone({ type: 'triangle', freq: 523, endFreq: 880, duration: 0.18, gain: 0.1, delay: 0.08 });
  }

  playPet() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone({ type: 'sine', freq: n, duration: 0.14, gain: 0.09, delay: i * 0.055 });
    });
  }

  playBonk() {
    // Classic playful cartoon bonk + dizzy wobble
    this._tone({ type: 'triangle', freq: 320, endFreq: 82, duration: 0.16, gain: 0.24 });
    this._tone({ type: 'sawtooth', freq: 185, endFreq: 62, duration: 0.12, gain: 0.1 });
    this._tone({ type: 'sine', freq: 620, endFreq: 490, duration: 0.16, gain: 0.07, delay: 0.14 });
    this._tone({ type: 'sine', freq: 720, endFreq: 540, duration: 0.16, gain: 0.06, delay: 0.28 });
  }

  playShutter() {
    this._tone({ type: 'square', freq: 980, endFreq: 240, duration: 0.05, gain: 0.09 });
    this._tone({ type: 'triangle', freq: 520, endFreq: 180, duration: 0.08, gain: 0.08, delay: 0.04 });
  }

  playVoice(petId) {
    switch (petId) {
      case 'cat': // Cute meow
        this._tone({ type: 'triangle', freq: 660, endFreq: 860, duration: 0.12, gain: 0.11 });
        this._tone({ type: 'triangle', freq: 860, endFreq: 520, duration: 0.18, gain: 0.11, delay: 0.1 });
        break;
      case 'dog': // Playful arf-arf
        this._tone({ type: 'sawtooth', freq: 290, endFreq: 430, duration: 0.09, gain: 0.08 });
        this._tone({ type: 'sawtooth', freq: 330, endFreq: 210, duration: 0.1, gain: 0.08, delay: 0.11 });
        break;
      case 'panda': // Soft happy chirp
        this._tone({ type: 'sine', freq: 310, endFreq: 470, duration: 0.16, gain: 0.13 });
        this._tone({ type: 'sine', freq: 440, endFreq: 380, duration: 0.14, gain: 0.1, delay: 0.14 });
        break;
      case 'bunny': // Tiny squeak
        this._tone({ type: 'sine', freq: 880, endFreq: 1240, duration: 0.08, gain: 0.09 });
        this._tone({ type: 'sine', freq: 1120, endFreq: 960, duration: 0.09, gain: 0.08, delay: 0.09 });
        break;
      case 'penguin': // Happy honk-peep
        this._tone({ type: 'square', freq: 420, endFreq: 540, duration: 0.09, gain: 0.06 });
        this._tone({ type: 'square', freq: 520, endFreq: 380, duration: 0.11, gain: 0.06, delay: 0.1 });
        break;
      case 'frog': // Cartoon ribbit
        this._tone({ type: 'triangle', freq: 190, endFreq: 360, duration: 0.09, gain: 0.14 });
        this._tone({ type: 'triangle', freq: 210, endFreq: 420, duration: 0.11, gain: 0.12, delay: 0.1 });
        break;
      case 'pegasus': // Magical sparkle whinny
        this._tone({ type: 'sine', freq: 659, endFreq: 1318, duration: 0.22, gain: 0.09 });
        this._tone({ type: 'triangle', freq: 784, duration: 0.14, gain: 0.08, delay: 0.08 });
        this._tone({ type: 'sine', freq: 1046, duration: 0.18, gain: 0.09, delay: 0.15 });
        this._tone({ type: 'sine', freq: 1568, duration: 0.24, gain: 0.06, delay: 0.22 });
        break;
      default:
        this._tone({ type: 'sine', freq: 520, endFreq: 680, duration: 0.12, gain: 0.1 });
    }
  }
}

export const petAudio = new PetAudio();
