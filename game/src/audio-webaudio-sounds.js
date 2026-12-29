// Procedural WebAudio: stone rumble, granite clack, broom swish,
// score chime and a soft arena hum. No audio files, works offline.
'use strict';
BS.Audio = {
  ctx: null, muted: false, slideGain: null, sweepGain: null,
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const noise = this.noiseBuffer();
      const mk = (freq, q) => {
        const src = this.ctx.createBufferSource();
        src.buffer = noise; src.loop = true;
        const f = this.ctx.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
        const g = this.ctx.createGain(); g.gain.value = 0;
        src.connect(f).connect(g).connect(this.ctx.destination);
        src.start(); return g;
      };
      this.slideGain = mk(320, 0.7);     // stone on pebble
      this.sweepGain = mk(2400, 0.5);    // broom on ice
    } catch (e) { this.ctx = null; }
  },
  noiseBuffer() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {           // pinkish noise
      const w = Math.random() * 2 - 1;
      last = (last + 0.04 * w) / 1.04;
      d[i] = last * 3.2;
    }
    return buf;
  },
  setSlide(speed, sweeping) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.slideGain.gain.setTargetAtTime(Math.min(0.20, speed / 1600), t, 0.08);
    this.sweepGain.gain.setTargetAtTime(sweeping ? 0.13 : 0, t, 0.05);
  },
  clack(power) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(1150 + Math.random() * 500, t);
    o.frequency.exponentialRampToValueAtTime(420, t + 0.09);
    g.gain.setValueAtTime(Math.min(0.5, power / 700), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.18);
  },
  tone(freq, dur, vol, when) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + (when || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + dur);
  },
  scoreChime(points) {
    [523, 659, 784, 1046].slice(0, 2 + points)
      .forEach((f, i) => this.tone(f, 0.5, 0.16, i * 0.11));
  },
  release() { this.tone(196, 0.25, 0.10, 0); },
};
