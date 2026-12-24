// AETHERFALL Online - adaptive soundtrack built with Tone.js (vendored at /vendor/Tone.js).
// Every zone has its own theme: tempo, key, harmony, melody and drum pattern.
// Three layers react to play: 0 = exploring, 1 = fighting, 2 = scripted event or boss.
// If Tone.js is missing or blocked, every method is a safe no-op.

import { THEMES, degToMidi, midiName } from './themes.js';

const BAR_STEPS = 16;

export class Soundtrack {
  constructor() {
    this.running = false; this.starting = null; this.failed = false; this.muted = false;
    this.zone = null; this.intensity = 0; this.step = 0;
    this.theme = THEMES.hub; this.pendingTheme = null;
    this.synths = null; this.transport = null; this.bus = null;
  }

  get available() { return typeof window !== 'undefined' && !!window.Tone; }

  // Starts the audio context and the transport. Needs a user gesture in most browsers.
  start() {
    if (this.running) return Promise.resolve(true);
    if (this.starting) return this.starting;
    if (this.failed) return Promise.resolve(false);
    const T = this.available ? window.Tone : null;
    if (!T) { this.failed = true; return Promise.resolve(false); }
    this.starting = (async () => {
      try {
        await T.start();
        this.build(T);
        this.running = true;
        this.transport = T.getTransport();
        this.transport.bpm.value = this.theme.bpm;
        this.transport.scheduleRepeat((time) => this.tick(time), '16n');
        this.transport.start('+0.08');
        this.setMuted(this.muted);
        return true;
      } catch {
        this.failed = true;
        return false;
      } finally {
        this.starting = null;
      }
    })();
    return this.starting;
  }

  build(T) {
    T.getDestination().volume.value = -5;
    const bus = new T.Gain(this.muted ? 0 : 0.9).toDestination();
    const padFilter = new T.Filter(1400, 'lowpass').connect(bus);
    const leadFilter = new T.Filter(2400, 'lowpass').connect(bus);
    const echo = new T.FeedbackDelay({ delayTime: 0.36, feedback: 0.3, wet: 0.22 }).connect(bus);

    const pad = new T.PolySynth(T.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.8, decay: 0.4, sustain: 0.85, release: 2.4 },
    }).connect(padFilter);
    pad.volume.value = -24;

    const pluck = new T.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.004, decay: 0.26, sustain: 0.03, release: 0.35 },
    }).connect(echo);
    pluck.volume.value = -16;

    const bell = new T.FMSynth({
      harmonicity: 3, modulationIndex: 8,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.004, decay: 1.1, sustain: 0.02, release: 1.3 },
      modulation: { type: 'sine' },
      modulationEnvelope: { attack: 0.01, decay: 0.35, sustain: 0.1, release: 0.6 },
    }).connect(echo);
    bell.volume.value = -19;

    const bass = new T.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.3, sustain: 0.5, release: 0.4 },
    }).connect(bus);
    bass.volume.value = -15;

    const lead = new T.Synth({
      oscillator: { type: 'sawtooth' },
      envelope: { attack: 0.06, decay: 0.4, sustain: 0.5, release: 1.1 },
    }).connect(leadFilter);
    lead.volume.value = -23;

    const kick = new T.MembraneSynth({
      octaves: 4, pitchDecay: 0.05,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.3 },
    }).connect(bus);
    kick.volume.value = -11;

    const snare = new T.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.13, sustain: 0 },
    }).connect(bus);
    snare.volume.value = -21;

    const hat = new T.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.035, sustain: 0 },
    }).connect(bus);
    hat.volume.value = -27;

    this.synths = { pad, pluck, bell, bass, lead, kick, snare, hat };
    this.bus = bus;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.bus) {
      try { this.bus.gain.rampTo(this.muted ? 0 : 0.9, 0.15); } catch {}
    }
  }

  // Switches to the zone theme at the next bar line, so the change never clicks.
  setZone(id) {
    if (!id || id === this.zone) return;
    this.zone = id;
    const th = THEMES[id] || THEMES.hub;
    if (!this.running) { this.theme = th; return; }
    this.pendingTheme = th;
  }

  setIntensity(n) {
    n = Math.max(0, Math.min(2, n | 0));
    if (n !== this.intensity) this.intensity = n;
  }

  // Called by Tone.Transport every sixteenth note.
  tick(time) {
    if (!this.running || !this.synths) return;
    const step = this.step++;
    const s16 = step % BAR_STEPS;
    if (s16 === 0 && this.pendingTheme) {
      this.theme = this.pendingTheme; this.pendingTheme = null;
      try { this.transport.bpm.rampTo(this.theme.bpm, 1.2); } catch {}
    }
    const th = this.theme;
    const S = this.synths;
    const bar = Math.floor(step / BAR_STEPS);
    const chord = th.chords[bar % th.chords.length];
    const beat = 60 / th.bpm;
    const lvl = this.intensity;
    const note = (deg, oct) => midiName(degToMidi(th.root, th.scale, deg, oct));

    try {
      // Pad: one held chord per bar.
      if (s16 === 0) {
        S.pad.triggerAttackRelease(chord.map((d) => note(d, 1)), beat * 4 * 0.96, time, 0.5);
        if (lvl >= 2) S.lead.triggerAttackRelease(note(chord[2] + 2, 2), beat * 2, time, 0.32);
      }

      // Bass: follows the chord root, plays on the theme's pattern.
      const b = th.bass[s16];
      if (b != null) S.bass.triggerAttackRelease(note(chord[0] + b, -1), beat * 0.55, time, lvl >= 1 ? 0.72 : 0.55);

      // Melody: chord-relative arpeggio on the theme's instrument.
      const a = th.arp[s16];
      if (a != null) {
        (th.arpKind === 'bell' ? S.bell : S.pluck).triggerAttackRelease(note(chord[0] + a, 1), beat * 0.9, time, lvl >= 1 ? 0.5 : 0.38);
      }

      // Drums and the extra lead line only wake up in a fight or a scripted event.
      if (th.drums && lvl >= 1) {
        if (th.kick[s16] === 'x') S.kick.triggerAttackRelease('C1', 0.16, time, lvl >= 2 ? 1 : 0.85);
        if (th.hat[s16] === 'x') S.hat.triggerAttackRelease(0.03, time, lvl >= 2 ? 0.42 : 0.26);
        if (lvl >= 2 && th.snare[s16] === 'x') S.snare.triggerAttackRelease(0.11, time, 0.6);
        if (lvl >= 2 && s16 === 8) S.lead.triggerAttackRelease(note(chord[0] + 7, 2), beat * 1.5, time, 0.26);
      }
    } catch {}
  }
}
