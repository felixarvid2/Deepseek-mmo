// AETHERFALL Online - Effekseer particle layer.
// Draws Effekseer effects (runtime: https://github.com/effekseer/EffekseerForWebGL, MIT)
// on a transparent WebGL canvas that sits above the 2D world canvas and below the HUD.
// Every effect is cosmetic. If WebGL or the runtime is not available, the layer stays off.
const WASM = '/vendor/effekseer/effekseer.wasm';

// scale values are tuned for renderer.zoom 1.2 (the smallest zoom).
// tilt rotates a ground-plane effect so it reads as an isometric ellipse, like the world tiles.
const DEFS = {
  ring:      { file: '/fx/ring.efkefc',      scale: 23, tilt: -64, ttl: 1700, fade: 800 },
  burst:     { file: '/fx/burst.efkefc',     scale: 14, tilt: 0,   ttl: 1400, fade: 600 },
  fireworks: { file: '/fx/fireworks.efkefc', scale: 18, tilt: 0,   ttl: 1400, fade: 600 },
  tornado:   { file: '/fx/tornado.efkefc',   scale: 34, tilt: 0,   ttl: 1900, fade: 800 },
  ward:      { file: '/fx/ward.efkefc',      scale: 11, tilt: 0,   ttl: 900,  fade: 300 },
};

// Orthographic view in CSS pixel space: effect origin sits at screen pixel (x, y),
// X points right, Y points up and the camera looks straight at the scene from +Z.
const VIEW = new Float32Array([
  1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, 1, 0,
  0, 0, -400, 1,
]);
const NEAR = 1, FAR = 1000;

export class EffectsLayer {
  constructor(renderer) {
    this.renderer = renderer;
    this.canvas = null;
    this.gl = null;
    this.ctx = null;
    this.effects = {};
    this.loaded = {};
    this.live = [];
    this.enabled = false;
    this.ortho = new Float32Array(16);
    this.makeOrtho(renderer.W, renderer.H);
    try { this.init(); } catch (err) { console.warn('[effekseer] init failed', err); }
  }

  init() {
    if (typeof window.effekseer === 'undefined') return;
    const game = document.getElementById('game-canvas');
    if (!game) return;
    const canvas = document.createElement('canvas');
    canvas.id = 'fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    game.insertAdjacentElement('afterend', canvas);
    let gl = null;
    try { gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, stencil: false }); } catch (err) { gl = null; }
    if (!gl) { canvas.remove(); return; }
    this.canvas = canvas;
    this.gl = gl;
    this.syncSize();
    effekseer.initRuntime(WASM, () => {
      try {
        const ctx = effekseer.createContext();
        ctx.init(gl, { instanceMaxCount: 3000, squareMaxCount: 8000 });
        ctx.setRestorationOfStatesFlag(false);
        this.ctx = ctx;
        this.enabled = true;
        for (const [name, def] of Object.entries(DEFS)) {
          try {
            this.effects[name] = ctx.loadEffect(def.file, 1.0,
              () => { this.loaded[name] = true; },
              (msg, url) => { console.warn('[effekseer] could not load', name, url || msg); });
          } catch (err) { console.warn('[effekseer] load error', name, err); }
        }
      } catch (err) {
        console.warn('[effekseer] context failed', err);
        this.enabled = false;
      }
    }, () => { console.warn('[effekseer] runtime file could not load'); });
  }

  makeOrtho(W, H) {
    const l = -W / 2, r = W / 2, b = -H / 2, t = H / 2;
    const m = this.ortho;
    m.fill(0);
    m[0] = 2 / (r - l);
    m[5] = 2 / (t - b);
    m[10] = -2 / (FAR - NEAR);
    m[12] = -(r + l) / (r - l);
    m[13] = -(t + b) / (t - b);
    m[14] = -(FAR + NEAR) / (FAR - NEAR);
    m[15] = 1;
  }

  syncSize() {
    const c = this.canvas, r = this.renderer;
    if (!c) return;
    const w = Math.max(1, Math.round(r.W * r.dpr)), h = Math.max(1, Math.round(r.H * r.dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.makeOrtho(r.W, r.H);
  }

  // Play one effect at a world position. opts: { scale, ttl, fade, tilt, rotZ, oy, seed }
  play(name, wx, wy, opts = {}) {
    if (!this.ctx) return false;
    const def = DEFS[name], eff = this.effects[name];
    if (!def || !eff || !this.loaded[name]) return false;
    if (this.live.length >= 40) return false;
    try {
      const h = this.ctx.play(eff, 0, 0, 0);
      if (!h) return false;
      const s = def.scale * (this.renderer.zoom / 1.2) * (opts.scale || 1);
      h.setScale(s, s, s);
      const tilt = ((def.tilt || 0) + (opts.tilt || 0)) * Math.PI / 180;
      h.setRotation(tilt, 0, (opts.rotZ || 0) * Math.PI / 180);
      if (opts.seed !== undefined) { try { h.setRandomSeed(opts.seed >>> 0); } catch (err) {} }
      const ttl = opts.ttl || def.ttl;
      const fade = opts.fade !== undefined ? Math.min(opts.fade, ttl) : Math.min(def.fade, ttl);
      const it = { h, wx, wy, oy: opts.oy || 0, age: 0, ttl, fade };
      this.move(it);
      this.live.push(it);
      return true;
    } catch (err) { return false; }
  }

  move(it) {
    const r = this.renderer;
    const p = r.worldToScreen(it.wx, it.wy);
    it.h.setLocation(p.x - r.W / 2, r.H / 2 - p.y + it.oy, 0);
  }

  update(dt) {
    const gl = this.gl, r = this.renderer, c = this.canvas;
    if (!gl || !c || !this.ctx) return;
    const w = Math.max(1, Math.round(r.W * r.dpr)), h = Math.max(1, Math.round(r.H * r.dpr));
    if (c.width !== w || c.height !== h || this.ortho[0] !== 2 / r.W) { c.width = w; c.height = h; this.makeOrtho(r.W, r.H); }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!this.live.length) return;
    const step = Math.min(0.05, Math.max(0.001, dt)) * 1000;
    for (let i = this.live.length - 1; i >= 0; i--) {
      const it = this.live[i];
      it.age += step;
      if (it.age >= it.ttl || !it.h.exists) {
        try { it.h.stop(); } catch (err) {}
        this.live.splice(i, 1);
        continue;
      }
      this.move(it);
      const left = it.ttl - it.age;
      if (left < it.fade) { try { it.h.setAllColor(1, 1, 1, Math.max(0, left / it.fade)); } catch (err) {} }
    }
    try {
      this.ctx.setProjectionMatrix(this.ortho);
      this.ctx.setCameraMatrix(VIEW);
      this.ctx.update(Math.min(3, Math.max(0.1, dt * 60)));
      this.ctx.draw();
    } catch (err) { /* keep the game running if a frame fails */ }
  }

  stopAll() {
    for (const it of this.live) { try { it.h.stop(); } catch (err) {} }
    this.live.length = 0;
  }
}
