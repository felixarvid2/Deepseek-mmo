// AETHERFALL Online - tiny WebAudio synth (no external assets)
export class AudioFx {
  constructor() {
    this.ctx = null; this.master = null; this.enabled = true; this.ambientStarted = false; this.unlocked = false;
    this.ambientNodes = [];
  }
  ensure() {
    if (!this.unlocked) return null;
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return this.ctx; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? 0.24 : 0;
      this.master.connect(this.ctx.destination);
      return this.ctx;
    } catch { return null; }
  }
  unlock() {
    this.unlocked = true; this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  setEnabled(v) {
    this.enabled = !!v;
    if (this.master) this.master.gain.value = this.enabled ? 0.24 : 0;
  }
  tone(freq, dur, type = 'sine', vol = 0.25, slideTo = null, delay = 0) {
    if (!this.enabled) return;
    const c = this.ensure(); if (!c) return;
    try {
      const t = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(Math.max(20, freq), t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.04);
    } catch {}
  }
  noise(dur, vol = 0.18, freq = 1400, delay = 0, q = 0.8) {
    if (!this.enabled) return;
    const c = this.ensure(); if (!c) return;
    try {
      const t = c.currentTime + delay;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.7);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    } catch {}
  }
  startAmbient() {
    if (this.ambientStarted) return;
    const c = this.ensure(); if (!c) return;
    this.ambientStarted = true;
    try {
      const notes = [110, 164.81, 220, 329.63, 440];
      const gains = [0.035, 0.022, 0.018, 0.012, 0.008];
      const filter = c.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 720; filter.Q.value = 0.4;
      filter.connect(this.master);
      notes.forEach((f, i) => {
        const o = c.createOscillator(); o.type = i < 2 ? 'sine' : 'triangle'; o.frequency.value = f;
        const g = c.createGain(); g.gain.value = gains[i];
        const lfo = c.createOscillator(); lfo.frequency.value = 0.05 + i * 0.023;
        const lg = c.createGain(); lg.gain.value = gains[i] * 0.55;
        lfo.connect(lg); lg.connect(g.gain);
        o.connect(g); g.connect(filter);
        o.start(); lfo.start();
        this.ambientNodes.push(o, lfo);
      });
    } catch {}
  }
  stopAmbient() {
    for (const n of this.ambientNodes) { try { n.stop(); } catch {} }
    this.ambientNodes = []; this.ambientStarted = false;
  }
  uiClick() { this.tone(620, 0.06, 'triangle', 0.1, 880); }
  uiError() { this.tone(180, 0.14, 'sawtooth', 0.1, 120); }
  cast(style) {
    switch (style) {
      case 'slash': case 'twin': case 'cuts': this.noise(0.13, 0.2, 2400, 0, 1.2); this.tone(740, 0.08, 'triangle', 0.08, 480); break;
      case 'cleave': this.tone(180, 0.24, 'sawtooth', 0.1, 90); this.noise(0.2, 0.16, 900); break;
      case 'bolt': case 'barrage': this.tone(920, 0.16, 'triangle', 0.14, 420); this.tone(1380, 0.1, 'sine', 0.06, 700, 0.02); break;
      case 'arrow': case 'volley': this.tone(1200, 0.08, 'sine', 0.08, 380); this.noise(0.08, 0.09, 3200); break;
      case 'dash': this.noise(0.2, 0.18, 1600, 0, 0.6); this.tone(320, 0.16, 'sine', 0.1, 1200); break;
      case 'nova': this.tone(140, 0.34, 'sine', 0.22, 52); this.noise(0.28, 0.16, 700); break;
      case 'rain': case 'supernova': this.tone(1100, 0.3, 'sine', 0.08, 300); this.noise(0.42, 0.16, 1600, 0.05, 0.5); this.tone(90, 0.38, 'sine', 0.16, 45, 0.08); break;
      case 'singularity': this.tone(70, 0.55, 'sawtooth', 0.14, 220); this.tone(440, 0.4, 'sine', 0.08, 60, 0.06); break;
      case 'judgement': this.tone(1320, 0.42, 'sine', 0.11, 660); this.tone(220, 0.5, 'triangle', 0.16, 90, 0.06); this.noise(0.3, 0.12, 2200, 0.04); break;
      case 'heal': case 'protocol': [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.24, 'sine', 0.09, null, i * 0.055)); break;
      case 'ward': this.tone(330, 0.3, 'triangle', 0.12, 495); this.tone(660, 0.22, 'sine', 0.06, 990, 0.04); break;
      case 'flask': this.tone(420, 0.1, 'sine', 0.12, 760); this.tone(640, 0.16, 'sine', 0.08, 960, 0.08); break;
      case 'mark': this.tone(240, 0.24, 'sawtooth', 0.1, 130); this.tone(880, 0.16, 'triangle', 0.06, 1760, 0.03); break;
      case 'summon': this.tone(150, 0.32, 'sawtooth', 0.14, 70); this.noise(0.26, 0.12, 520, 0, 0.6); this.tone(392, 0.22, 'triangle', 0.06, 196, 0.06); break;
      case 'bossSlam': this.tone(64, 0.6, 'sawtooth', 0.24, 30); this.noise(0.5, 0.24, 320, 0, 0.5); break;
      case 'mhit': case 'bossBite': this.noise(0.1, 0.13, 1200, 0, 0.8); this.tone(160, 0.09, 'triangle', 0.08, 90); break;
      default: this.tone(600, 0.1, 'triangle', 0.08);
    }
  }
  hit(crit) { this.noise(0.08, crit ? 0.2 : 0.12, crit ? 2800 : 1800, 0, 1); if (crit) this.tone(1180, 0.12, 'triangle', 0.1, 1560); }
  hurt(amount = 1) { this.tone(150, 0.16, 'sawtooth', Math.min(0.2, 0.08 + amount * 0.0015), 70); this.noise(0.12, 0.12, 500); }
  death(boss) {
    if (boss) { this.tone(110, 0.9, 'sawtooth', 0.2, 40); this.tone(330, 0.6, 'triangle', 0.1, 80, 0.12); this.noise(0.7, 0.2, 400); }
    else this.tone(320, 0.22, 'triangle', 0.1, 90);
  }
  playerFall() { this.tone(220, 0.8, 'sawtooth', 0.14, 60); }
  levelUp() { [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.12, null, i * 0.075)); }
  evolve() {
    [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.7, 'triangle', 0.11, null, i * 0.07));
    this.tone(130.81, 1.2, 'sine', 0.16, null, 0.05); this.noise(0.9, 0.12, 2600, 0.1, 0.4);
  }
  quest() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.09, null, i * 0.08)); this.tone(130.81, 0.5, 'sine', 0.1); }
  choice() { this.tone(392, 0.22, 'triangle', 0.1, 523.25); this.tone(659.25, 0.3, 'sine', 0.07, 880, 0.08); }
  toast(kind) {
    if (kind === 'reward') this.tone(988, 0.1, 'sine', 0.06, 1318);
    else if (kind === 'warn' || kind === 'danger') this.tone(240, 0.14, 'triangle', 0.08, 180);
    else if (kind === 'quest') { this.tone(783.99, 0.12, 'sine', 0.07, 987.77); this.tone(987.77, 0.16, 'sine', 0.05, null, 0.07); }
  }
}
