/**
 * 合成音效（Web Audio，无音频文件）
 */
class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    try {
      this.enabled = localStorage.getItem('hcb.sound') !== 'off';
    } catch { /* ignore */ }
  }

  setEnabled(on) {
    this.enabled = on;
    try { localStorage.setItem('hcb.sound', on ? 'on' : 'off'); } catch { /* ignore */ }
  }

  ac() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
    const ctx = this.ac();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, { gain = 0.15, freq = 1200, delay = 0 } = {}) {
    const ctx = this.ac();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(t);
  }

  play() { this.noise(0.12, { gain: 0.12, freq: 2400 }); this.tone(520, 0.18, { type: 'triangle', gain: 0.08, slide: 180 }); }
  summon() { this.tone(220, 0.22, { type: 'triangle', gain: 0.14, slide: -80 }); this.noise(0.18, { gain: 0.1, freq: 500 }); }
  spell() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.25, { type: 'sine', gain: 0.07, delay: i * 0.05 })); }
  hit() { this.noise(0.16, { gain: 0.22, freq: 900 }); this.tone(140, 0.16, { type: 'square', gain: 0.05, slide: -60 }); }
  heal() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.3, { gain: 0.06, delay: i * 0.06 })); }
  shield() { this.tone(1400, 0.2, { type: 'triangle', gain: 0.08, slide: -600 }); }
  death() { this.tone(300, 0.4, { type: 'sawtooth', gain: 0.05, slide: -220 }); this.noise(0.3, { gain: 0.08, freq: 300 }); }
  turn() { this.tone(392, 0.18, { gain: 0.09 }); this.tone(587, 0.3, { gain: 0.09, delay: 0.12 }); }
  click() { this.tone(900, 0.05, { type: 'triangle', gain: 0.05 }); }
  error() { this.tone(180, 0.15, { type: 'square', gain: 0.05 }); }
  win() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.5, { type: 'triangle', gain: 0.09, delay: i * 0.12 })); }
  lose() { [392, 330, 262].forEach((f, i) => this.tone(f, 0.55, { type: 'triangle', gain: 0.08, delay: i * 0.18 })); }
}

export const sfx = new Sfx();
