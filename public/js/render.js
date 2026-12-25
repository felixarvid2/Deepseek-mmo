// AETHERFALL Online - isometric world renderer (canvas 2D, pre-rendered ground, sprites, FX)
import * as G from '/shared/game-data.js';
import * as Q from '/shared/quests.js';

export const HERO_ANCHOR = 91.18;
export const MONSTER_ANCHORS = {
  mossbot: 80.51, glitch_slime: 79.57, crystal_wisp: 88.46, thorn_drone: 85.92, rune_hound: 82.58,
  thicket_golem: 88.13, ember_mech: 88.46, void_sentinel: 89.19, aether_wyrm: 88.27, leviathan: 138.04,
  frost_wolf: 81.3, aurora_wisp: 85.0, glacier_golem: 85.7, dune_stalker: 83.5, mirage_djinn: 85.0, obsidian_colossus: 85.5,
  sporeling: 80.5, gloom_moth: 84.5, cap_brute: 82.0, tide_crab: 82.0, reef_serpent: 82.5, brine_wraith: 83.0,
  bog_lurker: 80.0, ash_revenant: 81.0, tide_oracle: 78.0,
  shardling: 80.5, briarling: 85.0, bone_hound: 78.5, emberfox: 80.5,
  squall_hawk: 82.5, storm_ram: 84.0, thunderhead: 84.0,
  mist_heron: 79.5, mire_brute: 87.5, drowned_lantern: 80.0,
};
const MONSTER_VIS = {
  mossbot: 54, glitch_slime: 40, crystal_wisp: 56, thorn_drone: 50, rune_hound: 48, thicket_golem: 70,
  ember_mech: 72, void_sentinel: 74, aether_wyrm: 74, leviathan: 158,
  frost_wolf: 54, aurora_wisp: 60, glacier_golem: 68, dune_stalker: 60, mirage_djinn: 64, obsidian_colossus: 74,
  sporeling: 54, gloom_moth: 62, cap_brute: 66, tide_crab: 50, reef_serpent: 62, brine_wraith: 66,
  bog_lurker: 56, ash_revenant: 58, tide_oracle: 60,
  shardling: 54, briarling: 58, bone_hound: 58, emberfox: 60,
  squall_hawk: 54, storm_ram: 62, thunderhead: 64,
  mist_heron: 56, mire_brute: 72, drowned_lantern: 62,
};
const PROP_KEYS = ['spire', 'portal', 'tree', 'tree_glow', 'crystal', 'crystal_dark', 'lamp', 'pillar', 'wreck', 'vent', 'runestone', 'waystone', 'banner',
  'ice_spire', 'frost_pine', 'sun_obelisk', 'mushroom', 'coral', 'autumn_tree', 'prism', 'ribcage', 'briar'];
const MINI_COLORS = {
  grass: '#2b6650', moss: '#205245', flower: '#3a6e66', path: '#73809e', plaza: '#4c6492', deck: '#45557d',
  water: '#2973b1', ash: '#3a3246', lava: '#c7552f', void: '#352b68', rune: '#bb9148', stone: '#6a7697',
  snow: '#c3d6f2', ice: '#8fc4ea', glacier: '#5b8fd0', sand: '#d8b472', sandstone: '#b58a55', obsidian: '#332a45',
  mycelium: '#3b2d73', spore: '#2f7f86', shore: '#a9cfe4', reef: '#2f9fa8',
  emberleaf: '#b8622e', emberfern: '#a8893a', quartz: '#c9a0d6', geode: '#3a2d6e',
  bone: '#d8d2bc', marrow: '#8f7256', heather: '#7f4c9e', peat: '#3d2f30',
};
const CAST_TTL = {
  slash: 300, twin: 380, cuts: 560, cleave: 440, bolt: 320, arrow: 300, volley: 760, rain: 860,
  nova: 560, supernova: 860, judgement: 880, singularity: 800, barrage: 480, dash: 460, heal: 950,
  ward: 950, protocol: 1050, flask: 850, mark: 640, mhit: 250, bossBite: 320, bossSlam: 980,
  summon: 620,
};
const HIT_COLORS = {
  slash: '#ffe0a0', twin: '#ffc7f2', cuts: '#ffb8ee', arrow: '#c9ffb0', volley: '#c9ffb0', bolt: '#9fe8ff',
  barrage: '#9fe8ff', rain: '#b9d6ff', volley2: '#c9ffb0', nova: '#ffd28a', singularity: '#e0a8ff',
  supernova: '#ffe9b0', judgement: '#ffe28a', mark: '#ff9be6', dash: '#9fe8ff', heal: '#8dffd2', ward: '#a5d8ff',
  summon: '#cdb8ff',
};

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rgba(hex, a) { const h = String(hex || '#ffffff').replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16) || 0xffffff; return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
function lerp(a, b, t) { return a + (b - a) * t; }
function rng(seed) {
  let s = (seed * 1664525 + 1013904223) >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load ' + src));
    img.src = src;
  });
}

export class Renderer {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.audio = audio;
    this.N = G.MAP.N;
    this.gw = this.N * 64; this.gh = this.N * 32;
    this.W = 1; this.H = 1; this.dpr = 1; this.zoom = 1.4;
    this.mode = 'attract';
    this.cam = { x: 0, y: 0 };
    this.camInit = false;
    this.time = 0; this.shake = 0; this.flash = 0; this._ox = 0; this._oy = 0;
    this.fx = []; this.particles = []; this.floaters = []; this.pings = [];
    this.screenPos = new Map();
    this.castColors = new Map();
    this.glows = []; this.motes = []; this.stars = []; this.weather = null; this.lights = []; this.whiteoutUntil = 0;
    this.assets = { tiles: null, heroes: null, monsters: null, boss: null, summons: null, props: new Map() };
    this.ground = document.createElement('canvas');
    this.minimapBase = document.createElement('canvas');
    this.tileIndex = Object.fromEntries(G.TILE_ORDER.map((n, i) => [n, i]));
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    if (!this.weather) this.weather = this.buildWeather();
    const W = Math.max(320, window.innerWidth), H = Math.max(240, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.W = W; this.H = H; this.dpr = dpr;
    this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.zoom = clamp(Math.min(W / 1000, H / 590), 1.2, 2.4);
    this.buildStars();
  }

  async load(onProgress) {
    const files = [
      ['tiles', '/assets/tiles.png'], ['heroes', '/assets/heroes.png'],
      ['monsters', '/assets/monsters.png'], ['boss', '/assets/boss.png'], ['summons', '/assets/summons.png'],
    ];
    let done = 0; const total = files.length + PROP_KEYS.length;
    const tick = (label) => { done++; if (onProgress) onProgress(done / total, label); };
    for (const [key, src] of files) { this.assets[key] = await loadImage(src); tick(key); }
    await Promise.all(PROP_KEYS.map(async (key) => {
      try { this.assets.props.set(key, await loadImage('/assets/props/' + key + '.png')); } catch (e) { console.warn(e); }
      tick(key);
    }));
    this.buildGround();
    this.buildMinimapBase();
    this.buildGlowsAndMotes();
  }

  // ------------------------------------------------------------------ world building
  groundOf(x, y) { return { x: (x - y) * 32 + this.N * 32, y: (x + y) * 16 }; }

  buildGround() {
    const N = this.N, g = this.ground;
    g.width = this.gw; g.height = this.gh;
    const c = g.getContext('2d'); c.imageSmoothingEnabled = false;
    const tiles = this.assets.tiles;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i;
        const row = this.tileIndex[G.TILE_ORDER[G.MAP.tiles[k]]] ?? 0;
        const col = (G.MAP.vars[k] || 0) % 4;
        const gx = (i - j) * 32 + N * 32 - 32, gy = (i + j) * 16;
        c.drawImage(tiles, col * 64, row * 32, 64, 32, gx, gy, 64, 32);
      }
    }
    this.decorateGround(c);
  }

  // Deterministic micro-detail painted into the ground layer once: tufts, flowers, pebbles, glints, foam.
  decorateGround(c) {
    const N = this.N;
    for (let j = 1; j < N - 1; j++) {
      for (let i = 1; i < N - 1; i++) {
        const k = j * N + i; const name = G.TILE_ORDER[G.MAP.tiles[k]];
        const r1 = G.hash2(i, j, 301), r2 = G.hash2(i, j, 302), r3 = G.hash2(i, j, 303);
        const gx = (i - j) * 32 + N * 32 - 32, gy = (i + j) * 16;
        const px = gx + 8 + r1 * 48, py = gy + 6 + r2 * 20;
        if (name === 'grass' || name === 'moss') {
          if (r3 < (name === 'moss' ? 0.42 : 0.52)) {
            c.strokeStyle = name === 'moss' ? 'rgba(10,34,28,0.55)' : 'rgba(16,52,34,0.5)'; c.lineWidth = 1;
            c.beginPath(); c.moveTo(px, py + 3); c.lineTo(px - 2.2, py - 2); c.moveTo(px, py + 3); c.lineTo(px + 0.5, py - 3); c.moveTo(px, py + 3); c.lineTo(px + 2.6, py - 1.6); c.stroke();
            c.fillStyle = name === 'moss' ? 'rgba(120,205,170,0.42)' : 'rgba(150,228,140,0.46)'; c.fillRect(px + 1, py - 4, 1.5, 1.5);
          } else if (r3 > 0.94 && name === 'grass') {
            c.fillStyle = r1 < 0.5 ? '#ffe6a8' : r1 < 0.78 ? '#ffc2e2' : '#bfe6ff'; c.fillRect(px - 1.5, py - 1.5, 3, 3);
            c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(px - 0.5, py - 0.5, 1.2, 1.2);
          }
        } else if (name === 'flower') {
          if (r3 < 0.6) { c.fillStyle = r1 < 0.5 ? '#ffd9ec' : '#fff0b8'; c.fillRect(px - 1, py - 1, 2.4, 2.4); c.fillStyle = 'rgba(60,30,60,0.32)'; c.fillRect(px - 1, py + 1.4, 2, 1); }
        } else if (name === 'path' || name === 'plaza' || name === 'stone' || name === 'deck') {
          if (r3 < 0.36) { c.fillStyle = 'rgba(255,255,255,0.09)'; c.fillRect(px - 2, py - 1, 4, 2); c.fillStyle = 'rgba(4,8,18,0.25)'; c.fillRect(px - 2, py + 1, 4, 1); }
        } else if (name === 'snow') {
          if (r3 < 0.3) { c.fillStyle = 'rgba(255,255,255,0.78)'; c.fillRect(px - 1, py - 1, 2, 2); c.fillStyle = 'rgba(190,230,255,0.5)'; c.fillRect(px - 5, py, 10, 1); }
          else if (r3 > 0.9) { c.fillStyle = 'rgba(120,170,230,0.35)'; c.fillRect(px - 4, py - 1, 8, 2); }
        } else if (name === 'ice' || name === 'glacier') {
          if (r3 < 0.36) { c.strokeStyle = 'rgba(235,250,255,0.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 5, py + 2); c.lineTo(px, py - 2); c.lineTo(px + 5, py + 1); c.stroke(); }
        } else if (name === 'sand' || name === 'sandstone') {
          if (r3 < 0.32) { c.strokeStyle = 'rgba(120,84,40,0.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 6, py); c.quadraticCurveTo(px, py - 2.5, px + 6, py); c.stroke(); }
          else if (r3 > 0.9) { c.fillStyle = r1 < 0.5 ? 'rgba(255,240,200,0.5)' : 'rgba(90,60,30,0.45)'; c.fillRect(px - 1.5, py - 1.5, 3, 3); }
        } else if (name === 'ash' || name === 'rune') {
          if (r3 < 0.3) { c.fillStyle = 'rgba(255,150,80,0.4)'; c.fillRect(px - 1, py - 1, 2, 2); }
          else if (r3 > 0.93) { c.strokeStyle = 'rgba(180,150,255,0.35)'; c.lineWidth = 1; c.strokeRect(px - 3, py - 3, 6, 6); }
        } else if (name === 'void') {
          if (r3 < 0.28) { c.fillStyle = 'rgba(200,170,255,0.5)'; c.fillRect(px - 1, py - 1, 2, 2); c.fillStyle = 'rgba(120,90,220,0.3)'; c.fillRect(px - 3, py + 1, 6, 1); }
        } else if (name === 'obsidian') {
          if (r3 < 0.3) { c.strokeStyle = 'rgba(255,190,120,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 4, py - 2); c.lineTo(px + 2, py + 3); c.stroke(); }
        } else if (name === 'mycelium') {
          if (r3 < 0.3) { c.fillStyle = r1 < 0.5 ? 'rgba(140,235,255,0.62)' : 'rgba(255,150,235,0.55)'; c.fillRect(px - 1, py - 1, 2.2, 2.2); c.fillStyle = 'rgba(190,255,255,0.28)'; c.fillRect(px - 4, py - 2, 8, 1); }
          else if (r3 > 0.9) { c.strokeStyle = 'rgba(150,255,240,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 4, py); c.lineTo(px, py - 3); c.lineTo(px + 4, py + 1); c.stroke(); }
        } else if (name === 'spore') {
          if (r3 < 0.42) { c.fillStyle = 'rgba(190,255,250,0.7)'; c.fillRect(px - 1.5, py - 2.5, 3, 2); c.fillStyle = 'rgba(120,235,225,0.5)'; c.fillRect(px - 0.5, py - 0.5, 1.4, 3); c.fillStyle = r1 < 0.4 ? 'rgba(255,170,240,0.7)' : 'rgba(235,255,255,0.75)'; c.fillRect(px - 3, py - 1, 1.6, 1.6); }
        } else if (name === 'shore') {
          if (r3 < 0.3) { c.fillStyle = 'rgba(255,255,255,0.72)'; c.fillRect(px - 1.5, py - 1.5, 3, 3); c.fillStyle = 'rgba(110,200,230,0.35)'; c.fillRect(px - 5, py + 1, 10, 1); }
          else if (r3 > 0.88) { c.fillStyle = r1 < 0.5 ? 'rgba(255,225,170,0.7)' : 'rgba(255,170,215,0.65)'; c.beginPath(); c.arc(px, py, 1.8, 0, 6.29); c.fill(); }
        } else if (name === 'reef') {
          if (r3 < 0.42) { c.strokeStyle = 'rgba(220,255,255,0.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px - 6, py); c.quadraticCurveTo(px, py - 3, px + 6, py); c.stroke(); }
          else if (r3 > 0.9) { c.fillStyle = r1 < 0.5 ? 'rgba(255,170,225,0.6)' : 'rgba(255,235,170,0.6)'; c.fillRect(px - 1.5, py - 1.5, 3, 3); }
        } else if (name === 'emberleaf') {
          // fallen maple leaves: a warm diamond with a midrib and a dark seat
          if (r3 < 0.5) {
            const col = ['#ffb347', '#ff7a3c', '#e8474f', '#ffd76a'][Math.floor(r1 * 4) % 4];
            c.fillStyle = 'rgba(60,20,8,0.35)'; c.beginPath(); c.moveTo(px - 2.2, py + 1.6); c.lineTo(px + 0.4, py - 0.8); c.lineTo(px + 2.8, py + 1.2); c.closePath(); c.fill();
            c.fillStyle = col; c.beginPath(); c.moveTo(px - 2.6, py); c.lineTo(px, py - 2.2); c.lineTo(px + 2.6, py); c.lineTo(px, py + 2.2); c.closePath(); c.fill();
            c.strokeStyle = 'rgba(255,230,160,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py - 2); c.lineTo(px, py + 2); c.stroke();
          } else if (r3 > 0.93) { c.fillStyle = 'rgba(255,200,110,0.8)'; c.fillRect(px - 1, py - 1, 2, 2); }
        } else if (name === 'emberfern') {
          if (r3 < 0.6) {
            c.strokeStyle = 'rgba(110,64,18,0.55)'; c.lineWidth = 1;
            c.beginPath(); c.moveTo(px, py + 3); c.lineTo(px - 2.4, py - 2); c.moveTo(px, py + 3); c.lineTo(px + 0.4, py - 3.6); c.moveTo(px, py + 3); c.lineTo(px + 2.6, py - 1.4); c.stroke();
            c.fillStyle = 'rgba(255,220,130,0.85)'; c.fillRect(px + 0.2, py - 4.2, 1.5, 1.5);
            c.fillStyle = 'rgba(255,160,80,0.7)'; c.fillRect(px - 3.2, py - 2.6, 1.4, 1.4);
          }
        } else if (name === 'quartz') {
          if (r3 < 0.4) {
            // four-point star glint
            const tw = 2.6 + r1 * 3;
            c.strokeStyle = r2 < 0.5 ? 'rgba(255,255,255,0.85)' : 'rgba(255,170,240,0.8)'; c.lineWidth = 1;
            c.beginPath(); c.moveTo(px - tw, py); c.lineTo(px + tw, py); c.moveTo(px, py - tw); c.lineTo(px, py + tw); c.stroke();
            c.fillStyle = '#ffffff'; c.fillRect(px - 0.9, py - 0.9, 1.9, 1.9);
          } else if (r3 > 0.82) {
            c.strokeStyle = 'rgba(150,235,255,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 4.5, py + 1.5); c.lineTo(px, py - 2); c.lineTo(px + 4.5, py); c.stroke();
          }
        } else if (name === 'geode') {
          if (r3 < 0.6) {
            c.strokeStyle = 'rgba(255,160,240,0.6)'; c.lineWidth = 1.1;
            c.beginPath(); c.moveTo(px - 4, py - 2); c.lineTo(px + 2, py + 2); c.moveTo(px - 1, py - 3); c.lineTo(px + 4, py); c.stroke();
            c.fillStyle = 'rgba(150,240,255,0.7)'; c.fillRect(px + 1, py - 2.4, 1.7, 1.7);
          }
        } else if (name === 'bone') {
          if (r3 < 0.3) {
            c.fillStyle = 'rgba(255,250,235,0.9)'; c.fillRect(px - 1.5, py - 1.5, 3, 2.4);
            c.fillStyle = 'rgba(110,85,55,0.4)'; c.fillRect(px - 1.5, py + 0.9, 3, 1);
          } else if (r3 > 0.86) {
            // a little sun-bleached bone
            c.fillStyle = 'rgba(255,248,225,0.92)'; c.fillRect(px - 4, py - 0.8, 8, 2); c.fillRect(px - 5, py - 2, 2, 2); c.fillRect(px - 5, py + 0.4, 2, 2); c.fillRect(px + 3, py - 2, 2, 2); c.fillRect(px + 3, py + 0.4, 2, 2);
            c.fillStyle = 'rgba(105,80,50,0.38)'; c.fillRect(px - 4, py + 1.2, 8, 1);
          }
        } else if (name === 'marrow') {
          if (r3 < 0.4) {
            c.strokeStyle = 'rgba(255,120,150,0.6)'; c.lineWidth = 1.1;
            c.beginPath(); c.moveTo(px - 6, py + 1); c.lineTo(px - 2, py - 1); c.lineTo(px + 2, py + 1); c.lineTo(px + 6, py - 1); c.stroke();
          } else if (r3 > 0.9) { c.fillStyle = 'rgba(255,242,214,0.85)'; c.fillRect(px - 1.2, py - 1.2, 2.4, 2.4); }
        } else if (name === 'heather') {
          if (r3 < 0.62) {
            // heather sprig with a pink bell bloom
            c.strokeStyle = 'rgba(24,62,38,0.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px, py + 3); c.lineTo(px, py - 3); c.stroke();
            c.fillStyle = r1 < 0.5 ? 'rgba(255,150,230,0.95)' : 'rgba(230,140,255,0.95)'; c.fillRect(px - 1.6, py - 4.2, 3.2, 2.4);
            c.fillStyle = 'rgba(255,235,255,0.85)'; c.fillRect(px - 0.6, py - 3.4, 1.2, 1.2);
            c.fillStyle = 'rgba(255,140,215,0.8)'; c.fillRect(px - 3.2, py - 1.6, 1.6, 1.6); c.fillRect(px + 1.6, py - 0.6, 1.6, 1.6);
          } else if (r3 > 0.93) { c.fillStyle = 'rgba(255,220,250,0.75)'; c.fillRect(px - 1.5, py - 1.5, 3, 3); }
        } else if (name === 'peat') {
          if (r3 < 0.36) {
            // wet sheen on the dark bog earth
            c.strokeStyle = 'rgba(160,220,255,0.24)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px - 6, py + 1); c.quadraticCurveTo(px, py - 2, px + 6, py + 0.5); c.stroke();
            c.fillStyle = 'rgba(255,255,255,0.24)'; c.fillRect(px - 2, py - 1.6, 3, 1.2);
          } else if (r3 > 0.7) {
            c.fillStyle = 'rgba(110,200,120,0.6)'; c.fillRect(px - 1, py - 3, 1.5, 3); c.fillRect(px + 1.6, py - 2, 1.5, 2);
            c.fillStyle = 'rgba(180,255,190,0.55)'; c.fillRect(px - 1, py - 4, 1.4, 1.4);
          }
        } else if (name === 'water' || name === 'lava') {
          const isW = name === 'water';
          const landNeighbor = (di, dj) => { const nx = i + di, ny = j + dj; if (nx < 0 || ny < 0 || nx >= N || ny >= N) return false; return G.TILE_ORDER[G.MAP.tiles[ny * N + nx]] !== name; };
          if (r3 < 0.5 && (landNeighbor(0, -1) || landNeighbor(-1, 0) || landNeighbor(1, 0) || landNeighbor(0, 1))) {
            c.strokeStyle = isW ? 'rgba(220,245,255,0.42)' : 'rgba(255,220,140,0.5)'; c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(px - 7, py); c.quadraticCurveTo(px, py - 2, px + 7, py); c.stroke();
          } else if (isW && r3 > 0.86) { c.fillStyle = 'rgba(190,235,255,0.35)'; c.fillRect(px - 4, py - 1, 8, 1.4); }
        }
      }
    }
    this.shadeTileEdges(c);
  }

  // Soft bevel where two different kinds of ground meet: a shadow lip on the upper tile and a thin
  // highlight above it, so roads, water, snow and crystal read as stepped terrain.
  shadeTileEdges(c) {
    const N = this.N;
    const FAMILY = {
      grass: 'grass', moss: 'grass', flower: 'grass', emberleaf: 'ember', emberfern: 'ember',
      heather: 'moor', peat: 'moor', bone: 'bonefield', marrow: 'bonefield', quartz: 'crystal', geode: 'crystal',
      snow: 'frost', ice: 'frost', glacier: 'frost', sand: 'dune', sandstone: 'dune', obsidian: 'dune',
      stone: 'paved', plaza: 'paved', deck: 'paved', path: 'paved', rune: 'paved',
      mycelium: 'fungal', spore: 'fungal', reef: 'tide', shore: 'tide', water: 'water', lava: 'lava', ash: 'ash', void: 'void',
    };
    const T = G.MAP.tiles;
    c.save(); c.lineCap = 'round';
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = G.TILE_ORDER[T[j * N + i]];
      const gx = (i - j) * 32 + N * 32 - 32, gy = (i + j) * 16;
      const right = [gx + 64, gy + 16], bottom = [gx + 32, gy + 32], left = [gx, gy + 16];
      const edge = (di, dj) => {
        const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= N || nj >= N) return;
        const b = G.TILE_ORDER[T[nj * N + ni]];
        if (b === a || FAMILY[a] === FAMILY[b]) return;
        const p = di ? right : left;
        // shadow lip hugging the shared edge inside this tile
        c.strokeStyle = 'rgba(4,8,20,0.30)'; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(p[0], p[1] + 0.6); c.lineTo(bottom[0], bottom[1] + 0.6); c.stroke();
        // raised rim catching the light from the upper left
        c.strokeStyle = 'rgba(255,255,255,0.10)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(p[0] + (di ? -1.6 : 1.6), p[1] - 1.2); c.lineTo(bottom[0], bottom[1] - 1.4); c.stroke();
      };
      edge(1, 0); edge(0, 1);
    }
    c.restore();
  }

  buildMinimapBase() {
    const S = 360, m = this.minimapBase; m.width = S; m.height = S;
    const c = m.getContext('2d'); c.imageSmoothingEnabled = false;
    c.fillStyle = '#070c1b'; c.fillRect(0, 0, S, S);
    const N = this.N;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i; const name = G.TILE_ORDER[G.MAP.tiles[k]];
        const gx = (i - j) * 32 + N * 32, gy = (i + j + 1) * 16;
        const px = gx / this.gw * S, py = gy / this.gh * S;
        c.fillStyle = MINI_COLORS[name] || '#334';
        c.fillRect(Math.round(px - 2), Math.round(py - 2), 4, 4);
      }
    }
    // hub ring
    const h = this.groundOf(G.WORLD.hub.x, G.WORLD.hub.y);
    c.strokeStyle = 'rgba(160,230,255,.45)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(h.x / this.gw * S, h.y / this.gh * S, G.WORLD.hub.r * 2.83, 0, Math.PI * 2); c.stroke();
    // zone markers (faint)
    for (const z of G.ZONES) {
      const p = this.groundOf(z.center[0], z.center[1]);
      c.fillStyle = z.color + '55'; c.beginPath(); c.arc(p.x / this.gw * S, p.y / this.gh * S, 2.2, 0, Math.PI * 2); c.fill();
    }
    // diamond border
    c.strokeStyle = 'rgba(140,200,255,.3)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(S / 2, 0); c.lineTo(S, S / 2); c.lineTo(S / 2, S); c.lineTo(0, S / 2); c.closePath(); c.stroke();
    // darken outside diamond
    c.save(); c.globalCompositeOperation = 'destination-in'; c.restore();
  }

  buildGlowsAndMotes() {
    const N = this.N; const glows = [], motes = [];
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i; const name = G.TILE_ORDER[G.MAP.tiles[k]];
        if (name === 'lava' || name === 'rune' || (name === 'water' && G.hash2(i, j, 19) < 0.085)
          || ((name === 'ice' || name === 'glacier') && G.hash2(i, j, 23) < 0.09)
          || (name === 'spore' && G.hash2(i, j, 27) < 0.1) || (name === 'reef' && G.hash2(i, j, 29) < 0.07)
          || (name === 'geode' && G.hash2(i, j, 31) < 0.12) || (name === 'quartz' && G.hash2(i, j, 33) < 0.07)
          || (name === 'marrow' && G.hash2(i, j, 35) < 0.06) || (name === 'emberleaf' && G.hash2(i, j, 37) < 0.04)) {
          const g = this.groundOf(i + 0.5, j + 0.5);
          glows.push({ x: g.x, y: g.y, kind: name, phase: G.hash2(i, j, 7) * 6.28 });
        }
      }
    }
    this.glows = glows;
    const r = rng(1337);
    const add = (x, y) => {
      const z = G.zoneAt(x, y); const zd = G.ZONE_BY_ID[z] || G.ZONES[0];
      const g = this.groundOf(x, y);
      motes.push({ x: g.x, y: g.y, phase: r() * 6.28, sp: 0.5 + r() * 1.3, size: 1.2 + r() * 1.9, color: zd.color, amp: 5 + r() * 9, drift: (r() - 0.5) * 10 });
    };
    // dense around hub and each zone center
    for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 15; add(45 + Math.cos(a) * d, 45 + Math.sin(a) * d); }
    for (const z of G.ZONES) {
      if (z.id === 'hub') continue;
      for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 19; add(z.center[0] + Math.cos(a) * d, z.center[1] + Math.sin(a) * d); }
    }
    for (let i = 0; i < 190; i++) add(3 + r() * (N - 6), 3 + r() * (N - 6));
    this.motes = motes;
    const LIGHT_DEF = {
      lamp: ['#ffd48a', 2.3, 0.5], waystone: ['#7fe0ff', 2.9, 0.62], portal: ['#b285ff', 3.4, 0.75], spire: ['#8be6ff', 2.6, 0.7],
      vent: ['#ff8a4a', 2.1, 0.34], sun_obelisk: ['#ffcf7a', 2.5, 0.66], tree_glow: ['#7dffc4', 1.9, 0.55], ice_spire: ['#a9e4ff', 1.9, 0.5],
      crystal: ['#8fd8ff', 1.5, 0.3], crystal_dark: ['#b58cff', 1.5, 0.32], runestone: ['#c8a6ff', 1.6, 0.32], frost_pine: ['#9fd8ff', 1.2, 0.3],
      mushroom: ['#c58cff', 2.7, 0.66], coral: ['#ff9bd9', 2.0, 0.44],
      autumn_tree: ['#ffb35c', 2.4, 0.55], prism: ['#ff9be6', 2.6, 0.68], ribcage: ['#b8a6ff', 2.4, 0.6], briar: ['#ff7fd0', 2.0, 0.46],
    };
    this.lights = G.MAP.props.filter((p) => LIGHT_DEF[p.key]).map((p) => {
      const g = this.groundOf(p.x, p.y); const d = LIGHT_DEF[p.key];
      return { x: g.x, y: g.y - 4, color: d[0], r: d[1], cy: d[2], key: p.key, ph: G.hash2(Math.floor(p.x * 10), Math.floor(p.y * 10), 91) * 6.28 };
    });
  }

  buildWeather() {
    const r = rng(4242);
    const flakes = [], dust = [];
    for (let i = 0; i < 90; i++) {
      flakes.push({ nx: r(), ny: r(), vy: 26 + r() * 46, amp: 8 + r() * 20, sw: 0.4 + r() * 1.1, ph: r() * 6.28, s: 1.2 + r() * 2.2, a: 0.4 + r() * 0.5, wind: 10 + r() * 16 });
    }
    for (let i = 0; i < 60; i++) {
      dust.push({ nx: r(), ny: r(), vy: -(6 + r() * 16), vx: (r() - 0.5) * 20, amp: 6 + r() * 14, ph: r() * 6.28, s: 1.0 + r() * 2.0, a: 0.35 + r() * 0.5, c: r() < 0.35 ? '#fff3c4' : r() < 0.7 ? '#ffd27a' : '#ff9a4d' });
    }
    const pollen = [], embers = [], spores = [], wisps = [], mist = [], dustVoid = [], heat = [];
    for (let i = 0; i < 52; i++) pollen.push({ nx: r(), ny: r(), vy: 8 + r() * 18, vx: (r() - 0.5) * 16, sw: 0.4 + r() * 0.8, ph: r() * 6.28, amp: 6 + r() * 14, s: 1.2 + r() * 1.6, a: 0.25 + r() * 0.35, c: r() < 0.5 ? '#d8ffb0' : '#fff0c0' });
    for (let i = 0; i < 48; i++) embers.push({ nx: r(), ny: r(), vy: 34 + r() * 70, vx: (r() - 0.5) * 26, amp: 6 + r() * 16, ph: r() * 6.28, sp: 1.5 + r() * 3, s: 1.2 + r() * 2.2, a: 0.5 + r() * 0.5, c: r() < 0.4 ? '#ffe2a0' : r() < 0.75 ? '#ff9a4d' : '#ff6a2e' });
    for (let i = 0; i < 44; i++) spores.push({ nx: r(), ny: r(), vy: -(6 + r() * 16), vx: (r() - 0.5) * 14, sw: 0.6 + r() * 0.8, ph: r() * 6.28, amp: 5 + r() * 12, s: 1.2 + r() * 2, a: 0.25 + r() * 0.35, c: r() < 0.5 ? '#bfffe6' : '#e6ffb8' });
    for (let i = 0; i < 26; i++) wisps.push({ nx: r(), ny: r(), vy: 4 + r() * 10, vx: (r() - 0.5) * 14, sw: 0.7 + r() * 0.9, ph: r() * 6.28, amp: 8 + r() * 16, s: 1.2 + r() * 1.8, sp: 0.5 + r() * 1.1 });
    for (let i = 0; i < 7; i++) mist.push({ nx: r(), ny: 0.25 + r() * 0.55, vx: 8 + r() * 16, ph: r() * 6.28, a: 0.05 + r() * 0.06, h: 40 + r() * 60 });
    for (let i = 0; i < 46; i++) dustVoid.push({ nx: r(), ny: r(), vy: -(5 + r() * 14), vx: (r() - 0.5) * 16, amp: 8 + r() * 16, ph: r() * 6.28, sp: 0.6 + r() * 1.6, s: 1.2 + r() * 2, a: 0.3 + r() * 0.5, big: r() < 0.3, c: r() < 0.35 ? '#e0c8ff' : r() < 0.7 ? '#b88cff' : '#ff9be6' });
    for (let i = 0; i < 8; i++) heat.push({ nx: r(), ny: 0.3 + r() * 0.5, vx: 10 + r() * 22, ph: r() * 6.28, a: 0.04 + r() * 0.045, h: 10 + r() * 14 });
    const gloamMotes = [], spray = [];
    for (let i = 0; i < 52; i++) gloamMotes.push({ nx: r(), ny: r(), vy: -(5 + r() * 14), vx: (r() - 0.5) * 12, amp: 8 + r() * 16, ph: r() * 6.28, sp: 0.6 + r() * 1.5, s: 1.2 + r() * 2.2, a: 0.3 + r() * 0.5, c: r() < 0.4 ? '#d8b4ff' : r() < 0.75 ? '#8ff5e8' : '#ff9be6' });
    for (let i = 0; i < 44; i++) spray.push({ nx: r(), ny: r(), vy: 6 + r() * 16, vx: 8 + (r() - 0.5) * 18, amp: 5 + r() * 12, ph: r() * 6.28, s: 1.0 + r() * 2.0, a: 0.28 + r() * 0.42, c: r() < 0.5 ? '#eafcff' : '#9fe8ff' });
    const leaves = [], glints = [], bonedust = [], petals = [], fireflies = [], rain = [], gales = [], drizzle = [], boglights = [];
    for (let i = 0; i < 56; i++) drizzle.push({ nx: r(), ny: r(), vy: 150 + r() * 80, vx: -22 - r() * 24, len: 5 + r() * 6, a: 0.1 + r() * 0.14, s: 0.8 + r() * 0.6 });
    for (let i = 0; i < 30; i++) boglights.push({ nx: r(), ny: r(), vy: -(4 + r() * 12), vx: (r() - 0.5) * 12, amp: 8 + r() * 16, ph: r() * 6.28, sp: 0.5 + r() * 1.2, s: 1.4 + r() * 2.0, a: 0.35 + r() * 0.45, c: r() < 0.45 ? '#ffe6a0' : r() < 0.8 ? '#bff5e0' : '#9fe0c8' });
    for (let i = 0; i < 70; i++) rain.push({ nx: r(), ny: r(), vy: 220 + r() * 160, vx: -80 - r() * 60, len: 7 + r() * 9, a: 0.14 + r() * 0.2, s: 1.0 + r() * 0.9 });
    for (let i = 0; i < 22; i++) gales.push({ nx: r(), y: 0.1 + r() * 0.8, vx: 120 + r() * 140, ph: r() * 6.28, amp: 8 + r() * 16, len: 26 + r() * 46, a: 0.07 + r() * 0.09 });
    for (let i = 0; i < 46; i++) leaves.push({ nx: r(), ny: r(), vy: 22 + r() * 38, vx: (r() - 0.5) * 30, sw: 0.5 + r() * 1.0, ph: r() * 6.28, amp: 10 + r() * 22, s: 2.0 + r() * 2.6, a: 0.5 + r() * 0.45, c: r() < 0.34 ? '#ffcf6a' : r() < 0.62 ? '#ff9a3c' : r() < 0.84 ? '#e8474f' : '#ff7a3c', spin: 1.2 + r() * 2.4 });
    for (let i = 0; i < 40; i++) glints.push({ nx: r(), ny: r(), vy: -(3 + r() * 10), vx: (r() - 0.5) * 12, amp: 8 + r() * 16, ph: r() * 6.28, sp: 0.7 + r() * 2.0, s: 1.4 + r() * 2.4, a: 0.4 + r() * 0.5, c: r() < 0.3 ? '#ffffff' : r() < 0.5 ? '#ff9be6' : r() < 0.7 ? '#8fe6ff' : r() < 0.85 ? '#ffe08a' : '#c9a0ff', big: r() < 0.25 });
    for (let i = 0; i < 38; i++) bonedust.push({ nx: r(), ny: r(), vy: -(4 + r() * 10), vx: (r() - 0.5) * 14, amp: 6 + r() * 12, ph: r() * 6.28, sp: 0.4 + r() * 1.2, s: 1.2 + r() * 2.0, a: 0.3 + r() * 0.45, c: r() < 0.5 ? '#f2ead0' : r() < 0.8 ? '#cdb8ff' : '#b48cff', big: r() < 0.22 });
    for (let i = 0; i < 34; i++) petals.push({ nx: r(), ny: r(), vy: 10 + r() * 22, vx: 8 + (r() - 0.5) * 20, sw: 0.6 + r() * 1.0, ph: r() * 6.28, amp: 6 + r() * 14, s: 1.6 + r() * 2.2, a: 0.45 + r() * 0.45, c: r() < 0.45 ? '#ff8ad8' : r() < 0.75 ? '#e6a8ff' : '#ffe0f2' });
    for (let i = 0; i < 18; i++) fireflies.push({ nx: r(), ny: r(), vy: -(3 + r() * 8), vx: (r() - 0.5) * 14, amp: 10 + r() * 16, ph: r() * 6.28, sp: 0.5 + r() * 1.3, s: 1.6 + r() * 1.6, a: 0.5 + r() * 0.4, c: r() < 0.4 ? '#ffe6a0' : r() < 0.7 ? '#ffb0ec' : '#d8ffb0' });
    return { flakes, dust, pollen, embers, spores, wisps, mist, dustVoid, heat, gloamMotes, spray, leaves, glints, bonedust, petals, fireflies, rain, gales, drizzle, boglights };
  }

  buildStars() {
    const r = rng(99); const stars = [];
    for (let i = 0; i < 110; i++) stars.push({ x: r() * this.W, y: r() * this.H, s: 0.6 + r() * 1.4, p: r() * 6.28, sp: 0.4 + r() * 1.2, c: r() < 0.25 ? '#ffe6b8' : r() < 0.5 ? '#bfe6ff' : '#ffffff' });
    this.stars = stars;
  }

  // ------------------------------------------------------------------ camera / coords
  worldToScreen(x, y) {
    const g = this.groundOf(x, y);
    return { x: this.W / 2 + (g.x - this.cam.x) * this.zoom + this._ox, y: this.H / 2 + (g.y - this.cam.y) * this.zoom + this._oy };
  }
  screenToWorld(sx, sy) {
    const gx = (sx - this.W / 2 - this._ox) / this.zoom + this.cam.x;
    const gy = (sy - this.H / 2 - this._oy) / this.zoom + this.cam.y;
    const a = (gx - this.N * 32) / 32, b = gy / 16;
    return { x: (a + b) / 2, y: (b - a) / 2 };
  }
  isoR(tiles) { return tiles * 45.255 * this.zoom; }
  snapCamera(x, y, mode) {
    const g = this.groundOf(x, y); this.cam.x = g.x; this.cam.y = g.y; this.camInit = true;
    if (mode) this.mode = mode;
  }
  setMode(mode) { this.mode = mode; if (mode === 'attract') this.camInit = false; }
  miniPoint(x, y, S = 360) {
    const g = this.groundOf(x, y);
    return { x: g.x / this.gw * S, y: g.y / this.gh * S };
  }
  miniToWorld(px, py, S = 360) {
    const u = px / S, v = py / S;
    return { x: (u + v - 0.5) * this.N, y: (v - u + 0.5) * this.N };
  }

  // ------------------------------------------------------------------ FX inputs
  _push(fxo) { fxo.t0 = this.time; this.fx.push(fxo); }

  addCastFx(e, state) {
    const style = e.style || 'slash';
    this.castColors.set(e.sid, e.color || '#ffe0a0');
    const ttl = CAST_TTL[style] || 500;
    const f = { style, e, ttl, seed: (e.sid || 1) * 9301 + (e.slot || 0) * 49297 + Math.floor(this.time), cast: true };
    if (['rain', 'volley', 'supernova', 'heal', 'protocol', 'cuts', 'bossSlam', 'cleave', 'nova'].includes(style)) {
      const r = rng(f.seed); f.pts = [];
      for (let i = 0; i < 40; i++) f.pts.push({ a: r() * 6.28, d: Math.sqrt(r()), o: r(), a2: r() * 6.28, s: 0.6 + r() * 0.8 });
    }
    if (style === 'dash') {
      // trail end: caster's new position if known, else target point
      const caster = e.monster ? state?.monsters?.get(e.sid) : state?.players?.get(e.sid);
      f.ex = caster ? caster.x : (e.tx ?? e.x); f.ey = caster ? caster.y : (e.ty ?? e.y);
    }
    this._push(f);
    if (e.heals && e.heals.length) {
      for (const h of e.heals) {
        const amt = Math.round(h.amt || 0);
        if (amt > 0) this.addFloater(h.x, h.y, '+' + amt, '#8dffd2', 16, 1100, 0.8);
        this.burst(h.x, h.y, 10, { color: '#8dffd2', speed: 0.8, up: 100, size: 2.6, life: 0.85, gravity: 40, spread: 0.5 });
      }
    }
  }

  addHit(e, state) {
    if (e.kind === 'player') {
      const col = HIT_COLORS[styleKey(e.style)] || '#ffe3b0';
      const crit = !!e.crit;
      this.burst(e.x, e.y, crit ? 16 : 10, { colors: [col, '#ffffff', '#ffd67e'], speed: crit ? 2.6 : 1.8, up: 130, size: crit ? 4.2 : 3.2, life: 0.5, gravity: 240, spread: 0.35 });
      this._push({ style: 'spark', e, ttl: crit ? 300 : 220, seed: Math.random() * 1000 });
      const size = crit ? 23 : 15;
      this.addFloater(e.x, e.y, (crit ? '✦ ' : '') + e.amt, crit ? '#ffe27a' : '#fff4dc', size, 900, crit ? 1.3 : 0.8, crit);
      if (e.crit) this.addFloater(e.x, e.y, 'CRITICAL', '#ffd67e', 11, 950, 0.9, false, -18);
      if (state?.me && state.me.id === e.pid) { this.shake = Math.max(this.shake, crit ? 10 : 5); this.hurtPing = 0.6; }
      return;
    }
    // hit on monster
    const col = this.castColors.get(e.sid) || HIT_COLORS[styleKey(e.style)] || '#ffe3a0';
    this.burst(e.x, e.y, e.crit ? 14 : 8, { colors: [col, '#ffffff', '#ffd67e'], speed: e.crit ? 2.5 : 1.6, up: 120, size: e.crit ? 4 : 3, life: 0.48, gravity: 240, spread: 0.4 });
    this._push({ style: 'spark', e, ttl: e.crit ? 300 : 200, seed: Math.random() * 1000 });
    this.addFloater(e.x, e.y, (e.crit ? '✦ ' : '') + e.amt, e.crit ? '#ffe27a' : '#fff6e2', e.crit ? 21 : 14.5, 850, e.crit ? 1.2 : 0.7);
  }

  addDeathFx(e) {
    this._push({ style: 'mdeath', e, ttl: e.boss ? 1500 : 650, seed: Math.random() * 1000 });
    this.burst(e.x, e.y, e.boss ? 60 : 22, { colors: [e.color || '#fff', '#ffffff', '#ffd67e'], speed: e.boss ? 3.4 : 1.8, up: 190, size: e.boss ? 5 : 3.4, life: e.boss ? 1.1 : 0.65, gravity: 220, spread: 0.5 });
    if (e.boss) { this.shake = Math.max(this.shake, 16); this.flash = Math.max(this.flash, 0.5); }
  }
  addLevelUp(e) {
    this._push({ style: 'levelup', e, ttl: 1500, seed: Math.random() * 1000 });
    this.burst(e.x, e.y, 34, { colors: ['#ffe08a', '#fff6cf', '#ffd067'], speed: 1.5, up: 260, size: 3.6, life: 1.2, gravity: 60, spread: 0.25 });
  }
  addEvolve(e) {
    this._push({ style: 'evolve', e, ttl: 2300, seed: Math.random() * 1000 });
    this.burst(e.x, e.y, 70, { colors: [e.color || '#fff', e.color2 || '#fff', '#ffffff', '#ffe7a6'], speed: 3.0, up: 300, size: 4.2, life: 1.5, gravity: 40, spread: 0.3 });
    this.shake = Math.max(this.shake, 8);
    this.flash = Math.max(this.flash, 0.55);
  }
  addRespawn(e) {
    this._push({ style: 'respawn', e, ttl: 1100, seed: 1 });
    this.burst(e.x, e.y, 24, { colors: ['#8fe6ff', '#ffffff'], speed: 1.2, up: 200, size: 3, life: 0.9, gravity: 30, spread: 0.25 });
  }
  addPlayerDeathFx(e) {
    this._push({ style: 'death', e, ttl: 900, seed: 1 });
    this.burst(e.x, e.y, 26, { colors: [e.color || '#fff', '#ffffff', '#8d9bbd'], speed: 1.8, up: 170, size: 3.2, life: 0.8, gravity: 180, spread: 0.5 });
  }
  addBossSpawn(e) {
    this._push({ style: 'bossSpawn', e, ttl: 2100, seed: 1 });
    this.burst(e.x, e.y, 55, { colors: [e.color || '#c882ff', '#ffffff', '#7a3bff'], speed: 3.2, up: 240, size: 4.4, life: 1.3, gravity: 30, spread: 0.5 });
    this.shake = Math.max(this.shake, 10);
  }
  addPing(x, y, color = '#8fe6ff') { this._push({ style: 'ping', e: { x, y, color }, ttl: 650, seed: 1 }); }
  addFloatFx(e) { this._push({ style: 'float', e, ttl: e.big ? 1700 : 1150, seed: 1 }); }
  addWhiteoutFx(e) { this.whiteoutUntil = this.time + (e.dur || 16000); this.flash = Math.max(this.flash, 0.2); }
  addQuestDoneFx(e) {
    this._push({ style: 'questdone', e, ttl: 2000, seed: 1 });
    this.burst(e.x, e.y, 46, { colors: ['#ffe08a', '#fff6cf', '#ffd067', '#ffffff'], speed: 2.4, up: 260, size: 3.8, life: 1.2, gravity: 60, spread: 0.4 });
    this.flash = Math.max(this.flash, 0.5); this.shake = Math.max(this.shake, 5);
  }

  burst(x, y, count, opts = {}) {
    const colors = opts.colors || [opts.color || '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.28, sp = (opts.speed || 2) * (0.35 + Math.random() * 0.9);
      this.particles.push({
        x: x + Math.cos(a) * 0.15 * (opts.spread || 0.4) * 2, y: y + Math.sin(a) * 0.15 * (opts.spread || 0.4) * 2,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6,
        vz: (opts.up || 100) * (0.4 + Math.random() * 0.85), z: Math.random() * 14,
        life: (opts.life || 0.6) * (0.65 + Math.random() * 0.5), max: opts.life || 0.6,
        size: (opts.size || 3) * (0.65 + Math.random() * 0.7), gravity: opts.gravity ?? 220,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    if (this.particles.length > 700) this.particles.splice(0, this.particles.length - 700);
  }

  addFloater(x, y, text, color = '#fff', size = 15, ttl = 900, jitter = 0.8, crit = false, yOff = 0) {
    this.floaters.push({
      x: x + (Math.random() - 0.5) * jitter, y: y + (Math.random() - 0.5) * jitter * 0.6, text: String(text), color, size,
      t0: this.time, ttl, crit, yOff, vx: (Math.random() - 0.5) * 18,
    });
    if (this.floaters.length > 80) this.floaters.splice(0, this.floaters.length - 80);
  }

  // ------------------------------------------------------------------ frame update
  updateCamera(dt, state, t) {
    if (this.mode === 'attract' || !state.joined) {
      const wx = 43.5 + Math.sin(t * 0.05) * 6.0 + Math.sin(t * 0.021) * 2.0;
      const wy = 42.0 + Math.cos(t * 0.043) * 4.2;
      const g = this.groundOf(wx, wy);
      if (!this.camInit) { this.cam.x = g.x; this.cam.y = g.y; this.camInit = true; }
      const k = 1 - Math.exp(-dt * 1.6);
      this.cam.x = lerp(this.cam.x, g.x, k); this.cam.y = lerp(this.cam.y, g.y, k);
      return;
    }
    const local = state.me ? state.players.get(state.me.id) : null;
    if (local) {
      const g = this.groundOf(local.rx, local.ry);
      if (!this.camInit) { this.cam.x = g.x; this.cam.y = g.y; this.camInit = true; }
      const k = 1 - Math.exp(-dt * 8.5);
      this.cam.x = lerp(this.cam.x, g.x, k); this.cam.y = lerp(this.cam.y, g.y, k);
    }
  }

  updateEntities(dt, state) {
    const k = 1 - Math.exp(-dt * 17);
    if (state.players) for (const e of state.players.values()) {
      if (e.rx === undefined) { e.rx = e.x; e.ry = e.y; }
      e.rx = lerp(e.rx, e.x, k); e.ry = lerp(e.ry, e.y, k);
    }
    if (state.monsters) for (const e of state.monsters.values()) {
      if (e.rx === undefined) { e.rx = e.x; e.ry = e.y; }
      e.rx = lerp(e.rx, e.x, k); e.ry = lerp(e.ry, e.y, k);
    }
    if (state.summons) for (const e of state.summons.values()) {
      if (e.rx === undefined) { e.rx = e.x; e.ry = e.y; }
      e.rx = lerp(e.rx, e.x, k); e.ry = lerp(e.ry, e.y, k);
    }
  }

  updateFx(dt) {
    const ms = dt * 1000;
    this.shake *= Math.exp(-dt * 9); if (this.shake < 0.15) this.shake = 0;
    this._ox = (Math.random() * 2 - 1) * this.shake; this._oy = (Math.random() * 2 - 1) * this.shake;
    this.flash = Math.max(0, this.flash - dt * 1.8);
    for (const f of this.fx) f.age = (f.age || 0) + ms;
    this.fx = this.fx.filter((f) => f.age < f.ttl);
    for (const p of this.particles) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.gravity * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.55; p.vy *= 0.55; }
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.pings = this.pings.filter((p) => this.time - p.t0 < p.ttl);
  }

  // ------------------------------------------------------------------ MAIN DRAW
  render(dt, state) {
    dt = Math.min(0.05, Math.max(0, dt));
    this.time += dt * 1000;
    const t = this.time / 1000, ctx = this.ctx, W = this.W, H = this.H;
    this.updateCamera(dt, state, t);
    this.updateEntities(dt, state);
    this.updateFx(dt);
    this.screenPos.clear();

    // sky / void behind the map
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#050816'); bg.addColorStop(0.55, '#0a0d24'); bg.addColorStop(1, '#0c0a1e');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of this.stars) { ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.sp + s.p)); ctx.fillStyle = s.c; ctx.fillRect(s.x, s.y, s.s, s.s); }
    ctx.restore();

    const z = this.zoom;
    const offX = W / 2 - this.cam.x * z + this._ox, offY = H / 2 - this.cam.y * z + this._oy;
    // ground crop
    let sx0 = Math.max(0, Math.floor(-offX / z) - 1), sy0 = Math.max(0, Math.floor(-offY / z) - 1);
    let sx1 = Math.min(this.gw, Math.ceil((W - offX) / z) + 1), sy1 = Math.min(this.gh, Math.ceil((H - offY) / z) + 1);
    if (sx1 > sx0 && sy1 > sy0) {
      ctx.drawImage(this.ground, sx0, sy0, sx1 - sx0, sy1 - sy0, offX + sx0 * z, offY + sy0 * z, (sx1 - sx0) * z, (sy1 - sy0) * z);
    }
    // soft edge shadow around map
    ctx.save(); ctx.fillStyle = 'rgba(4,6,16,0.35)';
    ctx.restore();

    this.drawCloudShadows(ctx, t);
    this.drawTileGlows(ctx, t, offX, offY);
    this.drawMotes(ctx, t, offX, offY);
    this.drawGroundDecals(ctx, state, t);
    this.drawEventGround(ctx, state, t);
    this.drawPropLights(ctx, t, offX, offY);
    this.drawWeather(ctx, t);

    // collect drawables
    const items = [];
    const vx0 = -160, vy0 = -320, vx1 = W + 160, vy1 = H + 220;
    for (const p of G.MAP.props) {
      const sp = this.worldToScreen(p.x, p.y);
      if (sp.x < vx0 || sp.x > vx1 || sp.y < vy0 || sp.y > vy1) continue;
      items.push({ d: p.x + p.y + 0.13, kind: 'prop', p, sp });
    }
    for (const n of G.NPCS) {
      const sp = this.worldToScreen(n.x, n.y);
      if (sp.x < vx0 || sp.x > vx1 || sp.y < vy0 || sp.y > vy1) continue;
      items.push({ d: n.x + n.y, kind: 'npc', n, sp });
    }
    if (state.joined) {
      if (state.monsters) for (const m of state.monsters.values()) {
        const sp = this.worldToScreen(m.rx, m.ry);
        items.push({ d: m.rx + m.ry, kind: 'monster', m, sp });
      }
      if (state.summons) for (const s of state.summons.values()) {
        const sp = this.worldToScreen(s.rx, s.ry);
        items.push({ d: s.rx + s.ry, kind: 'summon', s, sp });
      }
      if (state.players) for (const p of state.players.values()) {
        const sp = this.worldToScreen(p.rx, p.ry);
        items.push({ d: p.rx + p.ry, kind: 'player', p, sp });
      }
      if (state.events) for (const ev of state.events) {
        if (ev.t === 'prop') { const sp = this.worldToScreen(ev.x, ev.y); items.push({ d: ev.x + ev.y + 0.05, kind: 'evprop', ev, sp }); }
        else if (ev.t === 'spirit') { const sp = this.worldToScreen(ev.x, ev.y); items.push({ d: ev.x + ev.y + 0.02, kind: 'evspirit', ev, sp }); }
        else if (ev.t === 'spot') { const sp = this.worldToScreen(ev.x, ev.y); items.push({ d: ev.x + ev.y - 0.02, kind: 'spot', ev, sp }); }
      }
    }
    items.sort((a, b) => a.d - b.d);
    for (const it of items) {
      if (it.sp.x < vx0 || it.sp.x > vx1 || it.sp.y < vy0 || it.sp.y > vy1) continue;
      if (it.kind === 'prop') this.drawProp(ctx, it.p, it.sp);
      else if (it.kind === 'npc') this.drawNpc(ctx, it.n, it.sp, t, state);
      else if (it.kind === 'monster') this.drawMonster(ctx, it.m, it.sp, t, state);
      else if (it.kind === 'summon') this.drawSummon(ctx, it.s, it.sp, t, state);
      else if (it.kind === 'evprop') this.drawEventProp(ctx, it.ev, it.sp, t, state);
      else if (it.kind === 'evspirit') this.drawEventSpirit(ctx, it.ev, it.sp, t, state);
      else if (it.kind === 'spot') this.drawSpot(ctx, it.ev, it.sp, t, state);
      else this.drawPlayer(ctx, it.p, it.sp, t, state);
    }

    this.drawFx(ctx, state);
    this.drawParticles(ctx);
    this.drawFloaters(ctx);

    // soft vignette for depth
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(3,5,14,0.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (this.flash > 0.01) { ctx.fillStyle = `rgba(255,245,220,${this.flash * 0.55})`; ctx.fillRect(0, 0, W, H); }
  }

  // ------------------------------------------------------------------ world layers
  inViewGround(gx, gy, offX, offY, margin = 80) {
    const sx = offX + gx * this.zoom, sy = offY + gy * this.zoom;
    return sx > -margin && sx < this.W + margin && sy > -margin && sy < this.H + margin;
  }

  // Slow drifting cloud shadows: soft patches of shade that pass over the bright outdoor biomes.
  drawCloudShadows(ctx, t) {
    const W = this.W, H = this.H;
    const c = this.screenToWorld(W / 2, H / 2);
    const zid = G.zoneAt(c.x, c.y);
    if (zid === 'hub' || zid === 'chasm' || zid === 'gloam' || zid === 'thornmoor') return;
    const strength = zid === 'foundry' ? 0.07 : zid === 'frost' ? 0.055 : zid === 'galewatch' ? 0.16 : zid === 'whisperfen' ? 0.13 : 0.11;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const px = ((t * (13 + i * 5) + i * 317) % (W + 560)) - 280;
      const py = ((i * 173 + Math.sin(t * 0.07 + i) * 40) % H + H) % H;
      const rx = 190 + i * 45, ry = rx * 0.42;
      const gr = ctx.createRadialGradient(px, py, rx * 0.2, px, py, rx);
      gr.addColorStop(0, `rgba(6,10,26,${strength})`); gr.addColorStop(0.7, `rgba(6,10,26,${strength * 0.6})`); gr.addColorStop(1, 'rgba(6,10,26,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  drawTileGlows(ctx, t, offX, offY) {
    const z = this.zoom;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const g of this.glows) {
      if (!this.inViewGround(g.x, g.y, offX, offY, 70)) continue;
      const sx = offX + g.x * z, sy = offY + g.y * z;
      if (g.kind === 'lava') {
        const a = 0.14 + 0.09 * Math.sin(t * 2.1 + g.phase);
        const gr = ctx.createRadialGradient(sx, sy, 2, sx, sy, 42 * z);
        gr.addColorStop(0, `rgba(255,130,60,${a})`); gr.addColorStop(1, 'rgba(255,80,20,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, 42 * z, 21 * z, 0, 0, 6.29); ctx.fill();
      } else if (g.kind === 'rune') {
        const a = 0.16 + 0.13 * Math.sin(t * 1.8 + g.phase);
        const gr = ctx.createRadialGradient(sx, sy, 1, sx, sy, 32 * z);
        gr.addColorStop(0, `rgba(255,214,120,${a})`); gr.addColorStop(0.55, `rgba(170,120,255,${a * 0.6})`); gr.addColorStop(1, 'rgba(120,80,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, 32 * z, 16 * z, 0, 0, 6.29); ctx.fill();
      } else if (g.kind === 'spore') {
        const a = 0.2 + 0.14 * Math.sin(t * 2.0 + g.phase);
        const gr = ctx.createRadialGradient(sx, sy, 1, sx, sy, 30 * z);
        gr.addColorStop(0, `rgba(200,150,255,${a})`); gr.addColorStop(0.55, `rgba(120,240,230,${a * 0.55})`); gr.addColorStop(1, 'rgba(90,60,200,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, 30 * z, 15 * z, 0, 0, 6.29); ctx.fill();
      } else if (g.kind === 'geode') {
        const a = 0.15 + 0.1 * Math.sin(t * 1.7 + g.phase);
        const gr = ctx.createRadialGradient(sx, sy, 1, sx, sy, 34 * z);
        gr.addColorStop(0, `rgba(255,150,235,${a})`); gr.addColorStop(0.55, `rgba(140,220,255,${a * 0.55})`); gr.addColorStop(1, 'rgba(120,80,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, 34 * z, 17 * z, 0, 0, 6.29); ctx.fill();
      } else if (g.kind === 'quartz') {
        const a = 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.6 + g.phase), 3);
        if (a > 0.04) {
          ctx.strokeStyle = `rgba(255,235,255,${a})`; ctx.lineWidth = 1.4; const r = 7 * z;
          ctx.beginPath(); ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy); ctx.moveTo(sx, sy - r * 0.6); ctx.lineTo(sx, sy + r * 0.6); ctx.stroke();
        }
      } else if (g.kind === 'marrow') {
        const a = 0.1 + 0.08 * Math.sin(t * 1.4 + g.phase);
        const gr = ctx.createRadialGradient(sx, sy, 1, sx, sy, 24 * z);
        gr.addColorStop(0, `rgba(255,150,190,${a})`); gr.addColorStop(1, 'rgba(150,90,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, 24 * z, 12 * z, 0, 0, 6.29); ctx.fill();
      } else if (g.kind === 'emberleaf') {
        const a = 0.09 + 0.07 * Math.sin(t * 2.6 + g.phase);
        ctx.fillStyle = `rgba(255,150,70,${a})`;
        ctx.beginPath(); ctx.ellipse(sx, sy, 22 * z, 11 * z, 0, 0, 6.29); ctx.fill();
      } else {
        const a = 0.16 + 0.14 * Math.sin(t * 2.4 + g.phase);
        ctx.fillStyle = `rgba(140,225,255,${a})`;
        const wob = Math.sin(t * 0.9 + g.phase) * 8 * z;
        ctx.fillRect(sx - 9 * z + wob, sy - 1, 18 * z, 1.6);
        ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
        ctx.fillRect(sx - 2 * z + wob, sy - 1, 5 * z, 1.6);
      }
    }
    ctx.restore();
  }

  drawMotes(ctx, t, offX, offY) {
    const z = this.zoom;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const m of this.motes) {
      if (!this.inViewGround(m.x, m.y, offX, offY, 60)) continue;
      const sx = offX + m.x * z + Math.sin(t * 0.5 + m.phase) * m.drift * z;
      const sy = offY + m.y * z - 10 * z + Math.sin(t * m.sp + m.phase) * m.amp * z;
      const a = 0.28 + 0.45 * (0.5 + 0.5 * Math.sin(t * m.sp * 2.2 + m.phase * 2));
      ctx.globalAlpha = a; ctx.fillStyle = m.color;
      const s = m.size * z;
      ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
      ctx.globalAlpha = a * 0.25;
      ctx.fillRect(sx - s * 1.5, sy - s / 2, s * 3, s);
    }
    ctx.restore();
  }

  drawPropLights(ctx, t, offX, offY) {
    const z = this.zoom;
    if (!this.lights.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const l of this.lights) {
      if (!this.inViewGround(l.x, l.y, offX, offY, 140)) continue;
      const sx = offX + l.x * z, sy = offY + l.y * z;
      const flick = 0.86 + 0.14 * Math.sin(t * (l.key === 'vent' ? 6.5 : 2.2) + l.ph);
      const R = l.r * 46 * z * flick, a = 0.27 * flick;
      const gr = ctx.createRadialGradient(sx, sy, 2, sx, sy, R);
      gr.addColorStop(0, rgba(l.color, a)); gr.addColorStop(0.45, rgba(l.color, a * 0.42)); gr.addColorStop(1, rgba(l.color, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, R, R * 0.55, 0, 0, 6.29); ctx.fill();
      const bh = l.cy * 90 * z;
      const gv = ctx.createRadialGradient(sx, sy - bh, 1, sx, sy - bh, 26 * z * flick);
      gv.addColorStop(0, rgba(l.color, 0.34)); gv.addColorStop(1, rgba(l.color, 0));
      ctx.fillStyle = gv; ctx.beginPath(); ctx.arc(sx, sy - bh, 26 * z * flick, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  drawWeather(ctx, t) {
    const w = this.weather; if (!w) return;
    const W = this.W, H = this.H;
    const c = this.screenToWorld(W / 2, H / 2);
    const zid = G.zoneAt(c.x, c.y);
    const whiteout = this.time < this.whiteoutUntil;
    const drift = (p, speed, wind) => {
      const y = (((p.ny * H + t * p.vy * speed) % (H + 24)) + H + 24) % (H + 24) - 12;
      const amp = Number.isFinite(p.amp) ? p.amp : 0;
      const x = (((p.nx * W + t * (p.wind || p.vx || 0) * wind + Math.sin(t * (p.sw || 0.7) + p.ph) * amp) % (W + 24)) + W + 24) % (W + 24) - 12;
      return [x, y];
    };
    ctx.save();
    if (zid === 'forest') {
      const warm = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.45, Math.max(W, H) * 0.7);
      warm.addColorStop(0, 'rgba(90,160,110,0.06)'); warm.addColorStop(1, 'rgba(10,30,20,0.02)');
      ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.pollen || []) { const [x, y] = drift(p, 1, 1); ctx.globalAlpha = p.a * (0.5 + 0.5 * Math.sin(t * 1.1 + p.ph)); ctx.fillStyle = p.c; ctx.fillRect(x, y, p.s, p.s); }
      for (const p of w.wisps || []) {
        const [x, y] = drift(p, 0.5, 0.6); const a = Math.max(0, Math.sin(t * p.sp + p.ph)); if (a <= 0.03) continue;
        const R = 10 + p.s * 3; const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, `rgba(235,255,170,${0.9 * a})`); gr.addColorStop(0.35, `rgba(170,255,150,${0.45 * a})`); gr.addColorStop(1, 'rgba(120,255,150,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
        ctx.globalAlpha = a; ctx.fillStyle = '#f6ffd0'; const s = 2 + p.s; ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    } else if (zid === 'marsh') {
      ctx.globalCompositeOperation = 'source-over';
      for (const m of w.mist || []) {
        const x = (((m.nx * W + t * m.vx) % (W + 300)) + W + 300) % (W + 300) - 150;
        const y = m.ny * H + Math.sin(t * 0.3 + m.ph) * 14;
        const gr = ctx.createLinearGradient(x - 150, y, x + 150, y);
        gr.addColorStop(0, 'rgba(170,220,210,0)'); gr.addColorStop(0.5, `rgba(170,225,215,${m.a})`); gr.addColorStop(1, 'rgba(170,220,210,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - 150, y, 300, m.h);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.spores || []) { const [x, y] = drift(p, 0.7, 0.5); ctx.globalAlpha = p.a * (0.45 + 0.55 * Math.sin(t * 0.9 + p.ph)); ctx.fillStyle = p.c; const s = p.s; ctx.fillRect(x, y, s, s); ctx.globalAlpha *= 0.35; ctx.fillRect(x - s, y + s * 0.3, s * 3, s * 0.5); }
    } else if (zid === 'foundry') {
      const warm = ctx.createLinearGradient(0, H, 0, 0);
      warm.addColorStop(0, 'rgba(255,110,40,0.13)'); warm.addColorStop(1, 'rgba(255,70,20,0)');
      ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.embers || []) {
        const y = H + 12 - ((p.ny * (H + 24) + t * p.vy) % (H + 24));
        const x = ((p.nx * W + Math.sin(t * 1.4 + p.ph) * p.amp - t * p.vx) % (W + 20) + W + 20) % (W + 20) - 10;
        const a = p.a * (0.55 + 0.45 * Math.sin(t * p.sp + p.ph)); if (a <= 0.03) continue;
        ctx.globalAlpha = a; ctx.fillStyle = p.c; const s = p.s; ctx.fillRect(x, y, s, s);
        ctx.globalAlpha = a * 0.3; ctx.fillRect(x - s, y - s * 0.2, s * 3, s * 0.4);
      }
    } else if (zid === 'chasm') {
      const dark = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, Math.max(W, H) * 0.72);
      dark.addColorStop(0, 'rgba(90,60,190,0.03)'); dark.addColorStop(1, 'rgba(30,10,80,0.2)');
      ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.dustVoid || []) {
        const y = (((p.ny * H + t * p.vy) % (H + 24)) + H + 24) % (H + 24) - 12;
        const x = ((p.nx * W + Math.sin(t * 0.6 + p.ph) * p.amp + t * p.vx) % (W + 20) + W + 20) % (W + 20) - 10;
        const a = p.a * (0.4 + 0.6 * Math.abs(Math.sin(t * p.sp + p.ph)));
        if (p.big) {
          const R = 15; const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
          gr.addColorStop(0, `rgba(205,160,255,${0.5 * a})`); gr.addColorStop(1, 'rgba(120,80,255,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
        }
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(x, y, p.s, p.s);
      }
    } else if (zid === 'frost') {
      const haze = ctx.createLinearGradient(0, 0, 0, H);
      haze.addColorStop(0, whiteout ? 'rgba(210,235,255,0.34)' : 'rgba(160,215,255,0.09)'); haze.addColorStop(1, whiteout ? 'rgba(220,240,255,0.2)' : 'rgba(190,230,255,0.035)');
      ctx.fillStyle = haze; ctx.fillRect(0, 0, W, H);
      const count = whiteout ? w.flakes.length : Math.floor(w.flakes.length * 0.66);
      for (let i = 0; i < count; i++) {
        const f = w.flakes[i]; const sp = whiteout ? 1.9 : 1;
        const y = ((f.ny * H + t * f.vy * sp) % (H + 24)) - 12;
        const x = ((f.nx * W + t * f.wind * (whiteout ? 3.2 : 1) + Math.sin(t * f.sw + f.ph) * f.amp) % (W + 20) + W + 20) % (W + 20) - 10;
        ctx.globalAlpha = Math.min(1, f.a * (whiteout ? 1.25 : 1) * (0.65 + 0.35 * Math.sin(t * 1.3 + f.ph)));
        ctx.fillStyle = '#eef8ff'; const s = f.s * (whiteout ? 1.25 : 1);
        ctx.fillRect(x, y, s, s);
        if (s > 2.4) { ctx.globalAlpha *= 0.5; ctx.fillRect(x - s * 0.6, y + s * 0.3, s * 2.2, s * 0.6); }
      }
      if (whiteout) {
        const gr = ctx.createLinearGradient(0, 0, W, 0);
        gr.addColorStop(0, `rgba(225,240,255,${0.1 + 0.05 * Math.sin(t * 2)})`); gr.addColorStop(0.5, 'rgba(225,240,255,0.02)'); gr.addColorStop(1, `rgba(225,240,255,${0.1 + 0.05 * Math.cos(t * 1.7)})`);
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      }
    } else if (zid === 'solstice') {
      const sun = ctx.createLinearGradient(0, 0, W * 0.4, H);
      sun.addColorStop(0, 'rgba(255,205,120,0.11)'); sun.addColorStop(1, 'rgba(255,150,60,0.02)');
      ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const d of w.dust) {
        const y = (((d.ny * H + t * d.vy) % (H + 20)) + H + 20) % (H + 20) - 10;
        const x = ((d.nx * W + t * d.vx + Math.sin(t * 0.7 + d.ph) * d.amp) % (W + 20) + W + 20) % (W + 20) - 10;
        ctx.globalAlpha = d.a * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + d.ph)));
        ctx.fillStyle = d.c; const s = d.s; ctx.fillRect(x, y, s, s);
        ctx.globalAlpha *= 0.35; ctx.fillRect(x - s, y + s * 0.25, s * 3, s * 0.5);
      }
      for (const h2 of w.heat || []) {
        const y = h2.ny * H + Math.sin(t * 0.5 + h2.ph) * 10;
        const x = (((h2.nx * W + t * h2.vx) % (W + 240)) + W + 240) % (W + 240) - 120;
        const gr = ctx.createLinearGradient(x - 120, y, x + 120, y);
        gr.addColorStop(0, 'rgba(255,210,140,0)'); gr.addColorStop(0.5, `rgba(255,220,160,${h2.a})`); gr.addColorStop(1, 'rgba(255,210,140,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(x - 120, y, 240, h2.h);
      }
    } else if (zid === 'gloam') {
      const dusk = ctx.createRadialGradient(W * 0.5, H * 0.45, 60, W * 0.5, H * 0.45, Math.max(W, H) * 0.72);
      dusk.addColorStop(0, 'rgba(120,90,220,0.08)'); dusk.addColorStop(1, 'rgba(20,10,60,0.16)');
      ctx.fillStyle = dusk; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.gloamMotes || []) {
        const y = (((p.ny * H + t * p.vy) % (H + 24)) + H + 24) % (H + 24) - 12;
        const x = ((p.nx * W + Math.sin(t * 0.6 + p.ph) * p.amp + t * p.vx) % (W + 20) + W + 20) % (W + 20) - 10;
        const a = p.a * (0.4 + 0.6 * Math.abs(Math.sin(t * p.sp + p.ph)));
        const R = 7 + p.s * 3.4; const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, rgba(p.c, 0.5 * a)); gr.addColorStop(1, rgba(p.c, 0));
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
      }
    } else if (zid === 'shore') {
      const sea = ctx.createLinearGradient(0, 0, 0, H);
      sea.addColorStop(0, 'rgba(140,235,255,0.07)'); sea.addColorStop(1, 'rgba(80,170,220,0.03)');
      ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.spray || []) {
        const y = (((p.ny * H + t * p.vy) % (H + 24)) + H + 24) % (H + 24) - 12;
        const x = ((p.nx * W + t * p.vx + Math.sin(t * 0.8 + p.ph) * p.amp) % (W + 20) + W + 20) % (W + 20) - 10;
        ctx.globalAlpha = p.a * (0.45 + 0.55 * Math.sin(t * 1.4 + p.ph));
        ctx.fillStyle = p.c; const s = p.s; ctx.fillRect(x, y, s, s);
        ctx.globalAlpha *= 0.35; ctx.fillRect(x - s, y + s * 0.3, s * 3, s * 0.5);
      }
    } else if (zid === 'emberleaf') {
      // golden hour light and slow falling leaves
      const warm = ctx.createRadialGradient(W * 0.24, H * 0.1, 30, W * 0.24, H * 0.1, Math.max(W, H) * 0.95);
      warm.addColorStop(0, 'rgba(255,176,96,0.20)'); warm.addColorStop(0.45, 'rgba(255,140,70,0.07)'); warm.addColorStop(1, 'rgba(120,40,20,0)');
      ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
      const low = ctx.createLinearGradient(0, H, 0, H * 0.55);
      low.addColorStop(0, 'rgba(255,110,50,0.10)'); low.addColorStop(1, 'rgba(255,110,50,0)');
      ctx.fillStyle = low; ctx.fillRect(0, 0, W, H);
      for (const p of w.leaves || []) {
        const y = ((p.ny * H + t * p.vy) % (H + 30)) - 15;
        const x = ((p.nx * W + t * p.vx + Math.sin(t * p.sw + p.ph) * p.amp) % (W + 30) + W + 30) % (W + 30) - 15;
        const flip = 0.45 + 0.55 * Math.abs(Math.sin(t * p.spin + p.ph));
        ctx.globalAlpha = p.a; ctx.fillStyle = p.c;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * p.spin * 0.6 + p.ph) * 0.9); ctx.fillRect(-p.s * 0.75, -p.s * 0.4 * flip, p.s * 1.5, p.s * 0.8 * flip); ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.spores || []) {
        const [x, y] = drift(p, 0.8, 1);
        const a = p.a * (0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + p.ph)));
        ctx.globalAlpha = a; ctx.fillStyle = '#ffb65c';
        const s = p.s * 0.8; ctx.fillRect(x, y, s, s); ctx.globalAlpha = a * 0.3; ctx.fillRect(x - s, y - s * 0.3, s * 3, s * 0.5);
      }
    } else if (zid === 'prism') {
      // drifting rainbow bands and sparkling glints
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const y0 = H * (0.15 + i * 0.22) + Math.sin(t * 0.35 + i * 1.7) * 26;
        const gr = ctx.createLinearGradient(0, y0 - 90, W, y0 + 90);
        const ph = i * 2.1 + t * 0.12;
        gr.addColorStop(0, 'rgba(255,155,230,0)');
        gr.addColorStop(0.25, `rgba(255,155,230,${0.035 + 0.02 * Math.sin(t * 0.8 + ph)})`);
        gr.addColorStop(0.5, `rgba(140,230,255,${0.04 + 0.02 * Math.cos(t * 0.7 + ph)})`);
        gr.addColorStop(0.75, `rgba(255,224,138,${0.035 + 0.02 * Math.sin(t * 0.9 + ph)})`);
        gr.addColorStop(1, 'rgba(200,160,255,0)');
        ctx.fillStyle = gr; ctx.fillRect(0, y0 - 90, W, 180);
      }
      for (const p of w.glints || []) {
        const y = (((p.ny * H + t * p.vy) % (H + 24)) + H + 24) % (H + 24) - 12;
        const x = ((p.nx * W + t * p.vx + Math.sin(t * 0.7 + p.ph) * p.amp) % (W + 20) + W + 20) % (W + 20) - 10;
        const a = p.a * Math.pow(0.5 + 0.5 * Math.sin(t * p.sp * 2.2 + p.ph), 2);
        if (a < 0.03) continue;
        if (p.big) {
          const R = 7 + p.s * 3; const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
          gr.addColorStop(0, rgba(p.c, 0.55 * a)); gr.addColorStop(1, rgba(p.c, 0)); ctx.globalAlpha = 1; ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
          ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(x - p.s * 2.4, y); ctx.lineTo(x + p.s * 2.4, y); ctx.moveTo(x, y - p.s * 2.4); ctx.lineTo(x, y + p.s * 2.4); ctx.stroke();
        }
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
      }
    } else if (zid === 'bonereach') {
      // cold moonlit pallor with rising grave dust
      const pale = ctx.createLinearGradient(0, 0, 0, H);
      pale.addColorStop(0, 'rgba(190,200,255,0.07)'); pale.addColorStop(0.6, 'rgba(150,150,220,0.02)'); pale.addColorStop(1, 'rgba(110,90,190,0.12)');
      ctx.fillStyle = pale; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.bonedust || []) {
        const y = (((p.ny * H + t * p.vy) % (H + 24)) + H + 24) % (H + 24) - 12;
        const x = ((p.nx * W + Math.sin(t * 0.5 + p.ph) * p.amp + t * p.vx) % (W + 20) + W + 20) % (W + 20) - 10;
        const a = p.a * (0.4 + 0.6 * Math.abs(Math.sin(t * p.sp + p.ph)));
        if (p.big) {
          const R = 12 + p.s * 2; const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
          gr.addColorStop(0, rgba(p.c, 0.42 * a)); gr.addColorStop(1, rgba(p.c, 0)); ctx.globalAlpha = 1; ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
        }
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(x, y, p.s, p.s);
        ctx.globalAlpha = a * 0.3; ctx.fillRect(x - p.s, y + p.s * 0.2, p.s * 3, p.s * 0.5);
      }
    } else if (zid === 'thornmoor') {
      // violet dusk, drifting petals and wandering fireflies
      const dusk = ctx.createRadialGradient(W * 0.5, H * 0.5, 60, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      dusk.addColorStop(0, 'rgba(210,120,230,0.05)'); dusk.addColorStop(1, 'rgba(50,14,80,0.2)');
      ctx.fillStyle = dusk; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      for (const m of w.mist || []) {
        const x = (((m.nx * W + t * m.vx * 0.6) % (W + 300)) + W + 300) % (W + 300) - 150;
        const y = m.ny * H + Math.sin(t * 0.3 + m.ph) * 14;
        const gr = ctx.createLinearGradient(x - 150, y, x + 150, y);
        gr.addColorStop(0, 'rgba(215,150,235,0)'); gr.addColorStop(0.5, `rgba(215,150,235,${m.a * 0.9})`); gr.addColorStop(1, 'rgba(215,150,235,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - 150, y, 300, m.h);
      }
      for (const p of w.petals || []) {
        const y = ((p.ny * H + t * p.vy) % (H + 24)) - 12;
        const x = ((p.nx * W + t * p.vx + Math.sin(t * p.sw + p.ph) * p.amp) % (W + 24) + W + 24) % (W + 24) - 12;
        ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t * 1.1 + p.ph)); ctx.fillStyle = p.c;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.9 + p.ph); ctx.fillRect(-p.s, -p.s * 0.45, p.s * 2, p.s * 0.9); ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.fireflies || []) {
        const y = (((p.ny * H + t * p.vy) % (H + 24)) + H + 24) % (H + 24) - 12;
        const x = ((p.nx * W + Math.sin(t * 0.45 + p.ph) * p.amp + t * p.vx) % (W + 20) + W + 20) % (W + 20) - 10;
        const a = p.a * (0.25 + 0.75 * Math.pow(Math.abs(Math.sin(t * p.sp + p.ph)), 2));
        const R = 5 + p.s * 2.6; const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, rgba(p.c, 0.55 * a)); gr.addColorStop(1, rgba(p.c, 0)); ctx.globalAlpha = 1; ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
      }
    } else if (zid === 'galewatch') {
      // slate storm light, long wind streaks and driving rain
      const gloom = ctx.createLinearGradient(0, 0, 0, H);
      gloom.addColorStop(0, 'rgba(70,90,140,0.20)'); gloom.addColorStop(1, 'rgba(20,30,60,0.10)');
      ctx.fillStyle = gloom; ctx.fillRect(0, 0, W, H);
      const flash = Math.max(0, Math.sin(t * 0.37) * Math.sin(t * 1.91 + 1.3));
      ctx.globalCompositeOperation = 'lighter';
      if (flash > 0.86) { ctx.globalAlpha = 1; ctx.fillStyle = `rgba(200,225,255,${(flash - 0.86) * 1.1})`; ctx.fillRect(0, 0, W, H); }
      for (const p of w.gales || []) {
        const x = ((((p.nx * (W + 160) + t * p.vx) % (W + 160)) + W + 160) % (W + 160)) - 80;
        const y = p.y * H + Math.sin(t * 0.6 + p.ph) * p.amp;
        ctx.globalAlpha = p.a * (0.5 + 0.5 * Math.sin(t * 1.5 + p.ph));
        ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.len, y + p.len * 0.12); ctx.stroke();
      }
      for (const p of w.rain || []) {
        const y = ((((p.ny * (H + 40) + t * p.vy) % (H + 40)) + H + 40) % (H + 40)) - 20;
        const x = ((((p.nx * (W + 120) + t * p.vx) % (W + 120)) + W + 120) % (W + 120)) - 60;
        ctx.globalAlpha = p.a; ctx.strokeStyle = '#bfe2ff'; ctx.lineWidth = p.s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.len * 0.3, y + p.len); ctx.stroke();
      }
    } else if (zid === 'whisperfen') {
      // pale green fen haze, slow fog banks, light drizzle and drifting bog lights
      const haze = ctx.createLinearGradient(0, 0, 0, H);
      haze.addColorStop(0, 'rgba(150,205,180,0.10)'); haze.addColorStop(1, 'rgba(30,60,55,0.12)');
      ctx.fillStyle = haze; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      for (const m of w.mist || []) {
        const x = (((m.nx * W + t * m.vx * 0.5) % (W + 420)) + W + 420) % (W + 420) - 210;
        const y = m.ny * H + Math.sin(t * 0.24 + m.ph) * 18;
        const gr = ctx.createLinearGradient(x - 210, y, x + 210, y);
        gr.addColorStop(0, 'rgba(200,235,220,0)'); gr.addColorStop(0.5, `rgba(200,238,222,${m.a * 1.5})`); gr.addColorStop(1, 'rgba(200,235,220,0)');
        ctx.fillStyle = gr; ctx.fillRect(x - 210, y, 420, m.h * 1.5);
      }
      for (const p of w.drizzle || []) {
        const y = ((((p.ny * (H + 30) + t * p.vy) % (H + 30)) + H + 30) % (H + 30)) - 15;
        const x = ((((p.nx * (W + 80) + t * p.vx) % (W + 80)) + W + 80) % (W + 80)) - 40;
        ctx.globalAlpha = p.a; ctx.strokeStyle = '#d6efe6'; ctx.lineWidth = p.s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.len * 0.2, y + p.len); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of w.boglights || []) {
        const y = ((((p.ny * H + t * p.vy) % (H + 24)) + H + 24) % (H + 24)) - 12;
        const x = ((p.nx * W + Math.sin(t * 0.5 + p.ph) * p.amp + t * p.vx) % (W + 20) + W + 20) % (W + 20) - 10;
        const a = p.a * (0.3 + 0.7 * Math.pow(Math.abs(Math.sin(t * p.sp + p.ph)), 2));
        const R = 7 + p.s * 3; const gr = ctx.createRadialGradient(x, y, 0, x, y, R);
        gr.addColorStop(0, rgba(p.c, 0.5 * a)); gr.addColorStop(1, rgba(p.c, 0)); ctx.globalAlpha = 1; ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(x, y, R, 0, 6.29); ctx.fill();
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
      }
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ event quest entities
  drawEventGround(ctx, state, t) {
    if (!state.joined || !state.events) return;
    const z = this.zoom;
    for (const ev of state.events) {
      const sp = this.worldToScreen(ev.x, ev.y);
      if (ev.t === 'ring') {
        const col = ev.c || '#ffd36e'; const R = ev.rad * 45.255 * z;
        const on = ev.kind === 'hold' ? !!ev.on : true;
        ctx.save();
        ctx.globalAlpha = on ? 0.82 : 0.45; ctx.strokeStyle = col; ctx.lineWidth = (ev.kind === 'hold' ? 2.8 : 2) * z;
        ctx.setLineDash(ev.kind === 'chase' ? [10 * z, 8 * z] : ev.kind === 'goal' ? [6 * z, 6 * z] : []); ctx.lineDashOffset = -t * 24 * z;
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y, R, R * 0.5, 0, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
        const gr = ctx.createRadialGradient(sp.x, sp.y, R * 0.2, sp.x, sp.y, R);
        gr.addColorStop(0, rgba(col, 0.02)); gr.addColorStop(0.82, rgba(col, 0.05)); gr.addColorStop(1, rgba(col, on ? 0.14 : 0.07));
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, R, R * 0.5, 0, 0, 6.29); ctx.fill();
        if (ev.kind === 'hold' && ev.on && ev.tmr > 0) {
          ctx.globalAlpha = 0.95; ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4.2 * z; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.ellipse(sp.x, sp.y, R + 5 * z, (R + 5 * z) * 0.5, 0, -Math.PI / 2, -Math.PI / 2 + 6.2832 * Math.max(0.002, Math.min(0.998, ev.tmr))); ctx.stroke();
        }
        if (ev.n) this.drawLabel(ctx, ev.n, sp.x, sp.y - R * 0.5 - 8 * z, col, 11.5, 700);
        ctx.restore();
      } else if (ev.t === 'mark') {
        const col = ev.c || '#ffe08a';
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pulse = 1 + 0.1 * Math.sin(t * 3.2);
        this.drawRing(ctx, sp.x, sp.y, 42 * z * pulse, col, 0.7, 2.2 * z);
        this.drawRing(ctx, sp.x, sp.y, 30 * z * pulse, '#ffffff', 0.35, 1.4 * z);
        const g = ctx.createLinearGradient(sp.x - 16 * z, 0, sp.x + 16 * z, 0);
        g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(col, 0.42)); g.addColorStop(1, rgba(col, 0));
        ctx.globalAlpha = 0.8; ctx.fillStyle = g; ctx.fillRect(sp.x - 16 * z, sp.y - 150 * z, 32 * z, 150 * z);
        ctx.restore();
        ctx.save(); ctx.translate(sp.x, sp.y - 122 * z + Math.sin(t * 2.6) * 5 * z); ctx.rotate(Math.PI / 4);
        ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.fillStyle = col; ctx.fillRect(-5.5, -5.5, 11, 11);
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.4; ctx.strokeRect(-5.5, -5.5, 11, 11); ctx.restore();
        this.drawLabel(ctx, ev.n || '', sp.x, sp.y - 142 * z, '#fff2cf', 12, 700);
        this.screenPos.set('ev|' + (ev.o || '') + '|' + ev.q + '|mark|' + ev.x + ',' + ev.y, { sx: sp.x, sy: sp.y, top: sp.y - 142 * z, w: 30 * z, h: 130 * z, ev });
      }
    }
  }

  drawEventProp(ctx, ev, sp, t, state) {
    const z = this.zoom, col = ev.c || '#ffd36e';
    const img = this.assets.props.get(ev.k); const sc = (ev.s || 1) * z; const lit = !!ev.lit;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.55 + 0.25 * Math.sin(t * 2.3 + sp.x * 0.01);
    const R = (lit ? 62 : 46) * z;
    const gr = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, R);
    gr.addColorStop(0, rgba(col, lit ? 0.5 : 0.3 * pulse)); gr.addColorStop(0.5, rgba(col, lit ? 0.18 : 0.1 * pulse)); gr.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, R, R * 0.45, 0, 0, 6.29); ctx.fill();
    ctx.restore();
    this.drawShadowEllipse(ctx, sp.x, sp.y + 2 * z, 20 * sc, 7.5 * sc, 0.28);
    let drawH = 62 * z;
    if (img) {
      const w = img.width * sc, hh = img.height * sc, top = sp.y - (img.height - 4) * sc;
      drawH = hh;
      ctx.save();
      if (lit) { ctx.shadowColor = col; ctx.shadowBlur = 16 * z; }
      ctx.drawImage(img, sp.x - w / 2, top, w, hh);
      ctx.restore();
      if (lit) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const beamH = 120 * z; const g = ctx.createLinearGradient(0, sp.y - beamH, 0, sp.y);
        g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.6, rgba(col, 0.2)); g.addColorStop(1, rgba(col, 0.34));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sp.x - 9 * z, sp.y); ctx.lineTo(sp.x - 4 * z, sp.y - beamH); ctx.lineTo(sp.x + 4 * z, sp.y - beamH); ctx.lineTo(sp.x + 9 * z, sp.y); ctx.closePath(); ctx.fill();
        for (let i = 0; i < 5; i++) {
          const ph = (t * 0.55 + i * 0.2 + sp.x * 0.01) % 1;
          const sx = sp.x + Math.sin(t * 1.7 + i * 2.1) * 14 * z, sy = sp.y - 12 * z - ph * 92 * z;
          ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.9; ctx.fillStyle = '#ffffff';
          const s = (2 + (i % 2)) * z; ctx.fillRect(sx - s / 2, sy - s / 2, s, s);
        }
        ctx.restore();
      }
    }
    const capY = sp.y - Math.max(70 * z, drawH * 0.88);
    if (ev.i) {
      const my = capY - 14 * z + Math.sin(t * 2.8 + sp.x * 0.02) * 4 * z;
      ctx.save(); ctx.translate(sp.x, my); ctx.globalAlpha = 0.9 + 0.1 * Math.sin(t * 5);
      ctx.shadowColor = lit ? '#8dffd2' : '#ffd36e'; ctx.shadowBlur = 10; ctx.fillStyle = lit ? '#9fffd0' : '#ffd36e';
      ctx.beginPath(); ctx.moveTo(0, 7 * z); ctx.lineTo(-8 * z, -6 * z); ctx.lineTo(0, -1.5 * z); ctx.lineTo(8 * z, -6 * z); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    this.drawLabel(ctx, ev.n || '', sp.x, capY - 26 * z, lit ? '#c9ffe6' : '#fff2cf', 12, 700);
    this.screenPos.set('ev|' + (ev.o || '') + '|' + ev.q + '|' + (ev.r || '') + '|' + ev.x + ',' + ev.y, { sx: sp.x, sy: sp.y, top: sp.y - Math.max(84 * z, drawH), w: 36 * z, h: Math.max(84 * z, drawH), ev });
  }

  drawEventSpirit(ctx, ev, sp, t, state) {
    const z = this.zoom, def = G.MONSTERS[ev.k], col = ev.c || '#9fe8ff';
    const img = this.assets.monsters, colIdx = Math.max(0, G.MONSTER_ORDER.indexOf(ev.k));
    const sc = (ev.s || 0.8) * (def ? (def.scale || 1) : 1) * z;
    const bob = Math.sin(t * 2.6 + sp.x * 0.05) * 6 * z;
    const anchor = (MONSTER_ANCHORS[ev.k] ?? 85) * sc;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(sp.x, sp.y, 2, sp.x, sp.y, 46 * z);
    gr.addColorStop(0, rgba(col, 0.42)); gr.addColorStop(0.55, rgba(col, 0.16)); gr.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 46 * z, 21 * z, 0, 0, 6.29); ctx.fill();
    ctx.restore();
    this.drawShadowEllipse(ctx, sp.x, sp.y + 2 * z, 20 * sc, 7.5 * sc, 0.26);
    if (img && colIdx >= 0) {
      const w = 100 * sc, h = 100 * sc, fr = 1 + (Math.floor(t * 5 + sp.x) % 2);
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 14 * z;
      ctx.drawImage(img, colIdx * 100, fr * 100, 100, 100, sp.x - w / 2, sp.y - anchor + 8 * z + bob, w, h);
      ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.8 + i * 0.22 + sp.x * 0.03) % 1;
      const px = sp.x + Math.sin(t * 2 + i * 1.9) * 18 * z, py = sp.y - 8 * z - (1 - ph) * 62 * z;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8; ctx.fillStyle = col; const s = 2.4 * z; ctx.fillRect(px - s / 2, py - s / 2, s, s);
    }
    ctx.restore();
    const topY = sp.y - anchor + bob - 2 * z;
    this.drawLabel(ctx, ev.n || '', sp.x, topY - 12 * z, '#e8fbff', 12, 700);
    if (ev.i) {
      const my = topY - 30 * z + Math.sin(t * 2.8 + sp.x * 0.02) * 4 * z;
      ctx.save(); ctx.translate(sp.x, my); ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillStyle = '#ffe08a';
      ctx.beginPath(); ctx.moveTo(0, 7 * z); ctx.lineTo(-8 * z, -6 * z); ctx.lineTo(0, -1.5 * z); ctx.lineTo(8 * z, -6 * z); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    this.screenPos.set('ev|' + (ev.o || '') + '|' + ev.q + '|' + (ev.r || '') + '|spirit', { sx: sp.x, sy: sp.y, top: topY - 30 * z, w: 34 * z, h: 86 * z, ev });
  }

  // Side activity spots: fishing ripples, glowing forage patches and tide chests.
  drawSpot(ctx, ev, sp, t, state) {
    const z = this.zoom, x = sp.x, y = sp.y;
    const meP = state.joined && state.me && state.players ? state.players.get(state.me.id) : null;
    const near = !!meP && Math.hypot(meP.rx - ev.x, meP.ry - ev.y) < 5.5;
    const hover = state.hoverEv === ev;
    const col = ev.c || '#8fe6ff';
    let topY = y - 40 * z;
    if (ev.k === 'fish') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const ph = (t * 0.42 + i * 0.5 + ev.x * 0.07) % 1;
        ctx.globalAlpha = (1 - ph) * 0.55; ctx.strokeStyle = '#c8f0ff'; ctx.lineWidth = 1.6 * z;
        ctx.beginPath(); ctx.ellipse(x, y, (9 + ph * 26) * z, (4.5 + ph * 13) * z, 0, 0, 6.29); ctx.stroke();
      }
      const gr = ctx.createRadialGradient(x, y - 2 * z, 1, x, y - 2 * z, 28 * z);
      gr.addColorStop(0, 'rgba(130,225,255,0.34)'); gr.addColorStop(1, 'rgba(60,160,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y - 2 * z, 28 * z, 13 * z, 0, 0, 6.29); ctx.fill();
      const gl = 0.55 + 0.4 * Math.sin(t * 2.6 + ev.x * 0.7);
      ctx.globalAlpha = gl; ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 2.2 * z, y - 8 * z, 4.4 * z, 2 * z); ctx.fillRect(x - 1.2 * z, y - 10 * z, 2.4 * z, 6 * z);
      ctx.restore();
      topY = y - 30 * z;
    } else if (ev.k === 'forage') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = 0.24 + 0.12 * Math.sin(t * 2.4 + ev.x);
      const gr = ctx.createRadialGradient(x, y, 2 * z, x, y, 34 * z);
      gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, 34 * z, 16 * z, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      this.drawShadowEllipse(ctx, x, y + 1 * z, 12 * z, 4.5 * z, 0.26);
      ctx.save();
      ctx.strokeStyle = '#c9f7ff'; ctx.lineWidth = 2.2 * z; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2 * z, y - 16 * z); ctx.moveTo(x, y); ctx.lineTo(x + 3 * z, y - 12 * z); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x - 2 * z, y - 19 * z, 8 * z, 5 * z, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.ellipse(x - 4 * z, y - 21 * z, 3 * z, 1.6 * z, 0, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x + 4 * z, y - 14 * z, 5.5 * z, 3.6 * z, 0.3, 0, 6.29); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.7 + i * 0.25 + ev.x * 0.1) % 1;
        ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.8; ctx.fillStyle = '#ffffff';
        const s = 2 * z; ctx.fillRect(x + Math.sin(i * 2.1 + t) * 13 * z, y - 8 * z - (1 - ph) * 30 * z, s, s);
      }
      ctx.restore();
      topY = y - 42 * z;
    } else if (ev.k === 'dig') {
      // relic mound: a fresh earth mound with a small spade stuck in it
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = 0.22 + 0.1 * Math.sin(t * 2.0 + ev.x);
      const gr = ctx.createRadialGradient(x, y, 2 * z, x, y, 32 * z);
      gr.addColorStop(0, rgba('#ffd38a', a)); gr.addColorStop(1, rgba('#ffd38a', 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, 32 * z, 15 * z, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      this.drawShadowEllipse(ctx, x, y + 1 * z, 15 * z, 5.5 * z, 0.28);
      ctx.save();
      ctx.fillStyle = '#6b4d2e'; ctx.beginPath(); ctx.ellipse(x, y - 3 * z, 14 * z, 8 * z, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#8a653c'; ctx.beginPath(); ctx.ellipse(x - 2 * z, y - 4 * z, 9 * z, 5 * z, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#d9c08a'; ctx.lineWidth = 2.2 * z; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + 7 * z, y - 2 * z); ctx.lineTo(x + 13 * z, y - 20 * z); ctx.stroke();
      ctx.fillStyle = '#ffd38a'; ctx.beginPath(); ctx.moveTo(x + 13 * z, y - 24 * z); ctx.lineTo(x + 21 * z, y - 18 * z); ctx.lineTo(x + 12 * z, y - 15 * z); ctx.closePath(); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      const tw = 0.5 + 0.5 * Math.sin(t * 3.0 + ev.x * 1.3);
      ctx.globalAlpha = tw; ctx.fillStyle = '#fff3c4';
      ctx.fillRect(x - 7 * z, y - 12 * z, 2.4 * z, 2.4 * z); ctx.fillRect(x + 2 * z, y - 8 * z, 2 * z, 2 * z);
      ctx.restore();
      topY = y - 38 * z;
    } else if (ev.k === 'shrine') {
      // zone shrine: a small stone pillar with a floating crystal
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = 0.24 + 0.12 * Math.sin(t * 1.8 + ev.x);
      const gr = ctx.createRadialGradient(x, y - 8 * z, 2 * z, x, y - 8 * z, 38 * z);
      gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y - 4 * z, 38 * z, 18 * z, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      this.drawShadowEllipse(ctx, x, y + 1 * z, 16 * z, 5.5 * z, 0.3);
      ctx.save();
      ctx.fillStyle = '#4b4f68'; ctx.fillRect(x - 12 * z, y - 8 * z, 24 * z, 8 * z);
      ctx.fillStyle = '#646a8a'; ctx.fillRect(x - 8 * z, y - 24 * z, 16 * z, 17 * z);
      ctx.fillStyle = '#7d84a8'; ctx.fillRect(x - 5 * z, y - 30 * z, 10 * z, 7 * z);
      ctx.strokeStyle = 'rgba(12,8,20,0.7)'; ctx.lineWidth = 1.4 * z; ctx.strokeRect(x - 8 * z, y - 24 * z, 16 * z, 17 * z);
      const bob = Math.sin(t * 2 + ev.x) * 2.2 * z;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = col; ctx.globalAlpha = 0.95;
      ctx.beginPath(); ctx.moveTo(x, y - 44 * z + bob); ctx.lineTo(x + 6 * z, y - 36 * z + bob); ctx.lineTo(x, y - 28 * z + bob); ctx.lineTo(x - 6 * z, y - 36 * z + bob); ctx.closePath(); ctx.fill();
      ctx.restore();
      topY = y - 52 * z;
    } else {
      // tide chest
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = 0.26 + 0.12 * Math.sin(t * 2.2 + ev.x);
      const gr = ctx.createRadialGradient(x, y - 4 * z, 2 * z, x, y - 4 * z, 36 * z);
      gr.addColorStop(0, rgba('#ffd36e', a)); gr.addColorStop(1, rgba('#ffd36e', 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(x, y, 36 * z, 16 * z, 0, 0, 6.29); ctx.fill();
      ctx.restore();
      this.drawShadowEllipse(ctx, x, y + 1 * z, 17 * z, 6 * z, 0.3);
      ctx.save();
      const w = 26 * z, h = 16 * z, lid = 8 * z;
      ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - w / 2, y - h, w, h);
      ctx.fillStyle = '#7a5028'; ctx.fillRect(x - w / 2, y - h - lid, w, lid + 2 * z);
      ctx.fillStyle = '#ffd36e'; ctx.fillRect(x - w / 2, y - h - 1.5 * z, w, 2.6 * z); ctx.fillRect(x - 2.4 * z, y - h - lid, 4.8 * z, lid + h * 0.6);
      ctx.fillStyle = '#8fe6ff'; ctx.fillRect(x - 3.2 * z, y - h + lid * 0.2, 6.4 * z, 5 * z);
      ctx.strokeStyle = 'rgba(12,8,20,0.75)'; ctx.lineWidth = 1.4 * z; ctx.strokeRect(x - w / 2, y - h - lid, w, h + lid);
      ctx.globalCompositeOperation = 'lighter';
      const tw = 0.5 + 0.5 * Math.sin(t * 3.4 + ev.x * 1.7);
      ctx.globalAlpha = tw; ctx.fillStyle = '#fff3c4';
      ctx.fillRect(x + 12 * z, y - h - lid - 8 * z, 2.4 * z, 2.4 * z);
      ctx.restore();
      topY = y - 44 * z;
    }
    if (near || hover) {
      const label = ev.k === 'fish' ? 'Fishing spot' : (ev.k === 'chest' ? 'Tide Chest' : (ev.n || 'Gather'));
      this.drawLabel(ctx, label, x, topY, (near || hover) ? '#fff2cf' : '#dcebff', 11.5, 700);
    }
    this.screenPos.set('ev||spot|' + ev.r + '|' + ev.x + ',' + ev.y, { sx: x, sy: y, top: topY - 10 * z, w: 30 * z, h: 50 * z, ev });
  }

  drawRing(ctx, sx, sy, rPx, color, alpha, width = 3, ratio = 0.5) {
    ctx.save(); ctx.translate(sx, sy); ctx.scale(1, ratio);
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width / ratio;
    ctx.beginPath(); ctx.arc(0, 0, rPx, 0, 6.2832); ctx.stroke(); ctx.restore();
  }

  drawGroundDecals(ctx, state, t) {
    const z = this.zoom;
    // local aura ring
    if (state.joined && state.me && state.players) {
      const p = state.players.get(state.me.id);
      if (p) {
        const sp = this.worldToScreen(p.rx, p.ry);
        const col = state.me.color || '#6fe6ff';
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 3);
        ctx.strokeStyle = col; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 2, 27 * z, 11.5 * z, 0, 0, 6.29); ctx.stroke();
        ctx.globalAlpha = 0.25; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 2, 32 * z + 2 * Math.sin(t * 2), 13.5 * z + Math.sin(t * 2), 0, 0, 6.29); ctx.stroke();
        ctx.restore();
        const zid = G.zoneAt(p.rx, p.ry);
        if (zid === 'chasm' || zid === 'gloam' || zid === 'bonereach') {
          // a soft light around the hero so the dark biomes stay readable
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          const R = 150 * z; const gr = ctx.createRadialGradient(sp.x, sp.y, 6 * z, sp.x, sp.y, R);
          const tint = zid === 'bonereach' ? '190,205,255' : zid === 'gloam' ? '200,160,255' : '170,140,255';
          gr.addColorStop(0, `rgba(${tint},0.15)`); gr.addColorStop(0.5, `rgba(${tint},0.06)`); gr.addColorStop(1, `rgba(${tint},0)`);
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sp.x, sp.y - 6 * z, R, R * 0.6, 0, 0, 6.29); ctx.fill(); ctx.restore();
        }
      }
    }
    // target + hover rings
    if (state.joined && state.monsters) {
      const ring = (id, color, solid) => {
        const m = state.monsters.get(id); if (!m) return;
        const sp = this.worldToScreen(m.rx, m.ry);
        const def = G.MONSTERS[m.k] || {}; const size = (def.boss ? 60 : 24) * (def.scale || 1) * (m.e && !def.boss ? G.ELITE.scaleMult : 1) * z;
        const rx = size, ry = size * 0.42;
        ctx.save(); ctx.translate(sp.x, sp.y + 2);
        ctx.strokeStyle = color; ctx.lineWidth = solid ? 2.4 : 1.6; ctx.globalAlpha = 0.9;
        ctx.beginPath(); ctx.ellipse(0, 0, rx + Math.sin(t * 4) * 1.5 * z, ry + Math.sin(t * 4) * 0.7 * z, 0, 0, 6.29); ctx.stroke();
        if (solid) {
          ctx.lineWidth = 2.6; ctx.globalAlpha = 0.85;
          for (let i = 0; i < 4; i++) {
            const a = i * 1.5708 + t * 0.9;
            const cx = Math.cos(a) * (rx + 6 * z), cy = Math.sin(a) * (ry + 3 * z);
            ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 5 * z, cy - Math.sin(a) * 2.2 * z); ctx.lineTo(cx, cy); ctx.stroke();
          }
        }
        ctx.restore();
      };
      if (state.targetId) ring(state.targetId, '#ff7387', true);
      if (state.hoverId && state.hoverId !== state.targetId) ring(state.hoverId, '#ffffff', false);
    }
  }

  drawShadowEllipse(ctx, sx, sy, rx, ry, alpha = 0.32) {
    ctx.save();
    const gr = ctx.createRadialGradient(sx, sy, rx * 0.15, sx, sy, rx);
    gr.addColorStop(0, `rgba(0,0,0,${alpha})`); gr.addColorStop(0.62, `rgba(0,0,0,${alpha * 0.72})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, 0, 0, 6.29); ctx.fill(); ctx.restore();
  }

  drawLabel(ctx, text, sx, y, color, size = 12, weight = 700, sub = null, subColor = '#a5b7d9') {
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
    ctx.font = `${weight} ${size}px "Chakra Petch", sans-serif`;
    ctx.strokeStyle = 'rgba(2,4,11,0.88)'; ctx.lineWidth = Math.max(3, size * 0.3);
    ctx.strokeText(text, sx, y); ctx.fillStyle = color; ctx.fillText(text, sx, y);
    if (sub) {
      ctx.font = `600 ${Math.max(8.5, size - 2.5)}px "Chakra Petch", sans-serif`;
      ctx.lineWidth = 2.6; ctx.strokeText(sub, sx, y + size + 1); ctx.fillStyle = subColor; ctx.fillText(sub, sx, y + size + 1);
    }
    ctx.restore();
  }

  drawHpBar(ctx, sx, y, w, pct, color = '#ff5a76', shieldPct = 0) {
    const h = 5;
    ctx.save();
    ctx.fillStyle = 'rgba(4,6,14,0.85)'; ctx.fillRect(sx - w / 2 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(sx - w / 2, y, w, h);
    ctx.fillStyle = color; ctx.fillRect(sx - w / 2, y, w * clamp(pct, 0, 1), h);
    if (shieldPct > 0) { ctx.fillStyle = '#8fd8ff'; ctx.fillRect(sx - w / 2, y, w * clamp(shieldPct, 0, 1), 2); }
    ctx.restore();
  }

  drawProp(ctx, p, sp) {
    const img = this.assets.props.get(p.key); if (!img) return;
    const z = this.zoom, sc = (p.scale || 1) * z;
    const w = img.width * sc, h = img.height * sc;
    ctx.drawImage(img, sp.x - w / 2, sp.y - (img.height - 4) * sc, w, h);
  }

  drawNpc(ctx, n, sp, t, state) {
    const z = this.zoom, img = this.assets.heroes;
    const bob = Math.sin(t * 1.6 + n.x) * 1.5 * z;
    this.drawShadowEllipse(ctx, sp.x, sp.y + 2 * z, 25 * z, 9.5 * z, 0.34);
    const w = 100 * z, h = 100 * z, anchor = HERO_ANCHOR * z;
    ctx.drawImage(img, n.form * 100, 0, 100, 100, sp.x - w / 2, sp.y - anchor - bob, w, h);
    // glow ring
    ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 2 + n.x);
    ctx.strokeStyle = n.color || '#ffd77a'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 2, 29 * z, 12 * z, 0, 0, 6.29); ctx.stroke(); ctx.restore();
    const topY = sp.y - 86 * z;
    // marker: quest badge (! available, ? turn in, ... in progress) or the NPC crest
    const my = topY - 24 + Math.sin(t * 2.4 + n.x) * 4;
    const qs = state && state.me && state.joined ? Q.npcQuestState(n.id, state.me) : null;
    if (qs) {
      const kind = qs.kind;
      const qcol = kind === 'turnin' ? '#fff0b8' : kind === 'available' ? '#ffd24a' : '#9fc8ff';
      const glyph = kind === 'turnin' ? '?' : kind === 'available' ? '!' : '…';
      const pulse = 1 + 0.08 * Math.sin(t * 4 + n.x);
      ctx.save(); ctx.translate(sp.x, my);
      ctx.globalCompositeOperation = 'lighter';
      const gg = ctx.createRadialGradient(0, 0, 1, 0, 0, 24 * z * pulse);
      gg.addColorStop(0, rgba(qcol, 0.55)); gg.addColorStop(1, rgba(qcol, 0));
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, 24 * z * pulse, 0, 6.29); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      if (kind !== 'active') {
        ctx.rotate(Math.PI / 4); ctx.shadowColor = qcol; ctx.shadowBlur = 14;
        const s = 11 * pulse; ctx.fillStyle = qcol; ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.4; ctx.strokeRect(-s / 2, -s / 2, s, s);
        ctx.rotate(-Math.PI / 4);
      } else {
        ctx.fillStyle = 'rgba(8,14,30,0.88)'; ctx.strokeStyle = qcol; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 10 * z, 0, 6.29); ctx.fill(); ctx.stroke();
      }
      ctx.shadowBlur = 0; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(16 * z)}px "Cinzel", Georgia, serif`;
      ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,10,22,0.95)';
      ctx.strokeText(glyph, 0, 0.5 * z); ctx.fillStyle = kind === 'active' ? '#d6e8ff' : '#2a1a04'; ctx.fillText(glyph, 0, 0.5 * z);
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(sp.x, my); ctx.rotate(Math.PI / 4);
      ctx.shadowColor = n.color || '#ffd77a'; ctx.shadowBlur = 12;
      ctx.fillStyle = n.color || '#ffd77a'; ctx.fillRect(-5.2, -5.2, 10.4, 10.4);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.3; ctx.strokeRect(-5.2, -5.2, 10.4, 10.4);
      ctx.restore();
    }
    this.drawLabel(ctx, n.name, sp.x, topY - 2, n.color || '#ffe0a0', 12.5, 700, n.title, '#a9b9d8');
    this.screenPos.set('npc' + n.id, { sx: sp.x, sy: sp.y, top: topY - 22, w: 30 * z, h: 90 * z, id: n.id });
  }

  drawPlayer(ctx, p, sp, t, state) {
    const z = this.zoom, img = this.assets.heroes;
    const ci = Math.max(0, G.CLASSES.findIndex((c) => c.id === p.c));
    const form = G.heroForm(p.c, p.t || 1);
    const moving = !!p.v;
    const frame = moving ? [1, 0, 2, 0][Math.floor(t * 7 + p.i * 0.37) % 4] : 0;
    const w = 100 * z, h = 100 * z, anchor = HERO_ANCHOR * z;
    const cls = G.CLASSES[ci] || G.CLASSES[0];
    const bob = moving ? 0 : Math.sin(t * 2.1 + p.i * 1.3) * 1.4 * z;
    this.drawShadowEllipse(ctx, sp.x, sp.y + 2 * z, 25 * z, 9.5 * z, 0.36);
    ctx.save();
    if ((p.f || 1) < 0) { ctx.translate(sp.x, 0); ctx.scale(-1, 1); ctx.drawImage(img, form * 100, frame * 100, 100, 100, -w / 2, sp.y - anchor - bob, w, h); }
    else ctx.drawImage(img, form * 100, frame * 100, 100, 100, sp.x - w / 2, sp.y - anchor - bob, w, h);
    ctx.restore();
    const isLocal = state.me && p.i === state.me.id;
    // evolve/level flash overlay
    if (p._flash > 0) {
      p._flash = Math.max(0, p._flash - 0.04);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = p._flash * 0.55;
      const g = ctx.createRadialGradient(sp.x, sp.y - 36 * z, 2, sp.x, sp.y - 36 * z, 48 * z);
      g.addColorStop(0, cls.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sp.x, sp.y - 36 * z, 48 * z, 0, 6.29); ctx.fill(); ctx.restore();
    }
    const topY = sp.y - 82 * z;
    const nameCol = isLocal ? '#fff4d6' : cls.color;
    this.drawLabel(ctx, p.n, sp.x, topY - (isLocal ? 8 : 0), nameCol, isLocal ? 12.5 : 11.5, 700);
    if (!isLocal && p.h < p.m) this.drawHpBar(ctx, sp.x, topY - 14, Math.round(40 * z), p.h / p.m, '#ff5a76');
    if (isLocal && state.me && state.me.shield > 0) this.drawHpBar(ctx, sp.x, topY - 12, Math.round(40 * z), p.h / p.m, '#ff5a76', state.me.shield / p.m);
    this.screenPos.set('p' + p.i, { sx: sp.x, sy: sp.y, top: topY - 12, w: 28 * z, h: 84 * z, id: p.i });
  }

  drawSummon(ctx, s, sp, t, state) {
    const z = this.zoom, img = this.assets.summons; if (!img) return;
    const moving = !!s.v;
    const frame = moving ? [1, 0, 2, 0][Math.floor(t * 8 + s.i * 0.53) % 4] : 0;
    const w = 100 * z, h = 100 * z, anchor = 91.18 * z;
    const bob = moving ? 0 : Math.sin(t * 2.4 + s.i * 1.7) * 1.1 * z;
    this.drawShadowEllipse(ctx, sp.x, sp.y + 2 * z, 21 * z, 8 * z, 0.32);
    // cold violet glow under the raised bones
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const a = 0.16 + 0.05 * Math.sin(t * 2.8 + s.i);
    const gr = ctx.createRadialGradient(sp.x, sp.y, 2 * z, sp.x, sp.y, 30 * z);
    gr.addColorStop(0, `rgba(170,120,255,${a})`); gr.addColorStop(1, 'rgba(120,70,255,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 28 * z, 12 * z, 0, 0, 6.29); ctx.fill();
    ctx.restore();
    ctx.save();
    if ((s.f || 1) < 0) { ctx.translate(sp.x, 0); ctx.scale(-1, 1); ctx.drawImage(img, frame * 100, 0, 100, 100, -w / 2, sp.y - anchor - bob, w, h); }
    else ctx.drawImage(img, frame * 100, 0, 100, 100, sp.x - w / 2, sp.y - anchor - bob, w, h);
    ctx.restore();
  }

  drawMonster(ctx, m, sp, t, state) {
    const z = this.zoom, def = G.MONSTERS[m.k]; if (!def) return;
    const isBoss = !!def.boss, elite = !!m.e && !isBoss;
    const img = isBoss ? this.assets.boss : this.assets.monsters;
    const cell = isBoss ? 176 : 100;
    const col = isBoss ? 0 : Math.max(0, G.MONSTER_ORDER.indexOf(m.k));
    const moving = !!m.v;
    const fr = moving ? (isBoss ? 1 + Math.floor(t * 2.6 + m.i * 0.3) % 2 : 1 + Math.floor(t * 5.5 + m.i * 0.41) % 2) : 0;
    const sizeMult = (def.scale || 1) * (m.sm || 1) * (elite ? G.ELITE.scaleMult : 1);
    const dispName = m.n || def.name;
    const sc = sizeMult * z;
    const w = cell * sc, h = cell * sc;
    const anchor = (MONSTER_ANCHORS[m.k] ?? 88) * sc;
    const vis = (MONSTER_VIS[m.k] ?? 60) * sizeMult * z;
    this.drawShadowEllipse(ctx, sp.x, sp.y + 2 * z, (isBoss ? 58 : 23) * sizeMult * z, (isBoss ? 22 : 8.5) * sizeMult * z, isBoss ? 0.4 : 0.32);
    if (elite) {
      // golden elite aura on the ground
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const a = 0.24 + 0.1 * Math.sin(t * 2.6 + m.i);
      const gr = ctx.createRadialGradient(sp.x, sp.y, 2 * z, sp.x, sp.y, 46 * sizeMult * z);
      gr.addColorStop(0, `rgba(255,214,120,${a})`); gr.addColorStop(0.55, `rgba(255,165,60,${a * 0.5})`); gr.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sp.x, sp.y, 44 * sizeMult * z, 20 * sizeMult * z, 0, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffd77a'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y + 2, 30 * sizeMult * z + Math.sin(t * 3 + m.i) * 2 * z, 13 * sizeMult * z, 0, 0, 6.29); ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    if ((m.f || 1) < 0) { ctx.translate(sp.x, 0); ctx.scale(-1, 1); ctx.drawImage(img, col * cell, fr * cell, cell, cell, -w / 2, sp.y - anchor, w, h); }
    else ctx.drawImage(img, col * cell, fr * cell, cell, cell, sp.x - w / 2, sp.y - anchor, w, h);
    ctx.restore();
    const isTarget = state.targetId === m.i, isHover = state.hoverId === m.i;
    const topY = sp.y - vis;
    if (m.w) {
      // warded boss shield bubble
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const rr = (32 + 6 * Math.sin(t * 3 + m.i)) * sizeMult * z;
      const sg = ctx.createRadialGradient(sp.x, sp.y - vis * 0.5, rr * 0.2, sp.x, sp.y - vis * 0.5, rr * 1.3);
      sg.addColorStop(0, 'rgba(255,190,120,0.02)'); sg.addColorStop(0.72, `rgba(255,190,120,${0.14 + 0.05 * Math.sin(t * 4)})`); sg.addColorStop(1, 'rgba(255,220,170,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(sp.x, sp.y - vis * 0.5, rr * 1.3, vis * 0.86, 0, 0, 6.29); ctx.fill();
      ctx.globalAlpha = 0.7; ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = 2 * z;
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y - vis * 0.5, rr * 1.08, vis * 0.74, 0, 0, 6.29); ctx.stroke();
      ctx.setLineDash([6 * z, 10 * z]); ctx.lineDashOffset = -t * 26 * z; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.ellipse(sp.x, sp.y - 2 * z, rr * 1.12, rr * 0.46, 0, 0, 6.29); ctx.stroke();
      ctx.restore();
    }
    if (isBoss) {
      // subtle aura
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 + 0.08 * Math.sin(t * 2);
      const gr = ctx.createRadialGradient(sp.x, sp.y - vis * 0.45, 8, sp.x, sp.y - vis * 0.45, 120 * z * (def.scale || 1));
      gr.addColorStop(0, 'rgba(200,130,255,0.55)'); gr.addColorStop(1, 'rgba(120,60,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(sp.x, sp.y - vis * 0.4, 100 * z * (def.scale || 1), vis * 0.55, 0, 0, 6.29); ctx.fill(); ctx.restore();
    }
    if (m.h < m.m || isTarget || isHover || isBoss || elite) {
      const bw = isBoss ? Math.round(92 * z) : Math.round((elite ? 46 : 38) * z);
      this.drawHpBar(ctx, sp.x, topY - 12, bw, m.h / m.m, isBoss ? '#c86bff' : (isTarget ? '#ff5a76' : elite ? '#ffc24a' : '#ff6f7f'));
    }
    if (isTarget || isHover) {
      const label = `${elite && !m.n ? G.ELITE.label + ' ' : ''}${dispName}  ·  Lv ${def.level}${m.w ? ' · Warded' : ''}`;
      this.drawLabel(ctx, label, sp.x, topY - 20, isTarget ? '#ffd9dd' : '#ffffff', 11.5, 600);
    } else if (isBoss) {
      this.drawLabel(ctx, dispName, sp.x, topY - 22, '#f2dcff', 14, 700, 'World Boss · Lv ' + def.level, '#c9b3ef');
    } else if (elite) {
      this.drawLabel(ctx, m.n ? `${dispName} · Champion` : `${G.ELITE.label} ${def.name} · Elite`, sp.x, topY - 20, '#ffe08a', 11, 700);
    } else if (m.n) {
      this.drawLabel(ctx, dispName, sp.x, topY - 20, '#ffe0a8', 11, 700, m.w ? 'Shielded' : null, '#ffb98a');
    }
    this.screenPos.set('m' + m.i, { sx: sp.x, sy: sp.y, top: topY, w: (isBoss ? 70 : 25) * sizeMult * z, h: vis, id: m.i });
  }

  // ------------------------------------------------------------------ FX DRAWING
  drawFx(ctx, state) {
    for (const f of this.fx) this.drawOneFx(ctx, f, state);
  }

  drawOneFx(ctx, f, state) {
    const e = f.e, u = clamp(f.age / f.ttl, 0, 1), age = f.age, ttl = f.ttl;
    const z = this.zoom;
    const col = e.color || '#9fe8ff', col2 = e.color2 || '#ffffff';
    const cxw = e.tx ?? e.x, cyw = e.ty ?? e.y;
    const C = this.worldToScreen(cxw, cyw);
    const A = this.worldToScreen(e.x ?? cxw, e.y ?? cyw);
    const pt = (i, fallback) => { const p = f.pts ? f.pts[i % f.pts.length] : { a: i, d: 0.5, o: 0.5, s: 1 }; return p; };
    ctx.save();
    switch (f.style) {
      case 'slash': {
        // single sweeping arc on target
        const radius = 40 * z;
        const sweep = -1.05 + Math.min(1, u * 1.7) * 2.1;
        ctx.save(); ctx.translate(C.x, C.y - 34 * z); ctx.scale(1, 0.72); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 2; k++) {
          ctx.globalAlpha = (1 - u) * 0.95;
          ctx.strokeStyle = k === 0 ? '#ffffff' : col; ctx.lineWidth = (k === 0 ? 3 : 9 * (0.5 + 0.5 * Math.sin(u * Math.PI))) * z; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, 0, radius + k * 5, sweep - 0.55, sweep + 0.55); ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'twin': {
        ctx.save(); ctx.translate(C.x, C.y - 34 * z); ctx.scale(1, 0.72); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 2; k++) {
          const ph = clamp(u * 1.5 - k * 0.22, 0, 1); if (ph <= 0) continue;
          const dir = k === 0 ? 1 : -1;
          const sweep = -1.05 + ph * 2.1, off = dir * 0.9;
          ctx.globalAlpha = (1 - u) * 0.95; ctx.lineCap = 'round';
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(0, 0, 42 * z + k * 8, sweep - 0.5 + off, sweep + 0.5 + off); ctx.stroke();
          ctx.strokeStyle = col; ctx.lineWidth = 9 * z; ctx.globalAlpha = (1 - u) * 0.6; ctx.beginPath(); ctx.arc(0, 0, 42 * z + k * 8, sweep - 0.55 + off, sweep + 0.55 + off); ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'cuts': {
        // storm of blades around the caster (center = e.x, e.y)
        const R = this.isoR(e.radius || 3.2);
        ctx.save(); ctx.translate(C.x, C.y); ctx.scale(1, 0.55); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - u) * 0.35; ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.29); ctx.stroke();
        for (let i = 0; i < 11; i++) {
          const p0 = pt(i), st = i * 0.07; const ph = clamp((u - st * 0.5) / 0.42, 0, 1); if (ph <= 0 || ph >= 1) continue;
          const ang = p0.a2 * 1.0 + i * 0.57, rr = R * (0.35 + p0.d * 0.7);
          ctx.save(); ctx.translate(Math.cos(ang) * rr, Math.sin(ang) * rr); ctx.rotate(p0.a + i);
          ctx.globalAlpha = (1 - ph) * 0.95; ctx.lineCap = 'round';
          ctx.strokeStyle = i % 2 ? col : '#ffffff'; ctx.lineWidth = (i % 2 ? 7 : 3) * z;
          ctx.beginPath(); ctx.moveTo(-26 * z * p0.s, -8 * z); ctx.quadraticCurveTo(0, 12 * z, 30 * z * p0.s, 26 * z * (p0.o - 0.5)); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        break;
      }
      case 'cleave': {
        const R = this.isoR(e.radius || 2.7) * (0.35 + 0.65 * Math.min(1, u * 1.8));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        this.drawRing(ctx, C.x, C.y, R, col, (1 - u) * 0.95, 4 * z);
        this.drawRing(ctx, C.x, C.y, R * 0.72, '#ffffff', (1 - u) * 0.5, 2 * z);
        ctx.restore();
        // sweep arc above caster
        ctx.save(); ctx.translate(C.x, C.y - 34 * z); ctx.scale(1, 0.6); ctx.globalCompositeOperation = 'lighter';
        const sw = -1.6 + Math.min(1, u * 1.6) * 3.2;
        ctx.globalAlpha = (1 - u) * 0.85; ctx.strokeStyle = col; ctx.lineWidth = 8 * z; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 48 * z, sw - 0.6, sw + 0.6); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'bolt': case 'arrow': case 'barrage': {
        const isBarrage = f.style === 'barrage';
        const count = isBarrage ? 4 : 1;
        const impactAt = isBarrage ? 0.62 : (f.style === 'arrow' ? 0.3 : 0.38);
        for (let i = 0; i < count; i++) {
          const delay = isBarrage ? i * 0.09 : 0;
          const pu = clamp((u - delay) / (impactAt + 0.1), 0, 1);
          if (pu <= 0) continue;
          const start = isBarrage ? { x: A.x + (i - 1.5) * 17 * z, y: A.y - 36 * z + (i % 2 ? -14 : 12) * z } : { x: A.x, y: A.y - 34 * z };
          const end = { x: C.x + (isBarrage ? (i - 1.5) * 6 * z : 0), y: C.y - 30 * z };
          if (pu < 1) {
            const t = pu, x = lerp(start.x, end.x, t), y = lerp(start.y, end.y, t) - Math.sin(t * Math.PI) * (isBarrage ? 12 : f.style === 'arrow' ? 14 : 4) * z;
            const dx = end.x - start.x, dy = end.y - start.y; const len = Math.hypot(dx, dy) || 1; const nx = dx / len, ny = dy / len;
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            if (f.style === 'arrow') {
              for (let k = 1; k <= 3; k++) { ctx.globalAlpha = 0.3 / k; ctx.strokeStyle = col; ctx.lineWidth = (4 - k) * z; ctx.beginPath(); ctx.moveTo(x - nx * k * 9 * z, y - ny * k * 9 * z); ctx.lineTo(x, y); ctx.stroke(); }
              ctx.globalAlpha = 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.moveTo(x - nx * 26 * z, y - ny * 26 * z); ctx.lineTo(x, y); ctx.stroke();
              ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + nx * 7 * z, y + ny * 7 * z); ctx.lineTo(x - nx * 4 * z + ny * 5 * z, y - ny * 4 * z - nx * 5 * z); ctx.lineTo(x - nx * 4 * z - ny * 5 * z, y - ny * 4 * z + nx * 5 * z); ctx.closePath(); ctx.fill();
            } else {
              const g = ctx.createLinearGradient(x - nx * 42 * z, y - ny * 42 * z, x, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col);
              ctx.strokeStyle = g; ctx.lineWidth = (isBarrage ? 4 : 5) * z; ctx.beginPath(); ctx.moveTo(x - nx * 42 * z, y - ny * 42 * z); ctx.lineTo(x, y); ctx.stroke();
              ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, (isBarrage ? 3.2 : 4.2) * z, 0, 6.29); ctx.fill();
              ctx.fillStyle = col; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(x, y, 8 * z, 0, 6.29); ctx.fill();
            }
            ctx.restore();
          } else {
            const q = clamp((u - impactAt) / (1 - impactAt), 0, 1);
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (1 - q) * 0.9; ctx.strokeStyle = col; ctx.lineWidth = 3 * z;
            ctx.beginPath(); ctx.arc(end.x, end.y, (8 + q * 22) * z, 0, 6.29); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.globalAlpha = (1 - q) * 0.8; ctx.beginPath(); ctx.arc(end.x, end.y, (10 - q * 6) * z, 0, 6.29); ctx.fill();
            ctx.restore();
          }
        }
        break;
      }
      case 'volley': case 'rain': {
        const R = this.isoR(e.radius || 3);
        const isArrows = f.style === 'volley';
        const n = isArrows ? 12 : 15;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // telegraph
        ctx.globalAlpha = (1 - u) * 0.45; ctx.strokeStyle = isArrows ? '#b6f2a2' : col; ctx.lineWidth = 1.6 * z; ctx.setLineDash([6 * z, 6 * z]);
        this.drawRing(ctx, C.x, C.y, R, isArrows ? '#b6f2a2' : col, (1 - u) * 0.5, 1.8 * z);
        ctx.setLineDash([]);
        if (!isArrows && u < 0.75) {
          const gr = ctx.createRadialGradient(C.x, C.y, 4, C.x, C.y, R); gr.addColorStop(0, `rgba(180,140,255,${0.18 * (1 - u)})`); gr.addColorStop(1, 'rgba(80,60,200,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(C.x, C.y, R, R * 0.5, 0, 0, 6.29); ctx.fill();
        }
        for (let i = 0; i < n; i++) {
          const p0 = pt(i); const st = 0.06 + p0.o * 0.5; const travel = 0.26; const fall = clamp((u - st) / travel, 0, 1);
          if (fall <= 0 || fall > 1) continue;
          const gx = C.x + Math.cos(p0.a) * p0.d * R, gy = C.y + Math.sin(p0.a) * p0.d * R * 0.5;
          const h = 155 * z; const x = gx - (1 - fall) * 34 * z, y = gy - (1 - fall) * h;
          const alpha = Math.min(1, Math.sin(fall * Math.PI) * 1.3);
          ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
          const len = (isArrows ? 62 : 92) * z;
          const lean = (isArrows ? 7 : 15) * z;
          // soft outer glow
          ctx.globalAlpha = alpha * 0.4; ctx.strokeStyle = isArrows ? '#9dffa0' : col; ctx.lineWidth = (isArrows ? 7 : 11) * z;
          ctx.beginPath(); ctx.moveTo(x - lean, y - len); ctx.lineTo(x, y); ctx.stroke();
          // bright core streak
          const g = ctx.createLinearGradient(x - lean, y - len, x, y);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.45, isArrows ? 'rgba(200,255,180,0.55)' : 'rgba(215,185,255,0.6)'); g.addColorStop(1, '#ffffff');
          ctx.globalAlpha = alpha; ctx.strokeStyle = g; ctx.lineWidth = (isArrows ? 3.2 : 5.2) * z;
          ctx.beginPath(); ctx.moveTo(x - lean, y - len); ctx.lineTo(x, y); ctx.stroke();
          // sparkling head
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, (isArrows ? 3.2 : 4.8) * z, 0, 6.29); ctx.fill();
          ctx.fillStyle = isArrows ? '#b9ffb0' : col; ctx.globalAlpha = alpha * 0.55;
          ctx.beginPath(); ctx.arc(x, y, (isArrows ? 9 : 15) * z, 0, 6.29); ctx.fill();
          ctx.globalAlpha = alpha * 0.85; ctx.fillStyle = isArrows ? '#e9ffdc' : '#ffffff';
          for (let k = 1; k <= 3; k++) { const sx2 = x - lean * k * 0.55, sy2 = y - len * k * 0.27; ctx.fillRect(sx2 - 1.6 * z, sy2 - 1.6 * z, 3.2 * z, 3.2 * z); }
          // impact flash near the ground
          if (fall > 0.82) {
            const q = (fall - 0.82) / 0.18;
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = (1 - q) * 0.95; ctx.strokeStyle = isArrows ? '#c8ffb4' : '#f0dcff'; ctx.lineWidth = 2.6 * z;
            ctx.beginPath(); ctx.ellipse(gx, gy, (10 + 22 * q) * z, (5 + 11 * q) * z, 0, 0, 6.29); ctx.stroke();
            ctx.fillStyle = isArrows ? '#b9ffb0' : col; ctx.globalAlpha = (1 - q) * 0.5;
            ctx.beginPath(); ctx.ellipse(gx, gy, (8 + 10 * q) * z, (4 + 5 * q) * z, 0, 0, 6.29); ctx.fill();
          }
        }
        ctx.restore();
        break;
      }
      case 'nova': {
        const R = this.isoR(e.radius || 2.9);
        const ex = 1 - Math.pow(1 - Math.min(1, u * 1.6), 3);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - u) * 0.95; this.drawRing(ctx, C.x, C.y, R * ex, col, (1 - u) * 0.95, 5 * z);
        this.drawRing(ctx, C.x, C.y, R * ex * 0.62, '#ffffff', (1 - u) * 0.55, 2.4 * z);
        const gr = ctx.createRadialGradient(C.x, C.y - 10 * z, 2, C.x, C.y - 10 * z, 62 * z * (0.5 + ex * 0.8));
        gr.addColorStop(0, `rgba(255,255,255,${(1 - u) * 0.65})`); gr.addColorStop(0.4, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = (1 - u) * 0.5; ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(C.x, C.y - 18 * z, 64 * z * (0.5 + ex), 52 * z * (0.5 + ex), 0, 0, 6.29); ctx.fill();
        // radial spokes
        ctx.strokeStyle = col2; ctx.lineWidth = 2 * z; ctx.globalAlpha = (1 - u) * 0.65;
        for (let i = 0; i < 10; i++) { const a = i * 0.628 + f.seed * 0.01; ctx.beginPath(); ctx.moveTo(C.x + Math.cos(a) * R * ex * 0.35, C.y + Math.sin(a) * R * ex * 0.18); ctx.lineTo(C.x + Math.cos(a) * R * ex, C.y + Math.sin(a) * R * ex * 0.5); ctx.stroke(); }
        ctx.restore();
        break;
      }
      case 'supernova': {
        const R = this.isoR(e.radius || 5.0);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // growing orb then blast
        if (u < 0.42) {
          const q = u / 0.42; const r = (6 + q * 26) * z;
          const gr = ctx.createRadialGradient(C.x, C.y - 24 * z, 1, C.x, C.y - 24 * z, r * 2.2);
          gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, col); gr.addColorStop(0.7, 'rgba(140,90,255,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C.x, C.y - 24 * z, r * 2.2, 0, 6.29); ctx.fill();
        }
        const bu = clamp((u - 0.36) / 0.64, 0, 1);
        if (bu > 0) {
          const ex = 1 - Math.pow(1 - bu, 3);
          this.drawRing(ctx, C.x, C.y, R * ex, col, (1 - bu) * 0.95, 6 * z);
          this.drawRing(ctx, C.x, C.y, R * ex * 0.76, '#ffffff', (1 - bu) * 0.6, 3 * z);
          this.drawRing(ctx, C.x, C.y, R * ex * 1.08, '#a98bff', (1 - bu) * 0.45, 2.2 * z);
          const fl = ctx.createRadialGradient(C.x, C.y - 26 * z, 2, C.x, C.y - 26 * z, 130 * z * ex);
          fl.addColorStop(0, `rgba(255,255,255,${(1 - bu) * 0.85})`); fl.addColorStop(0.35, `rgba(200,150,255,${(1 - bu) * 0.55})`); fl.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = fl; ctx.beginPath(); ctx.ellipse(C.x, C.y - 26 * z, 125 * z * ex, 104 * z * ex, 0, 0, 6.29); ctx.fill();
          // star rays
          ctx.globalAlpha = (1 - bu) * 0.9; ctx.fillStyle = '#ffffff';
          for (let i = 0; i < 14; i++) {
            const a = i * 0.449 + f.seed * 0.013; const r0 = 20 * z, r1 = (90 + (i % 3) * 40) * z * ex;
            ctx.save(); ctx.translate(C.x + Math.cos(a) * r1 * 0.6, C.y - 26 * z + Math.sin(a) * r1 * 0.45); ctx.rotate(a);
            ctx.fillRect(-14 * z, -1, 28 * z, 2); ctx.restore();
          }
        }
        ctx.restore();
        break;
      }
      case 'judgement': {
        const R = this.isoR(e.radius || 4.2);
        const drop = clamp(u / 0.16, 0, 1);
        const beam = clamp((u - 0.1) / 0.28, 0, 1) * (u > 0.55 ? Math.max(0, 1 - (u - 0.55) / 0.4) : 1);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // falling star
        if (u < 0.28) {
          const q = u / 0.28; const sy = C.y - 26 * z - (1 - drop) * 380 * z;
          const g = ctx.createLinearGradient(C.x, sy - 170 * z, C.x, sy); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#ffe7a6');
          ctx.strokeStyle = g; ctx.lineWidth = 7 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(C.x, sy - 170 * z); ctx.lineTo(C.x - 10 * z, sy); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(C.x - 10 * z, sy, 6 * z * (0.6 + q), 0, 6.29); ctx.fill();
        }
        // pillar
        if (beam > 0) {
          const bw = (30 + 26 * Math.sin(u * Math.PI)) * z;
          const g = ctx.createLinearGradient(C.x - bw, 0, C.x + bw, 0);
          g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(0.35, `rgba(255,220,140,${0.55 * beam})`); g.addColorStop(0.5, `rgba(255,255,255,${0.95 * beam})`); g.addColorStop(0.65, `rgba(255,220,140,${0.55 * beam})`); g.addColorStop(1, 'rgba(255,200,90,0)');
          ctx.fillStyle = g; ctx.fillRect(C.x - bw, 0, bw * 2, C.y - 10 * z);
          const gr = ctx.createRadialGradient(C.x, C.y - 4 * z, 2, C.x, C.y - 4 * z, 86 * z);
          gr.addColorStop(0, `rgba(255,255,255,${0.85 * beam})`); gr.addColorStop(0.35, `rgba(255,210,120,${0.55 * beam})`); gr.addColorStop(1, 'rgba(255,160,60,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(C.x, C.y - 6 * z, 86 * z, 66 * z, 0, 0, 6.29); ctx.fill();
        }
        ctx.globalAlpha = (1 - u) * 0.9; this.drawRing(ctx, C.x, C.y, R * (0.25 + 0.75 * (1 - Math.pow(1 - u, 2))), '#ffe08a', (1 - u) * 0.95, 5 * z);
        this.drawRing(ctx, C.x, C.y, R * 0.62 * (0.2 + 0.8 * u), '#ffffff', (1 - u) * 0.55, 2 * z);
        ctx.restore();
        break;
      }
      case 'singularity': {
        const R = this.isoR(e.radius || 4.4);
        const grow = Math.min(1, u / 0.68); const collapse = u > 0.68 ? (u - 0.68) / 0.32 : 0;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // horizon ring
        const pr = R * (0.25 + 0.75 * (1 - Math.pow(1 - u, 2)));
        ctx.globalAlpha = (1 - u) * 0.65; ctx.strokeStyle = '#b06bff'; ctx.lineWidth = 4 * z;
        this.drawRing(ctx, C.x, C.y, pr, '#b06bff', (1 - u) * 0.75, 4 * z);
        const cx = C.x, cy = C.y - 30 * z - (1 - grow) * 34 * z;
        const orb = (8 + 26 * grow) * z * (1 - collapse * 0.85);
        if (orb > 0.5) {
          // dark core
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
          const g = ctx.createRadialGradient(cx, cy, orb * 0.15, cx, cy, orb * 1.9);
          g.addColorStop(0, 'rgba(8,2,20,1)'); g.addColorStop(0.55, 'rgba(66,20,130,0.92)'); g.addColorStop(0.8, 'rgba(190,110,255,0.55)'); g.addColorStop(1, 'rgba(90,40,200,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, orb * 1.9, 0, 6.29); ctx.fill();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#e8b8ff'; ctx.lineWidth = 2.2 * z; ctx.globalAlpha = 0.9 * (1 - collapse);
          for (let k = 0; k < 3; k++) {
            ctx.beginPath(); ctx.ellipse(cx, cy, orb * (1.7 - k * 0.3), orb * (0.42 + k * 0.1), t0Angle(f.seed, k) + u * (4 + k * 2), 0.3, 2.6 + k); ctx.stroke();
          }
        }
        if (u > 0.68) {
          const q = collapse; ctx.globalAlpha = (1 - q) * 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5 * z;
          this.drawRing(ctx, C.x, C.y, R * (0.35 + 0.6 * q), '#e8b8ff', (1 - q) * 0.9, 5 * z);
          const gr = ctx.createRadialGradient(C.x, C.y - 24 * z, 2, C.x, C.y - 24 * z, 100 * z * q);
          gr.addColorStop(0, `rgba(255,255,255,${(1 - q) * 0.9})`); gr.addColorStop(0.4, `rgba(210,140,255,${(1 - q) * 0.55})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C.x, C.y - 24 * z, 100 * z * q, 0, 6.29); ctx.fill();
        }
        ctx.restore();
        break;
      }
      case 'dash': {
        const from = A, to = this.worldToScreen(f.ex ?? cxw, f.ey ?? cyw);
        const q = Math.min(1, u * 2.6);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        // trail
        for (let k = 0; k < 4; k++) {
          ctx.globalAlpha = (1 - u) * (0.65 - k * 0.14); ctx.strokeStyle = k === 0 ? '#ffffff' : col; ctx.lineWidth = (12 - k * 2.5) * z;
          const ex = from.x + (to.x - from.x) * (0.25 + k * 0.2), ey = from.y - 32 * z + (to.y - from.y) * (0.25 + k * 0.2);
          ctx.beginPath(); ctx.moveTo(from.x, from.y - 32 * z); ctx.quadraticCurveTo(lerp(from.x, ex, 0.5), ey - 14 * z, ex, ey); ctx.stroke();
        }
        // impact arc
        ctx.globalAlpha = (1 - u) * 0.95; ctx.strokeStyle = col2; ctx.lineWidth = 4 * z;
        ctx.beginPath(); ctx.arc(to.x, to.y - 34 * z, (20 + 22 * q) * z, -1.2 + u * 2.4, 0.2 + u * 2.4); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'mark': {
        const q = u;
        ctx.save(); ctx.translate(C.x, C.y - 36 * z); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - q) * 0.95;
        ctx.strokeStyle = col; ctx.lineWidth = 3 * z;
        for (let k = 0; k < 2; k++) {
          const s = (18 + k * 8 + Math.sin(q * Math.PI) * 14) * z;
          ctx.save(); ctx.rotate(q * 2.2 + k * 0.785); ctx.strokeRect(-s / 2, -s / 2, s, s); ctx.restore();
        }
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, (5 + 9 * Math.sin(q * Math.PI)) * z, 0, 6.29); ctx.fill();
        ctx.restore();
        break;
      }
      case 'heal': case 'flask': {
        const R = f.style === 'flask' ? this.isoR(1.5) : this.isoR(e.radius || 2.8);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ex = 1 - Math.pow(1 - u, 2);
        ctx.globalAlpha = (1 - u) * 0.8; this.drawRing(ctx, C.x, C.y, R * (0.3 + 0.7 * ex), '#8dffd2', (1 - u) * 0.8, 3.5 * z);
        this.drawRing(ctx, C.x, C.y, R * (0.2 + 0.6 * ex), '#e6fff6', (1 - u) * 0.45, 1.8 * z);
        const gr = ctx.createRadialGradient(C.x, C.y - 30 * z, 2, C.x, C.y - 30 * z, R * 0.7);
        gr.addColorStop(0, `rgba(150,255,215,${(1 - u) * 0.4})`); gr.addColorStop(1, 'rgba(80,220,170,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C.x, C.y - 30 * z, R * 0.7, 0, 6.29); ctx.fill();
        // rising motes
        for (let i = 0; i < 12; i++) {
          const p0 = pt(i); const ph = clamp((u - p0.o * 0.35) / 0.75, 0, 1); if (ph <= 0) continue;
          const gx = C.x + Math.cos(p0.a) * p0.d * R, gy = C.y + Math.sin(p0.a) * p0.d * R * 0.5;
          const yy = gy - ph * (70 + p0.s * 40) * z;
          ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.95; ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#8dffd2';
          const s = (2.5 + p0.s * 2.5) * z; ctx.fillRect(gx - s / 2, yy - s / 2, s, s);
          ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.35; ctx.fillRect(gx - s * 1.3, yy - s * 0.18, s * 2.6, s * 0.36);
        }
        ctx.restore();
        break;
      }
      case 'ward': {
        const R = this.isoR(e.radius || 2.6);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ex = 1 - Math.pow(1 - u, 2);
        this.drawRing(ctx, C.x, C.y, R * (0.35 + 0.65 * ex), '#9fdcff', (1 - u) * 0.85, 4 * z);
        this.drawRing(ctx, C.x, C.y, R * (0.35 + 0.65 * ex) * 0.8, '#ffe6a6', (1 - u) * 0.5, 2 * z);
        // dome
        const domeR = 46 * z * (0.6 + 0.4 * ex);
        const g = ctx.createRadialGradient(C.x, C.y - 22 * z, 3, C.x, C.y - 22 * z, domeR);
        g.addColorStop(0, `rgba(160,225,255,${0.28 * (1 - u)})`); g.addColorStop(0.7, `rgba(120,190,255,${0.18 * (1 - u)})`); g.addColorStop(1, 'rgba(120,190,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(C.x, C.y - 22 * z, domeR, Math.PI, 0); ctx.ellipse(C.x, C.y - 22 * z, domeR, domeR * 0.22, 0, 0, Math.PI); ctx.fill();
        ctx.strokeStyle = 'rgba(190,235,255,.8)'; ctx.lineWidth = 2 * z; ctx.globalAlpha = (1 - u) * 0.7;
        ctx.beginPath(); ctx.arc(C.x, C.y - 22 * z, domeR, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'protocol': {
        const R = this.isoR(e.radius || 3.2);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ex = 1 - Math.pow(1 - u, 3);
        this.drawRing(ctx, C.x, C.y, R * (0.2 + 0.8 * ex), '#ffd98a', (1 - u) * 0.9, 4.5 * z);
        this.drawRing(ctx, C.x, C.y, R * (0.15 + 0.65 * ex), '#8dffd2', (1 - u) * 0.7, 2.4 * z);
        // rays
        ctx.globalAlpha = (1 - u) * 0.8; ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 2.4 * z; ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const p0 = pt(i); const px = C.x + (p0.o - 0.5) * 2 * R * 0.8, py = C.y + (p0.a - Math.PI) * 6 * z; const h = (60 + p0.s * 50) * z * Math.sin(Math.min(1, u * 1.6) * Math.PI);
          if (h <= 0) continue; ctx.globalAlpha = (1 - u) * 0.7; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - h); ctx.stroke();
        }
        // gear sigil
        ctx.globalAlpha = (1 - u) * 0.85; ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 3 * z;
        ctx.save(); ctx.translate(C.x, C.y - 28 * z); ctx.rotate(u * 2.4);
        for (let i = 0; i < 8; i++) { ctx.rotate(0.785); ctx.beginPath(); ctx.moveTo(26 * z, 0); ctx.lineTo(36 * z, 0); ctx.stroke(); }
        ctx.beginPath(); ctx.arc(0, 0, 22 * z, 0, 6.29); ctx.stroke(); ctx.restore();
        ctx.restore();
        break;
      }
      case 'mhit': {
        ctx.save(); ctx.translate(C.x, C.y - 34 * z); ctx.scale(1, 0.75); ctx.globalCompositeOperation = 'lighter';
        const sweep = -0.9 + Math.min(1, u * 1.9) * 1.8;
        ctx.globalAlpha = (1 - u) * 0.9; ctx.strokeStyle = '#ffb3a8'; ctx.lineWidth = 5 * z; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, 24 * z, sweep - 0.4, sweep + 0.4); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'bossBite': {
        ctx.save(); ctx.translate(C.x, C.y - 36 * z); ctx.scale(1, 0.8); ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) {
          const a = -0.6 + k * 0.55 + Math.min(1, u * 1.8) * 0.5;
          ctx.globalAlpha = (1 - u) * 0.9; ctx.strokeStyle = k === 1 ? '#ffffff' : col; ctx.lineWidth = (k === 1 ? 3 : 7) * z; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, 0, (26 + k * 5) * z, a - 0.35, a + 0.35); ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'bossSlam': {
        const R = this.isoR(e.radius || 4.6);
        const ex = 1 - Math.pow(1 - Math.min(1, u * 1.5), 3);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // ground cracks
        ctx.globalAlpha = (1 - u) * 0.45; ctx.strokeStyle = '#e7a8ff'; ctx.lineWidth = 2.5 * z;
        for (let i = 0; i < 12; i++) { const a = i * 0.523 + 0.2; const r1 = R * ex * (0.7 + (i % 3) * 0.12); ctx.beginPath(); ctx.moveTo(C.x + Math.cos(a) * R * 0.12, C.y + Math.sin(a) * R * 0.06); ctx.lineTo(C.x + Math.cos(a) * r1, C.y + Math.sin(a) * r1 * 0.5); ctx.stroke(); }
        this.drawRing(ctx, C.x, C.y, R * ex, '#d77bff', (1 - u) * 0.95, 7 * z);
        this.drawRing(ctx, C.x, C.y, R * ex * 0.86, '#ffffff', (1 - u) * 0.55, 2.6 * z);
        this.drawRing(ctx, C.x, C.y, R * ex * 1.06, '#7a3bff', (1 - u) * 0.5, 3 * z);
        const gr = ctx.createRadialGradient(C.x, C.y - 18 * z, 4, C.x, C.y - 18 * z, 130 * z * ex);
        gr.addColorStop(0, `rgba(255,220,255,${(1 - u) * 0.55})`); gr.addColorStop(0.4, `rgba(190,100,255,${(1 - u) * 0.35})`); gr.addColorStop(1, 'rgba(80,30,180,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(C.x, C.y - 20 * z, 125 * z * ex, 80 * z * ex, 0, 0, 6.29); ctx.fill();
        ctx.restore();
        break;
      }
      case 'spark': {
        const R = (e.crit ? 40 : 26) * z; const q = u;
        ctx.save(); ctx.translate(C.x, C.y - 34 * z); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - q) * 0.95; ctx.strokeStyle = e.crit ? '#ffe08a' : '#ffffff'; ctx.lineWidth = (e.crit ? 3.4 : 2.2) * z; ctx.lineCap = 'round';
        const inner = R * 0.18, outer = R * (0.45 + 0.75 * q);
        for (let i = 0; i < (e.crit ? 8 : 4); i++) { const a = i * (e.crit ? 0.785 : 1.57) + 0.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner * 0.8); ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer * 0.8); ctx.stroke(); }
        ctx.restore();
        break;
      }
      case 'ping': {
        const q = u;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - q) * 0.85; this.drawRing(ctx, C.x, C.y, (8 + 26 * q) * z, e.color || '#8fe6ff', (1 - q) * 0.85, 2.4 * z);
        ctx.fillStyle = e.color || '#8fe6ff'; ctx.globalAlpha = (1 - q) * 0.9; ctx.beginPath(); ctx.arc(C.x, C.y, 3.2 * z * (1 - q * 0.5), 0, 6.29); ctx.fill();
        ctx.restore();
        break;
      }
      case 'mdeath': {
        if (e.boss) {
          const ex = 1 - Math.pow(1 - u, 2);
          ctx.save(); ctx.globalCompositeOperation = 'lighter';
          this.drawRing(ctx, C.x, C.y, 150 * z * ex, '#d77bff', (1 - u) * 0.9, 8 * z);
          this.drawRing(ctx, C.x, C.y, 100 * z * ex, '#ffffff', (1 - u) * 0.55, 3 * z);
          const gr = ctx.createRadialGradient(C.x, C.y - 60 * z, 4, C.x, C.y - 60 * z, 170 * z);
          gr.addColorStop(0, `rgba(255,255,255,${(1 - u) * 0.85})`); gr.addColorStop(0.35, `rgba(200,120,255,${(1 - u) * 0.55})`); gr.addColorStop(1, 'rgba(80,30,180,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C.x, C.y - 60 * z, 170 * z, 0, 6.29); ctx.fill();
          ctx.restore();
        } else {
          const gr = ctx.createRadialGradient(C.x, C.y - 28 * z, 2, C.x, C.y - 28 * z, 50 * z * (0.4 + u));
          gr.addColorStop(0, `rgba(255,255,255,${(1 - u) * 0.75})`); gr.addColorStop(0.4, e.color || '#fff'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - u) * 0.55; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C.x, C.y - 28 * z, 60 * z, 0, 6.29); ctx.fill(); ctx.restore();
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; this.drawRing(ctx, C.x, C.y, 22 * z * (0.4 + 0.9 * u), e.color || '#fff', (1 - u) * 0.7, 2 * z); ctx.restore();
        }
        break;
      }
      case 'death': {
        const gr = ctx.createRadialGradient(C.x, C.y - 30 * z, 2, C.x, C.y - 30 * z, 70 * z * (0.4 + u));
        gr.addColorStop(0, `rgba(255,255,255,${(1 - u) * 0.35})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C.x, C.y - 30 * z, 74 * z, 0, 6.29); ctx.fill();
        this.drawRing(ctx, C.x, C.y, 34 * z * (0.3 + u), '#ff8fa0', (1 - u) * 0.6, 2.4 * z); ctx.restore();
        break;
      }
      case 'respawn': {
        const q = Math.min(1, u * 1.4);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - u) * 0.8;
        const g = ctx.createLinearGradient(C.x - 28 * z, 0, C.x + 28 * z, 0);
        g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(0.5, 'rgba(200,245,255,0.85)'); g.addColorStop(1, 'rgba(120,220,255,0)');
        ctx.fillStyle = g; ctx.fillRect(C.x - 28 * z, C.y - 190 * z * q, 56 * z, 190 * z * q);
        this.drawRing(ctx, C.x, C.y, 40 * z * (0.3 + 0.7 * q), '#8fe6ff', (1 - u) * 0.8, 3 * z);
        ctx.restore();
        break;
      }
      case 'levelup': {
        const q = Math.min(1, u * 1.5);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(C.x - 34 * z, 0, C.x + 34 * z, 0);
        g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(0.5, `rgba(255,240,190,${0.9 * (1 - u)})`); g.addColorStop(1, 'rgba(255,200,90,0)');
        ctx.fillStyle = g; ctx.fillRect(C.x - 34 * z, C.y - 200 * z * q, 68 * z, 200 * z * q);
        this.drawRing(ctx, C.x, C.y, 58 * z * (0.25 + 0.9 * q), '#ffe08a', (1 - u) * 0.9, 4 * z);
        this.drawRing(ctx, C.x, C.y, 36 * z * (0.25 + 0.9 * q), '#ffffff', (1 - u) * 0.6, 2 * z);
        // rotating gold star
        ctx.globalAlpha = (1 - u) * 0.95; ctx.fillStyle = '#ffe9ad'; ctx.save(); ctx.translate(C.x, C.y - 86 * z - Math.sin(q * Math.PI) * 18 * z); ctx.rotate(u * 3.4);
        ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 5 * z : 13 * z, a = i * 0.6283; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.restore();
        break;
      }
      case 'evolve': {
        const q = u;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        // expanding double rings
        for (let k = 0; k < 3; k++) {
          const qu = clamp((q - k * 0.12) / 0.78, 0, 1); if (qu <= 0) continue;
          const ex = 1 - Math.pow(1 - qu, 2.4);
          this.drawRing(ctx, C.x, C.y, (40 + 140 * ex) * z, k === 1 ? (e.color2 || '#fff') : col, (1 - qu) * 0.9, (k === 0 ? 5 : 3) * z);
        }
        // pillar of light
        const beam = Math.min(1, q * 3) * (q > 0.62 ? Math.max(0, 1 - (q - 0.62) / 0.38) : 1);
        if (beam > 0) {
          const bw = 56 * z;
          const g = ctx.createLinearGradient(C.x - bw, 0, C.x + bw, 0);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, col); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.7, col); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.7 * beam; ctx.fillStyle = g; ctx.fillRect(C.x - bw, 0, bw * 2, C.y + 6 * z);
        }
        // halo behind hero
        const hr = (80 + 60 * Math.sin(Math.min(1, q * 1.4) * Math.PI)) * z;
        const gr = ctx.createRadialGradient(C.x, C.y - 66 * z, 4, C.x, C.y - 66 * z, hr);
        gr.addColorStop(0, `rgba(255,255,255,${(1 - q) * 0.75})`); gr.addColorStop(0.35, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = (1 - q * 0.5) * 0.75; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(C.x, C.y - 66 * z, hr, 0, 6.29); ctx.fill();
        // ascending wing arcs
        ctx.globalAlpha = (1 - q) * 0.85; ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 2.6 * z; ctx.lineCap = 'round';
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + q * 1.8; const r = (90 + 30 * Math.sin(q * Math.PI + i)) * z;
          ctx.beginPath(); ctx.arc(C.x, C.y - 66 * z, r, a, a + 0.42); ctx.stroke();
        }
        // crown star at top
        ctx.globalAlpha = (1 - q) * 0.95; ctx.fillStyle = '#fff0c0'; ctx.save(); ctx.translate(C.x, C.y - 190 * z - Math.sin(q * Math.PI) * 20 * z); ctx.rotate(q * 4);
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 * z : 20 * z, a = i * 0.6283; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.restore();
        break;
      }
      case 'bossSpawn': {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ex = 1 - Math.pow(1 - u, 2);
        this.drawRing(ctx, C.x, C.y, 190 * z * ex, '#d77bff', (1 - u) * 0.85, 6 * z);
        this.drawRing(ctx, C.x, C.y, 130 * z * ex, '#ffffff', (1 - u) * 0.5, 2.4 * z);
        ctx.restore();
        break;
      }
      case 'float': {
        const rise = (e.big ? 46 : 28) * z * (1 - Math.pow(1 - u, 2.2));
        const alpha = u < 0.72 ? 1 : Math.max(0, 1 - (u - 0.72) / 0.28);
        const size = Math.round((e.big ? 19 : 13) * Math.max(1.05, z));
        ctx.globalAlpha = alpha; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.font = `800 ${size}px "Cinzel", Georgia, serif`;
        const fy = C.y - 62 * z - rise;
        ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(4,6,15,0.92)'; ctx.lineWidth = Math.max(4, size * 0.26);
        ctx.strokeText(e.text || '', C.x, fy);
        const grad = ctx.createLinearGradient(0, fy - size, 0, fy + 4);
        grad.addColorStop(0, '#fff8e0'); grad.addColorStop(1, e.color || '#ffe08a');
        ctx.fillStyle = grad; ctx.fillText(e.text || '', C.x, fy);
        break;
      }
      case 'questdone': {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const ex = 1 - Math.pow(1 - u, 2.4);
        this.drawRing(ctx, C.x, C.y, 170 * z * ex, '#ffe08a', (1 - u) * 0.9, 6 * z);
        this.drawRing(ctx, C.x, C.y, 110 * z * ex, '#ffffff', (1 - u) * 0.6, 2.6 * z);
        this.drawRing(ctx, C.x, C.y, 220 * z * ex, '#ffb347', (1 - u) * 0.5, 3.4 * z);
        const beam = Math.min(1, u * 5) * Math.max(0, 1 - u);
        if (beam > 0) {
          const bw = 44 * z, g = ctx.createLinearGradient(C.x - bw, 0, C.x + bw, 0);
          g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(0.5, `rgba(255,246,207,${0.75 * beam})`); g.addColorStop(1, 'rgba(255,200,90,0)');
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(C.x - bw, C.y - 300 * z * ex, bw * 2, 300 * z * ex);
        }
        ctx.globalAlpha = Math.max(0, 1 - u * 1.2) * 0.95; ctx.fillStyle = '#fff0c0'; ctx.save();
        ctx.translate(C.x, C.y - 150 * z - Math.sin(Math.min(1, u * 1.3) * Math.PI) * 22 * z); ctx.rotate(u * 3.2);
        ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 * z : 22 * z, a = i * 0.6283; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.restore();
        break;
      }
      default: break;
    }
    ctx.restore();
  }

  drawParticles(ctx) {
    if (!this.particles.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) {
      const sp = this.worldToScreen(p.x, p.y);
      const a = clamp(p.life / (p.max * 0.7), 0, 1);
      const s = p.size * clamp(p.life / p.max * 1.5, 0.3, 1.3);
      ctx.globalAlpha = a; ctx.fillStyle = p.color;
      ctx.fillRect(sp.x - s / 2, sp.y - p.z - s / 2, s, s);
      ctx.globalAlpha = a * 0.3; ctx.fillRect(sp.x - s * 1.2, sp.y - p.z - s * 0.2, s * 2.4, s * 0.4);
    }
    ctx.restore();
  }

  drawFloaters(ctx) {
    if (!this.floaters.length) return;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const f of this.floaters) {
      const age = this.time - f.t0; if (age < 0 || age > f.ttl) continue;
      const u = age / f.ttl; const sp = this.worldToScreen(f.x, f.y);
      const rise = 26 + 38 * (1 - Math.pow(1 - u, 2));
      const y = sp.y - 86 * this.zoom - rise + f.yOff + (f.crit ? -8 : 0);
      const x = sp.x + f.vx * u;
      const pop = u < 0.14 ? 0.65 + (u / 0.14) * 0.55 : 1;
      const alpha = u > 0.68 ? clamp((1 - u) / 0.32, 0, 1) : 1;
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(f.size * pop)}px "Chakra Petch", sans-serif`;
      ctx.lineWidth = Math.max(3.2, f.size * 0.28); ctx.strokeStyle = 'rgba(3,5,12,0.92)';
      ctx.strokeText(f.text, x, y); ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
    }
    ctx.restore();
  }

  drawPings(ctx) {}

  // ------------------------------------------------------------------ minimap
  drawMinimap(canvas, state) {
    const ctx = canvas.getContext('2d'); const S = canvas.width;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.minimapBase, 0, 0, 360, 360, 0, 0, S, S);
    const k = S / 360, t = this.time / 1000;
    const P = (x, y) => { const p = this.miniPoint(x, y, 360); return { x: p.x * k, y: p.y * k }; };
    // viewport rectangle (in map space, which is the ground map squeezed)
    const cx = this.cam.x / this.gw * S, cy = this.cam.y / this.gh * S;
    const hw = (this.W / 2 / this.zoom) / this.gw * S, hh = (this.H / 2 / this.zoom) / this.gh * S;
    ctx.save();
    ctx.strokeStyle = 'rgba(230,245,255,0.35)'; ctx.lineWidth = 1.2 * k; ctx.strokeRect(cx - hw, cy - hh, hw * 2, hh * 2);
    ctx.restore();
    // NPCs (gold ring when they have a quest to give or finish)
    for (const n of G.NPCS) {
      const p = P(n.x, n.y);
      const nq = state.me ? Q.npcQuestState(n.id, state.me) : null;
      ctx.fillStyle = nq ? (nq.kind === 'turnin' ? '#fff0b8' : nq.kind === 'available' ? '#ffd24a' : n.color || '#ffd77a') : (n.color || '#ffd77a');
      ctx.strokeStyle = 'rgba(4,6,14,0.9)'; ctx.lineWidth = 1.4 * k;
      ctx.beginPath(); ctx.arc(p.x, p.y, (nq && nq.kind !== 'active' ? 4 : 3.2) * k, 0, 6.29); ctx.fill(); ctx.stroke();
      if (nq && nq.kind !== 'active') { ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.2 * k; ctx.beginPath(); ctx.arc(p.x, p.y, (6.4 + Math.sin(t * 4) * 1.2) * k, 0, 6.29); ctx.stroke(); }
    }
    if (!state.joined) return;
    // monsters
    if (state.monsters) for (const m of state.monsters.values()) {
      const d = G.MONSTERS[m.k]; const p = P(m.x, m.y);
      if (d && d.boss) {
        ctx.save(); ctx.fillStyle = '#e17bff'; ctx.shadowColor = '#c86bff'; ctx.shadowBlur = 8 * k;
        ctx.beginPath(); ctx.arc(p.x, p.y, (4.4 + Math.sin(t * 3) * 0.8) * k, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2 * k; ctx.stroke(); ctx.restore();
      } else {
        ctx.fillStyle = state.targetId === m.i ? '#ffffff' : (m.e ? '#ffd24a' : '#ff6b78');
        ctx.beginPath(); ctx.arc(p.x, p.y, (m.e ? 3.0 : 2.1) * k, 0, 6.29); ctx.fill();
      }
    }
    // raised skeletons
    if (state.summons) for (const s of state.summons.values()) {
      const p = P(s.x, s.y);
      ctx.fillStyle = '#d9c8ff'; ctx.strokeStyle = 'rgba(4,6,14,0.9)'; ctx.lineWidth = 1.2 * k;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.9 * k, 0, 6.29); ctx.fill(); ctx.stroke();
    }
    // players
    if (state.players) for (const pl of state.players.values()) {
      const isLocal = state.me && pl.i === state.me.id;
      const p = P(pl.x, pl.y);
      const col = (G.CLASS_BY_ID[pl.c] && G.CLASS_BY_ID[pl.c].color) || '#8fe6ff';
      ctx.fillStyle = isLocal ? '#ffffff' : col; ctx.strokeStyle = 'rgba(4,6,14,0.92)'; ctx.lineWidth = 1.5 * k;
      ctx.beginPath(); ctx.arc(p.x, p.y, (isLocal ? 3.6 : 2.8) * k, 0, 6.29); ctx.fill(); ctx.stroke();
      if (isLocal) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6 * k; ctx.beginPath(); ctx.arc(p.x, p.y, (6 + Math.sin(t * 3) * 1.2) * k, 0, 6.29); ctx.stroke();
      } else if (state.me && state.me.party && state.me.party.members.some((mm) => mm.id === pl.i)) {
        // party members get a green ring on the minimap
        ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.arc(p.x, p.y, 5.2 * k, 0, 6.29); ctx.stroke();
      }
    }
    // live event interactables and side activity spots
    if (state.events) for (const ev of state.events) {
      if (ev.t === 'spot') {
        const p = P(ev.x, ev.y);
        if (ev.k === 'chest') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = 'rgba(10,8,4,0.92)'; ctx.lineWidth = 1.3 * k;
          const s = 4.2 * k; ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s); ctx.restore();
        } else {
          ctx.fillStyle = ev.k === 'fish' ? '#6fe0ff' : '#9dffb0';
          ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * k, 0, 6.29); ctx.fill();
        }
        continue;
      }
      if (!ev.i && !(ev.t === 'spirit')) continue;
      const p = P(ev.x, ev.y);
      ctx.fillStyle = ev.t === 'spirit' ? (ev.c || '#9fe8ff') : '#7ff0d0';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.1 * k, 0, 6.29); ctx.fill();
    }
    // active quest targets
    if (state.me && state.me.quests) {
      for (const { quest, run } of Q.activeQuests(state.me)) {
        const pos = Q.resolveTargetPos(Q.stepTarget(quest.steps[run.step], run), G.NPCS); if (!pos) continue;
        const p = P(pos.x, pos.y); const pulse = 1 + 0.22 * Math.sin(t * 4);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = 'rgba(10,8,4,0.92)'; ctx.lineWidth = 1.6 * k; ctx.shadowColor = '#ffd24a'; ctx.shadowBlur = 8 * k;
        const s = 6.4 * k * pulse; ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s); ctx.restore();
      }
    }
  }

  // ------------------------------------------------------------------ picking
  pickMonster(sx, sy) {
    let best = null, bestScore = Infinity;
    for (const [key, pos] of this.screenPos) {
      if (key[0] !== 'm') continue;
      if (sx < pos.sx - pos.w || sx > pos.sx + pos.w) continue;
      if (sy < pos.top - 14 || sy > pos.sy + 12) continue;
      const score = Math.abs(sx - pos.sx) + Math.abs(sy - (pos.top + pos.h * 0.55)) * 0.55;
      if (score < bestScore) { bestScore = score; best = pos.id; }
    }
    return best;
  }
  pickEvent(sx, sy) {
    let best = null, bestScore = Infinity;
    for (const [key, pos] of this.screenPos) {
      if (!key.startsWith('ev|') || !pos.ev || !pos.ev.act || !pos.ev.i) continue;
      if (sx < pos.sx - pos.w || sx > pos.sx + pos.w) continue;
      if (sy < pos.top - 16 || sy > pos.sy + 14) continue;
      const score = Math.abs(sx - pos.sx) + Math.abs(sy - (pos.top + pos.h * 0.55)) * 0.55;
      if (score < bestScore) { bestScore = score; best = pos.ev; }
    }
    return best;
  }
  pickNpc(sx, sy) {
    let best = null, bestScore = Infinity;
    for (const n of G.NPCS) {
      const pos = this.screenPos.get('npc' + n.id); if (!pos) continue;
      if (sx < pos.sx - pos.w || sx > pos.sx + pos.w) continue;
      if (sy < pos.top || sy > pos.sy + 12) continue;
      const score = Math.abs(sx - pos.sx) + Math.abs(sy - (pos.top + pos.h * 0.5)) * 0.5;
      if (score < bestScore) { bestScore = score; best = n; }
    }
    return best;
  }
}

function t0Angle(seed, k) { return (seed % 100) * 0.01 + k * 2.1; }
function styleKey(style) { return style || 'slash'; }
