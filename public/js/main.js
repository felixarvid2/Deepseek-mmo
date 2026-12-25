// AETHERFALL Online - client entry: connection, state, input, game loop
import * as G from '/shared/game-data.js';
import * as Q from '/shared/quests.js';
import * as A from '/shared/activities.js';
import * as Gear from '/shared/gear.js';
import { Renderer } from './render.js';
import { EffectsLayer } from './effects.js';
import { UI } from './ui.js';
import { AudioFx } from './audio.js';
import { Soundtrack } from './music.js';

const canvas = document.getElementById('game-canvas');
const audio = new AudioFx();
const soundtrack = new Soundtrack();
const renderer = new Renderer(canvas, audio);
const fxLayer = new EffectsLayer(renderer);
let ui = null;
function playFx(name, x, y, opts) { try { fxLayer.play(name, x, y, opts); } catch (err) {} }

const state = {
  ws: null, phase: 'loading', joined: false,
  reconnectAttempts: 0, reconnectTimer: null, wsHadSession: false,
  token: null,
  me: null, players: new Map(), monsters: new Map(), summons: new Map(), boss: null, online: 1, events: [],
  targetId: null, hoverId: null, hoverNpc: null, hoverEv: null, hoverEvKey: null, pendingSkill: null, autoAttack: false,
  pendingInteract: null, pendingNpc: null,
  keys: new Set(), lastInput: { x: 0, y: 0 }, modal: null, _modalPrev: null,
  serverOffset: 0, lastSnapAt: 0, _lastFollowSend: 0, _evoSig: '',
  soundOff: false, chatHistory: [],
  joy: { active: false, x: 0, y: 0 }, touchOn: false,
};
state.now = () => Date.now() + state.serverOffset;
try { state.token = localStorage.getItem('aetherfall.token'); } catch {}
try {
  const tv = localStorage.getItem('aetherfall.touch');
  state.touchOn = tv === '1' ? true : tv === '0' ? false
    : (('ontouchstart' in window) || navigator.maxTouchPoints > 0 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
} catch { state.touchOn = false; }
const clsOfMe = () => (state.me ? G.CLASS_BY_ID[state.me.cls] || G.CLASSES[0] : G.CLASSES[0]);
const ESC = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ------------------------------------------------------------------ networking
function wsUrl() { return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'; }
function send(obj) {
  if (state.ws && state.ws.readyState === 1) { state.ws.send(JSON.stringify(obj)); return true; }
  return false;
}
function sendHello() {
  const payload = { t: 'hello' };
  if (state.token) payload.token = state.token;
  send(payload);
}
function connect() {
  clearTimeout(state.reconnectTimer); state.reconnectTimer = null;
  if (state.ws && (state.ws.readyState === 0 || state.ws.readyState === 1)) return;
  let ws;
  try { ws = new WebSocket(wsUrl()); } catch { scheduleReconnect(); return; }
  state.ws = ws;
  ws.onopen = () => { if (state.ws !== ws) return; state.reconnectAttempts = 0; sendHello(); };
  ws.onmessage = (ev) => {
    if (state.ws !== ws) return;
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    handleMessage(m);
  };
  ws.onclose = () => { if (state.ws !== ws) return; state.ws = null; onSocketClosed(); };
  ws.onerror = () => {};
}
function onSocketClosed() {
  if (state.phase === 'creating') { if (ui) ui.setCreateError('Connection lost. Reconnecting…'); }
  if (state.joined) state.phase = 'reconnecting';
  scheduleReconnect();
}
function scheduleReconnect() {
  if (state.reconnectTimer) return;
  state.reconnectAttempts += 1;
  const delay = Math.min(7000, 700 * Math.pow(1.55, Math.min(6, state.reconnectAttempts - 1)));
  if (ui) {
    ui.hideLoading();
    ui.setReconnect(true, state.joined ? 'Reconnecting to Aetheria — your hero is safe.' : 'Reconnecting to the Waygate…');
  }
  state.reconnectTimer = setTimeout(() => { state.reconnectTimer = null; connect(); }, delay);
}

function handleMessage(m) {
  switch (m.t) {
    case 'needCreate': {
      if (state.joined) toastLocal('Your saved hero was not found. Create a new wayfarer.', 'warn');
      state.token = null;
      try { localStorage.removeItem('aetherfall.token'); } catch {}
      state.joined = false; state.phase = 'create'; state.me = null; state.modal = null;
      state.players.clear(); state.monsters.clear(); state.summons.clear(); state.events = []; state.targetId = null; state.pendingSkill = null; state.keys.clear();
      state.pendingInteract = null; state.pendingNpc = null; state.hoverEv = null; state.hoverEvKey = null;
      renderer.setMode('attract'); renderer.camInit = false; renderer.fx = []; renderer.particles = []; renderer.floaters = [];
      if (ui) { ui.setReconnect(false); ui.resetCreateForm(); ui.showCreate(); }
      break;
    }
    case 'createError': {
      state.phase = 'create';
      if (ui) ui.setCreateError(m.error || 'That did not work. Try again.');
      break;
    }
    case 'welcome': onWelcome(m); break;
    case 'self': onSelf(m); break;
    case 'snap': onSnap(m); break;
    case 'fx': onFx(m.e); break;
    case 'chat': if (ui) ui.addChat(m.msg); break;
    case 'toast': if (ui) ui.toast(m.text, m.kind || 'info'); break;
    case 'online': state.online = m.n; break;
    case 'pong': break;
    default: break;
  }
}
function toastLocal(text, kind = 'info') { if (ui) ui.toast(text, kind); }

function onWelcome(m) {
  const entering = state.phase !== 'playing' || !state.joined;
  state.me = m.you; state.token = m.you.id;
  try { localStorage.setItem('aetherfall.token', m.you.id); } catch {}
  state.serverOffset = m.ts - Date.now();
  state.boss = m.boss; state.online = m.online || 1;
  state.phase = 'playing'; state.joined = true; state.wsHadSession = true;
  state.reconnectAttempts = 0;
  state.targetId = null; state.hoverId = null; state.hoverNpc = null; state.hoverEv = null; state.hoverEvKey = null; state.pendingSkill = null; state.autoAttack = false;
  state.pendingInteract = null; state.pendingNpc = null;
  state.keys.clear(); state.lastInput = { x: 0, y: 0 };
  state._evoSig = `${m.you.tier}|${m.you.level}|${m.you.jobLevel}|${m.you.credits}`;
  state._modalPrev = null;
  if (entering) {
    state.players.clear(); state.monsters.clear(); state.summons.clear(); state.events = [];
    renderer.fx = []; renderer.particles = []; renderer.floaters = [];
  }
  renderer.setMode('game'); renderer.camInit = false;
  if (ui) {
    ui.setReconnect(false);
    ui.enterGame(m.you);
    ui.renderChatHistory(m.chat || []);
  }
  if (audio.unlocked && !state.soundOff) startSound();
  soundtrack.setZone(m.you.zone || 'hub');
  if (entering) {
    setTimeout(() => {
      if (state.joined && ui) ui.toast('Click a monster to attack. Press H for the field guide.', 'info', 5200);
    }, 1100);
  }
}

function onSelf(m) {
  state.me = m.you; state.serverOffset = m.ts - Date.now();
  if (!ui || !state.joined) return;
  soundtrack.setZone(m.you.zone || 'hub');
  ui.setupHero(m.you);
  const sig = `${m.you.tier}|${m.you.level}|${m.you.jobLevel}|${m.you.credits}`;
  const sigChanged = sig !== state._evoSig; state._evoSig = sig;
  ui.refreshAscend();
  if (m.you.dead && state.modal) ui.closeModals();
  if (state.modal === 'evolve' && sigChanged) ui.renderEvolveModal();
  // respawn: drop any stale local movement
  if (m.you.dead) { state.keys.clear(); state.pendingSkill = null; state.autoAttack = false; state.pendingInteract = null; state.pendingNpc = null; }
}

function onSnap(m) {
  state.serverOffset = m.ts - Date.now();
  state.lastSnapAt = performance.now();
  state.boss = m.boss;
  const seenP = new Set();
  for (const d of m.p) {
    seenP.add(d.i);
    let e = state.players.get(d.i);
    if (!e) { e = { rx: d.x, ry: d.y }; state.players.set(d.i, e); }
    e.i = d.i; e.n = d.n; e.c = d.c; e.t = d.t; e.l = d.l; e.x = d.x; e.y = d.y; e.h = d.h; e.m = d.m; e.v = d.v; e.f = d.f;
  }
  for (const id of [...state.players.keys()]) if (!seenP.has(id)) state.players.delete(id);

  const seenM = new Set();
  for (const d of m.m) {
    seenM.add(d.i);
    let e = state.monsters.get(d.i);
    if (!e) { e = { rx: d.x, ry: d.y }; state.monsters.set(d.i, e); }
    e.i = d.i; e.k = d.k; e.x = d.x; e.y = d.y; e.h = d.h; e.m = d.m; e.v = d.v; e.f = d.f; e.tid = d.t; e.e = d.e || 0;
    e.n = d.n || null; e.sm = d.sm || 1; e.w = d.w || 0; e.q = d.q || 0; e.rf = d.rf || 0; e.rw = d.rw || 0; e.rl = d.rl || 0;
  }
  for (const id of [...state.monsters.keys()]) if (!seenM.has(id)) state.monsters.delete(id);

  const seenS = new Set();
  for (const d of m.s || []) {
    seenS.add(d.i);
    let e = state.summons.get(d.i);
    if (!e) { e = { rx: d.x, ry: d.y }; state.summons.set(d.i, e); }
    e.i = d.i; e.o = d.o; e.x = d.x; e.y = d.y; e.v = d.v; e.f = d.f;
  }
  for (const id of [...state.summons.keys()]) if (!seenS.has(id)) state.summons.delete(id);
  state.events = Array.isArray(m.ev) ? m.ev : [];

  if (state.targetId && !state.monsters.has(state.targetId)) {
    state.targetId = null; state.autoAttack = false; state.pendingSkill = null;
  }
  if (state.hoverId && !state.monsters.has(state.hoverId)) { state.hoverId = null; ui && ui.hideTooltip(); }
  updateMusic();

  // pending targeted skill: walk into range, then cast
  if (state.pendingSkill && state.me && !state.me.dead) {
    const ps = state.pendingSkill, m2 = state.monsters.get(ps.targetId);
    const local = state.players.get(state.me.id);
    const sk = clsOfMe().skills[ps.slot - 1];
    if (!m2 || !local || !sk) { state.pendingSkill = null; }
    else {
      const d = Math.hypot(local.x - m2.x, local.y - m2.y);
      if (d <= sk.range + 0.25) {
        send({ t: 'act', slot: ps.slot, target: m2.i });
        state.pendingSkill = null;
      } else if (d > 25) {
        state.pendingSkill = null; state.targetId = null; state.autoAttack = false;
        toastLocal('That foe is too far away.', 'warn');
      } else {
        const perf = performance.now();
        if (perf - state._lastFollowSend > 650) {
          state._lastFollowSend = perf;
          send({ t: 'follow', id: m2.i, attack: false, stopRange: Math.min(12.4, Math.max(1.0, sk.range - 0.3)) });
        }
      }
    }
  }
}

// Effekseer effects that match each cast style (projectile, slash, nova, ward, heal).
function castParticles(e) {
  const tx = e.tx !== undefined ? e.tx : e.x, ty = e.ty !== undefined ? e.ty : e.y;
  const st = e.style;
  if (st === 'summon') {
    playFx('tornado', e.x, e.y, { scale: 0.6, ttl: 900 });
    playFx('ring', e.x, e.y, { scale: 0.55, ttl: 900 });
  } else if (st === 'heal' || st === 'ward' || st === 'protocol' || st === 'flask') {
    playFx('ward', tx, ty, { scale: st === 'protocol' ? 1.45 : st === 'heal' ? 1.15 : 0.95, ttl: 950 });
    if (st === 'protocol') playFx('ring', tx, ty, { scale: 0.8, ttl: 1400 });
  } else if (st === 'nova' || st === 'rain' || st === 'supernova' || st === 'singularity' || st === 'judgement' || st === 'bossSlam') {
    const fxX = st === 'bossSlam' ? e.x : tx, fxY = st === 'bossSlam' ? e.y : ty;
    const big = st === 'supernova' || st === 'judgement' || st === 'singularity';
    playFx('tornado', fxX, fxY, { scale: big ? 1.25 : 0.95, ttl: 1700 });
    if (big) playFx('fireworks', fxX, fxY, { scale: 1.2, ttl: 1300 });
    if (st === 'rain' || big || st === 'bossSlam') playFx('ring', fxX, fxY, { scale: big ? 1.2 : st === 'bossSlam' ? 1.5 : 0.95, ttl: 1500 });
  } else if (st === 'dash') {
    playFx('ring', e.x, e.y, { scale: 0.55, ttl: 1000 });
  } else if (st === 'slash' || st === 'twin' || st === 'cuts' || st === 'cleave' || st === 'bolt' || st === 'barrage' || st === 'arrow' || st === 'volley' || st === 'mark') {
    playFx('burst', tx, ty, { scale: st === 'cleave' || st === 'barrage' ? 1.0 : 0.8, ttl: 850 });
  } else if (st === 'mhit' || st === 'bossBite') {
    playFx('ring', e.x, e.y, { scale: 0.42, ttl: 900 });
  }
}

function onFx(e) {
  if (!e || !ui) return;
  switch (e.type) {
    case 'ping': {
      renderer.addPing(e.x, e.y, e.color || '#8fe6ff');
      playFx('ring', e.x, e.y, { scale: 0.42, ttl: 1100, fade: 450 });
      break;
    }
    case 'cast': {
      renderer.addCastFx(e, state);
      castParticles(e);
      audio.cast(e.style);
      break;
    }
    case 'hit': {
      renderer.addHit(e, state);
      playFx('burst', e.x, e.y, { scale: e.crit ? 1.3 : 0.8, ttl: e.crit ? 950 : 750 });
      if (e.crit) playFx('fireworks', e.x, e.y, { scale: 0.75, ttl: 950 });
      if (e.kind === 'player') audio.hit(!!e.crit);
      else if (state.me && e.pid === state.me.id) {
        const total = (e.amt || 0) + (e.absorbed || 0);
        audio.hurt(total); ui.hurt(total > 30 ? 1.6 : 1);
      }
      break;
    }
    case 'mdeath': {
      renderer.addDeathFx(e); audio.death(!!e.boss);
      playFx('burst', e.x, e.y, { scale: e.boss ? 2.4 : e.elite ? 1.6 : 1.0, ttl: e.boss ? 1500 : 1000 });
      if (e.boss || e.elite) {
        playFx('ring', e.x, e.y, { scale: e.boss ? 1.8 : 1.1, ttl: 1700 });
        playFx('fireworks', e.x, e.y, { scale: e.boss ? 2.0 : 1.2 });
      }
      if (e.boss) playFx('tornado', e.x, e.y, { scale: 1.8, ttl: 1800 });
      if (e.boss && !e.quest) setTimeout(() => { if (state.joined) ui.toast('The Aether Leviathan falls! The rifts calm for a while.', 'levelup', 5200); }, 350);
      break;
    }
    case 'raise': {
      playFx('tornado', e.x, e.y, { scale: 0.5, ttl: 900 });
      playFx('ring', e.x, e.y, { scale: 0.42, ttl: 850 });
      renderer.burst(e.x, e.y, 16, { colors: ['#b48cff', '#e8ddff', '#ffffff'], speed: 1.5, up: 130, size: 2.8, life: 0.75, gravity: 140, spread: 0.4 });
      audio.tone(180, 0.22, 'sawtooth', 0.1, 90); audio.tone(520, 0.16, 'triangle', 0.05, 260, 0.04);
      break;
    }
    case 'vanish': {
      renderer.burst(e.x, e.y, 12, { colors: [e.color || '#b48cff', '#ffffff', '#8d9bbd'], speed: 1.0, up: 110, size: 2.4, life: 0.7, gravity: 180, spread: 0.35 });
      break;
    }
    case 'float': renderer.addFloatFx(e); break;
    case 'whiteout': renderer.addWhiteoutFx(e); break;
    case 'questdone': {
      renderer.addQuestDoneFx(e); audio.quest();
      playFx('ring', e.x, e.y, { scale: 1.25, ttl: 1700 });
      playFx('fireworks', e.x, e.y, { scale: 1.5 });
      if (state.me && e.pid === state.me.id) ui.flash('rgba(255,236,170,0.5)');
      break;
    }
    case 'death': {
      renderer.addPlayerDeathFx(e);
      playFx('burst', e.x, e.y, { scale: 1.5, ttl: 1200 });
      playFx('ring', e.x, e.y, { scale: 0.9, ttl: 1400 });
      if (state.me && e.pid === state.me.id) {
        audio.playerFall(); if (state.modal) ui.closeModals();
        state.keys.clear(); resetJoy(); state.pendingSkill = null; state.autoAttack = false;
        state.lastInput = { x: 0, y: 0 }; send({ t: 'input', x: 0, y: 0 });
      }
      break;
    }
    case 'respawn':
      renderer.addRespawn(e);
      playFx('ring', e.x, e.y, { scale: 0.9, ttl: 1500 });
      playFx('ward', e.x, e.y, { scale: 1.0 });
      break;
    case 'levelup': {
      renderer.addLevelUp(e);
      playFx('ring', e.x, e.y, { scale: 0.95, ttl: 1600 });
      playFx('fireworks', e.x, e.y, { scale: 1.15 });
      if (state.me && e.pid === state.me.id) { audio.levelUp(); ui.flash('rgba(255,236,170,0.5)'); }
      break;
    }
    case 'evolve': {
      renderer.addEvolve(e); audio.evolve();
      playFx('ring', e.x, e.y, { scale: 1.5, ttl: 1800 });
      playFx('tornado', e.x, e.y, { scale: 1.35, ttl: 1900 });
      playFx('fireworks', e.x, e.y, { scale: 1.65, ttl: 1500 });
      if (state.me && e.pid === state.me.id) {
        ui.flash('rgba(255,240,200,0.6)'); ui.closeModals(); state.pendingSkill = null;
        const cls = G.CLASS_BY_ID[e.cls] || clsOfMe();
        ui.celebrate(e.title, `${cls.tiers[e.tier - 1].title} · Tier ${G.TIER_ROMAN[e.tier - 1] || e.tier}`);
      } else {
        ui.toast(`${e.name} transcended into ${e.title}!`, 'reward', 5000);
      }
      break;
    }
    case 'splash': {
      renderer.addPing(e.x, e.y, e.color || '#8fe6ff');
      if (e.phase === 'cast') playFx('ring', e.x, e.y, { scale: 0.36, ttl: 1000 });
      else if (e.phase === 'bite') { playFx('ring', e.x, e.y, { scale: 0.55, ttl: 1300 }); playFx('fireworks', e.x, e.y, { scale: 0.7, ttl: 1100 }); }
      else if (e.phase === 'catch') { playFx('fireworks', e.x, e.y, { scale: 0.95, ttl: 1300 }); playFx('ring', e.x, e.y, { scale: 0.6, ttl: 1400 }); }
      if (e.phase === 'bite') {
        renderer.addFloater(e.x, e.y, 'Bite!', '#ffe08a', 18, 1200, 0.4);
        audio.tone(980, 0.12, 'triangle', 0.16, 1320); audio.tone(1320, 0.14, 'triangle', 0.12, 1560, 0.09);
        if (state.me && Math.hypot((localEntity() || e).x - e.x, (localEntity() || e).y - e.y) < 8) ui.flash('rgba(255,236,170,0.22)');
      } else if (e.phase === 'catch') {
        audio.quest();
      } else if (e.phase === 'miss') {
        audio.uiError();
      } else {
        audio.noise(0.22, 0.08, 900, 0, 1);
      }
      break;
    }
    case 'bossSpawn': {
      renderer.addBossSpawn(e);
      playFx('tornado', e.x, e.y, { scale: 2.0, ttl: 1900 });
      playFx('ring', e.x, e.y, { scale: 1.7, ttl: 1800 });
      playFx('fireworks', e.x, e.y, { scale: 1.6, ttl: 1400 });
      audio.tone(82, 0.9, 'sawtooth', 0.2, 140); audio.noise(0.8, 0.16, 360, 0, 0.5);
      ui.toast('The Aether Leviathan rises again in the Umbral Chasm!', 'danger', 5600);
      break;
    }
    default: break;
  }
}

// ------------------------------------------------------------------ input helpers
function sendInput(x, y) {
  if (state.lastInput.x === x && state.lastInput.y === y) return;
  state.lastInput = { x, y }; send({ t: 'input', x, y });
}
function clearKeys() { state.keys.clear(); }
function stopAllMovement() {
  clearKeys(); resetJoy(); state.pendingSkill = null; state.autoAttack = false; state.pendingInteract = null; state.pendingNpc = null;
  state.lastInput = { x: 0, y: 0 }; send({ t: 'input', x: 0, y: 0 });
  const p = state.me ? state.players.get(state.me.id) : null;
  if (p && state.joined) send({ t: 'moveTo', x: p.x, y: p.y });
}
function refreshMoveInput() {
  if (!state.joined || !state.me || state.me.dead) return;
  state.pendingInteract = null; state.pendingNpc = null;
  const k = state.keys;
  const right = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
  const up = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  let wx = right - up, wy = -right - up;
  // on-screen stick: screen vector (x right, y down) on the isometric ground
  if (state.joy.active) { wx += state.joy.x + state.joy.y; wy += -state.joy.x + state.joy.y; }
  const len = Math.hypot(wx, wy);
  if (len > 1) { wx /= len; wy /= len; }
  if (Math.hypot(wx, wy) < 0.05) { wx = 0; wy = 0; }
  if (Math.abs(wx) > 0.001 || Math.abs(wy) > 0.001) {
    if (state.pendingSkill) state.pendingSkill = null;
    if (state.autoAttack) state.autoAttack = false;
  }
  state.lastInput = { x: wx, y: wy }; send({ t: 'input', x: wx, y: wy });
}
function resetJoy() {
  state.joy = { active: false, x: 0, y: 0 };
  const knob = document.getElementById('joy-knob');
  if (knob) knob.style.transform = 'translate(0px, 0px)';
}
function applyTouchMode() {
  document.body.classList.toggle('touch-on', !!state.touchOn);
  if (ui) ui.setTouch(!!state.touchOn);
}
function toggleTouch() {
  state.touchOn = !state.touchOn;
  try { localStorage.setItem('aetherfall.touch', state.touchOn ? '1' : '0'); } catch {}
  if (!state.touchOn) { resetJoy(); if (state.joined && state.me && !state.me.dead) refreshMoveInput(); }
  applyTouchMode();
  if (ui) ui.toast(state.touchOn ? 'Touch controls on. Use the stick at the bottom-left and the buttons at the bottom-right.' : 'Touch controls off.', 'info', 3000);
}
function localEntity() { return state.me ? state.players.get(state.me.id) : null; }
function clearTarget() {
  state.targetId = null; state.autoAttack = false; state.pendingSkill = null;
}
function setTarget(id, attack = true) {
  if (!state.joined || !state.me || state.me.dead) return false;
  const m = state.monsters.get(id); if (!m) return false;
  const local = localEntity();
  if (local && Math.hypot(local.x - m.x, local.y - m.y) > 26) { toastLocal('That foe is too far away. Move closer.', 'warn'); return false; }
  state.targetId = id; state.pendingSkill = null; state.autoAttack = !!attack;
  if (attack) {
    clearKeys();
    send({ t: 'follow', id, attack: true, stopRange: state.me.range });
    state._lastFollowSend = performance.now();
  }
  return true;
}
function nearestMonster(maxDist = 15) {
  const local = localEntity(); if (!local) return null;
  let best = null, bd = maxDist;
  for (const m of state.monsters.values()) {
    if (m.h <= 0) continue;
    const d = Math.hypot(local.x - m.x, local.y - m.y);
    const def = G.MONSTERS[m.k]; const lim = def && def.boss ? Math.min(maxDist, 12) : maxDist;
    if (d < bd && d <= lim) { bd = d; best = m; }
  }
  return best;
}
function basicAttack() {
  if (!state.joined || !state.me || state.me.dead || state.modal) return;
  let m = state.targetId ? state.monsters.get(state.targetId) : null;
  if (!m) m = nearestMonster(15);
  if (!m) { toastLocal('No foe nearby. Click a monster or walk into the wilds.', 'info'); audio.uiError(); return; }
  setTarget(m.i, true);
}
function cycleTarget() {
  if (!state.joined || !state.me || state.me.dead) return;
  const local = localEntity(); if (!local) return;
  const list = [...state.monsters.values()].filter((m) => m.h > 0 && Math.hypot(local.x - m.x, local.y - m.y) <= 20)
    .map((m) => ({ m, d: Math.hypot(local.x - m.x, local.y - m.y) + (G.MONSTERS[m.k] && G.MONSTERS[m.k].boss ? 18 : 0) }))
    .sort((a, b) => a.d - b.d).map((o) => o.m);
  if (!list.length) { toastLocal('No monsters in range. Follow a road out of Nexus Haven.', 'info'); return; }
  let idx = list.findIndex((m) => m.i === state.targetId);
  const next = list[(idx + 1) % list.length];
  setTarget(next.i, true);
}
function triggerSkill(n) {
  if (!state.joined || !state.me || state.modal) return;
  if (state.me.dead) return;
  const cls = clsOfMe(), sk = cls.skills[n - 1]; if (!sk) return;
  if (sk.unlockTier > state.me.tier - 1) {
    toastLocal(`${sk.name} unlocks as ${cls.tiers[sk.unlockTier].name} (Tier ${G.TIER_ROMAN[sk.unlockTier]}).`, 'warn');
    audio.uiError(); return;
  }
  const now = state.now();
  if ((state.me.cd[n] || 0) > now) return;
  if (state.me.sp < sk.mana) { toastLocal('Not enough Aether (SP).', 'warn'); audio.uiError(); return; }
  if (sk.target === 'none') {
    clearKeys(); state.pendingSkill = null; state.autoAttack = false;
    send({ t: 'act', slot: n, target: state.targetId });
    audio.uiClick(); return;
  }
  const m = state.targetId ? state.monsters.get(state.targetId) : null;
  if (!m || m.h <= 0) { toastLocal('Pick an enemy target first — click a foe or press Space.', 'warn'); audio.uiError(); return; }
  const local = localEntity(); if (!local) return;
  const d = Math.hypot(local.x - m.x, local.y - m.y);
  if (d > 25) { toastLocal('That foe is too far away. Move closer.', 'warn'); return; }
  if (d <= sk.range + 0.25) {
    clearKeys(); state.pendingSkill = null; state.autoAttack = false;
    send({ t: 'act', slot: n, target: m.i }); audio.uiClick(); return;
  }
  clearKeys();
  state.autoAttack = false;
  state.pendingSkill = { slot: n, targetId: m.i };
  state._lastFollowSend = performance.now();
  send({ t: 'follow', id: m.i, attack: false, stopRange: Math.min(12.4, Math.max(1.0, sk.range - 0.3)) });
  audio.uiClick();
}
function useFlask() {
  if (!state.joined || !state.me || state.me.dead || state.modal) return;
  if ((state.me.flaskReadyAt || 0) > state.now()) return;
  send({ t: 'flask' }); audio.uiClick();
}
function handleE() {
  if (!state.joined || !state.me || state.me.dead) return;
  if (state.modal === 'evolve') { ui.closeModals(); return; }
  ui.openEvolve(); audio.uiClick();
}
function toggleSound() {
  state.soundOff = !state.soundOff;
  audio.setEnabled(!state.soundOff);
  soundtrack.setMuted(state.soundOff);
  if (ui) ui.setSound(!state.soundOff);
  if (!state.soundOff && state.joined) { audio.unlock(); startSound(); }
}
// Tone.js music is the main bed; the old synth drone is only a fallback if Tone cannot start.
function startSound() {
  if (state.soundOff || !audio.unlocked) return;
  soundtrack.start().then((ok) => { if (!ok && !state.soundOff) audio.startAmbient(); });
}
// Picks the music layer from the current situation: 0 exploring, 1 fighting, 2 scripted event or boss.
function updateMusic() {
  const me = state.me, local = localEntity();
  let level = 0;
  if (me && local && !me.dead) {
    soundtrack.setZone(G.zoneAt(local.x, local.y));
    for (const e of state.events) {
      if (e.o === me.id && Math.hypot(e.x - local.x, e.y - local.y) < 16) { level = 2; break; }
    }
    if (!level && state.boss && state.boss.alive && Math.hypot(state.boss.x - local.x, state.boss.y - local.y) < 16) level = 2;
    if (!level && state.targetId) level = 1;
    if (!level) {
      for (const mon of state.monsters.values()) {
        if (mon.h > 0 && mon.tid === me.id && Math.hypot(mon.x - local.x, mon.y - local.y) < 14) { level = 1; break; }
      }
    }
  }
  soundtrack.setIntensity(level);
}
function lyraSpot() {
  const n = G.EVOLVE_NPC;
  const cands = [[1.5, 0.4], [1.2, 1.3], [0.2, 1.7], [-0.9, 1.5], [-1.6, 0.2], [1.8, -0.6], [0, -1.8], [0.9, -1.5]];
  for (const [dx, dy] of cands) {
    const x = n.x + dx, y = n.y + dy;
    if (G.isWalkable(x, y, 0.32) && G.zoneAt(x, y) === 'hub') return { x, y };
  }
  return { x: n.x + 1.6, y: n.y + 0.4 };
}
function walkToLyra(notify = true) {
  if (!state.joined || !state.me || state.me.dead) return;
  const local = localEntity(); const n = G.EVOLVE_NPC;
  if (local && Math.hypot(local.x - n.x, local.y - n.y) <= 5.2) { ui.openEvolve(); return; }
  const spot = lyraSpot();
  clearKeys(); state.pendingSkill = null; state.autoAttack = false;
  send({ t: 'moveTo', x: spot.x, y: spot.y });
  renderer.addPing(spot.x, spot.y, '#ffd67e');
  if (notify) ui.toast('Walking to Fate Weaver Lyra in Nexus Haven…', 'info', 3200);
  audio.uiClick();
}
// ------------------------------------------------------------------ quest interactions
function evKey(ev) { return `${ev.q || ''}|${ev.r || ev.t || ''}|${ev.x}|${ev.y}`; }
function npcQuestAt(npc) { return state.me ? Q.npcQuestState(npc.id, state.me) : null; }
function npcTalkSpot(npc) {
  const cands = [[1.4, 0.4], [-1.4, 0.4], [0.2, 1.4], [0.2, -1.4], [1.2, 1.2], [-1.2, 1.2]];
  for (const [dx, dy] of cands) { const x = npc.x + dx, y = npc.y + dy; if (G.isWalkable(x, y, 0.32)) return { x, y }; }
  return { x: npc.x + 1.4, y: npc.y + 0.4 };
}
function interactEvent(ev) {
  if (!state.joined || !state.me || state.me.dead || state.modal || !ev || !ev.act) return;
  const local = localEntity(); if (!local) return;
  if (Math.hypot(local.x - ev.x, local.y - ev.y) > 2.9) {
    walkTo(ev.x, ev.y, '#ffd67e');
    state.pendingInteract = { q: ev.q, r: ev.r || undefined, t: ev.t, x: ev.x, y: ev.y, until: performance.now() + 12000 };
    return;
  }
  audio.uiClick(); state.pendingInteract = null;
  if (ev.act === 'collect') { clearKeys(); state.autoAttack = false; state.targetId = null; send({ t: 'collect', id: ev.r }); return; }
  send({ t: 'q', action: 'interact', id: ev.q, role: ev.r || undefined, target: ev.t });
}
function talkNpc(npc, speakIfIdle) {
  if (!state.joined || !state.me || state.me.dead || !npc) return;
  const qs = npcQuestAt(npc);
  const local = localEntity();
  const near = local && Math.hypot(local.x - npc.x, local.y - npc.y) <= 6.2;
  if (qs) {
    if (!near) {
      const spot = npcTalkSpot(npc); clearKeys(); state.pendingSkill = null; state.autoAttack = false; state.targetId = null;
      send({ t: 'moveTo', x: spot.x, y: spot.y }); renderer.addPing(spot.x, spot.y, '#ffd67e');
      state.pendingNpc = { id: npc.id, until: performance.now() + 12000 };
      ui.toast(`Walking to ${npc.name}…`, 'info', 2600); audio.uiClick();
      return;
    }
    state.pendingNpc = null; audio.uiClick(); ui.openQuestDialog(npc);
    return;
  }
  if (npc.role === 'evolve') {
    if (near) { audio.uiClick(); ui.openEvolve(); }
    else walkToLyra(true);
    return;
  }
  if (npc.role === 'bounty') {
    if (!near) {
      const spot = npcTalkSpot(npc); clearKeys(); state.pendingSkill = null; state.autoAttack = false; state.targetId = null;
      send({ t: 'moveTo', x: spot.x, y: spot.y }); renderer.addPing(spot.x, spot.y, '#ffb25e');
      state.pendingNpc = { id: npc.id, until: performance.now() + 12000 };
      ui.toast(`Walking to ${npc.name}…`, 'info', 2600); audio.uiClick();
      return;
    }
    state.pendingNpc = null; audio.uiClick(); ui.openBountyDialog(npc);
    return;
  }
  if (npc.role === 'rift') {
    if (!near) {
      const spot = npcTalkSpot(npc); clearKeys(); state.pendingSkill = null; state.autoAttack = false; state.targetId = null;
      send({ t: 'moveTo', x: spot.x, y: spot.y }); renderer.addPing(spot.x, spot.y, '#c9a6ff');
      state.pendingNpc = { id: npc.id, until: performance.now() + 12000 };
      ui.toast(`Walking to ${npc.name}…`, 'info', 2600); audio.uiClick();
      return;
    }
    state.pendingNpc = null; audio.uiClick(); ui.openRiftDialog(npc);
    return;
  }
  if (speakIfIdle) { audio.uiClick(); ui.toast(`${npc.name}: “${npc.line}”`, 'info', 7200); }
}
function useTouchUse() {
  if (!state.joined || !state.me || state.me.dead || state.modal) return;
  if (state.me.fishing) { send({ t: 'fish', action: 'reel' }); audio.uiClick(); return; }
  useInteract();
}
function useInteract() {
  if (!state.joined || !state.me || state.me.dead || state.modal) return;
  const local = localEntity(); if (!local) return;
  const npcs = G.NPCS.map((n) => ({ n, d: Math.hypot(local.x - n.x, local.y - n.y) })).filter((o) => o.d <= 6.2).sort((a, b) => a.d - b.d);
  for (const { n } of npcs) { if (npcQuestAt(n) || n.role === 'evolve' || n.role === 'bounty' || n.role === 'rift') { talkNpc(n, true); return; } }
  const evs = state.events.filter((e) => e.act && e.i).map((e) => ({ e, d: Math.hypot(local.x - e.x, local.y - e.y) })).filter((o) => o.d <= 3.4).sort((a, b) => a.d - b.d);
  if (evs.length) { interactEvent(evs[0].e); return; }
  const far = state.events.filter((e) => e.act && e.i).map((e) => ({ e, d: Math.hypot(local.x - e.x, local.y - e.y) })).sort((a, b) => a.d - b.d)[0];
  if (far && far.d <= 16) { toastLocal(`${far.e.n || 'Objective'}: walk closer to interact.`, 'info'); renderer.addPing(far.e.x, far.e.y, '#ffd67e'); return; }
  if (npcs.length) { talkNpc(npcs[0].n, true); return; }
  toastLocal('Nothing to interact with here. Look for a gold ! or a glowing objective.', 'info');
}
function processPending() {
  if (!state.joined || !state.me || state.me.dead || state.modal) return;
  const local = localEntity(); if (!local) return;
  const nowP = performance.now();
  const pi = state.pendingInteract;
  if (pi) {
    const ev = nowP > pi.until ? null : state.events.find((e) => e.q === pi.q && (e.r || undefined) === pi.r && e.t === pi.t && Math.abs(e.x - pi.x) < 0.6 && Math.abs(e.y - pi.y) < 0.6);
    if (!ev || !ev.act) state.pendingInteract = null;
    else if (Math.hypot(local.x - ev.x, local.y - ev.y) <= 2.9) {
      state.pendingInteract = null; audio.uiClick();
      if (ev.act === 'collect') { clearKeys(); state.autoAttack = false; state.targetId = null; send({ t: 'collect', id: ev.r }); }
      else send({ t: 'q', action: 'interact', id: ev.q, role: ev.r || undefined, target: ev.t });
    }
  }
  const pn = state.pendingNpc;
  if (pn) {
    const npc = nowP > pn.until ? null : G.NPCS.find((n) => n.id === pn.id);
    if (!npc || !(npcQuestAt(npc) || npc.role === 'bounty' || npc.role === 'evolve' || npc.role === 'rift')) state.pendingNpc = null;
    else if (Math.hypot(local.x - npc.x, local.y - npc.y) <= 6.2) {
      state.pendingNpc = null; audio.uiClick();
      if (npc.role === 'bounty') ui.openBountyDialog(npc);
      else if (npc.role === 'rift' && !npcQuestAt(npc)) ui.openRiftDialog(npc);
      else if (npc.role === 'evolve' && !npcQuestAt(npc)) ui.openEvolve();
      else ui.openQuestDialog(npc);
    }
  }
}
function walkTo(wx, wy, color = '#8fe6ff') {
  if (!Number.isFinite(wx) || !Number.isFinite(wy)) return;
  wx = Math.max(2.4, Math.min(G.MAP.N - 2.4, wx)); wy = Math.max(2.4, Math.min(G.MAP.N - 2.4, wy));
  let spot = null;
  if (G.isWalkable(wx, wy, 0.3)) spot = { x: wx, y: wy };
  else {
    let best = null, bd = Infinity;
    for (let r = 0.7; r <= 5; r += 0.7) {
      for (let a = 0; a < 12; a++) {
        const x = wx + Math.cos(a * 0.5236) * r, y = wy + Math.sin(a * 0.5236) * r;
        if (G.isWalkable(x, y, 0.3)) { const d = Math.hypot(x - wx, y - wy); if (d < bd) { bd = d; best = { x, y }; } }
      }
      if (best) break;
    }
    spot = best;
  }
  if (!spot) { toastLocal('You cannot reach that place.', 'warn'); return; }
  clearKeys(); state.pendingSkill = null; state.autoAttack = false; state.targetId = null;
  send({ t: 'moveTo', x: spot.x, y: spot.y });
  renderer.addPing(spot.x, spot.y, color); audio.uiClick();
}

// ------------------------------------------------------------------ DOM input
function setupInput() {
  window.addEventListener('keydown', (e) => {
    const ae = document.activeElement;
    const typing = ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA');
    if (typing) return;
    const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (moveKeys.includes(e.code) || e.code === 'Space' || e.code === 'Tab') e.preventDefault();
    if (e.repeat) return;
    if (!state.joined || state.phase !== 'playing') return;
    if (state.modal) {
      if (e.code === 'Escape') { ui.closeModals(); }
      else if (e.code === 'KeyH' && state.modal === 'help') ui.closeModals();
      else if (e.code === 'KeyJ' && state.modal === 'journal') ui.closeModals();
      else if (e.code === 'KeyG' && state.modal === 'gear') ui.closeModals();
      else if (e.code === 'KeyK' && state.modal === 'forge') ui.closeModals();
      else if (e.code === 'KeyP' && state.modal === 'party') ui.closeModals();
      return;
    }
    // while a line is in the water, F or Space reels it in
    if (state.me && state.me.fishing) {
      if (e.code === 'KeyF' || e.code === 'Space') { e.preventDefault(); send({ t: 'fish', action: 'reel' }); audio.uiClick(); return; }
      if (e.code === 'Escape') { send({ t: 'fish', action: 'cancel' }); return; }
    }
    switch (e.code) {
      case 'Escape':
        if (state.targetId || state.autoAttack) clearTarget();
        else { stopAllMovement(); }
        break;
      case 'Enter': e.preventDefault(); ui.toggleChat(true); audio.uiClick(); break;
      case 'KeyH': ui.toggleHelp(); stopAllMovement(); break;
      case 'KeyM': toggleSound(); break;
      case 'KeyE': handleE(); break;
      case 'KeyF': useInteract(); break;
      case 'KeyJ': ui.toggleJournal(); break;
      case 'KeyG': ui.toggleGear(); break;
      case 'KeyK': ui.toggleForge(); break;
      case 'KeyP': ui.togglePartyModal(); break;
      case 'KeyR': useFlask(); break;
      case 'Space': basicAttack(); break;
      case 'Tab': cycleTarget(); break;
      case 'Digit1': triggerSkill(1); break;
      case 'Digit2': triggerSkill(2); break;
      case 'Digit3': triggerSkill(3); break;
      case 'Digit4': triggerSkill(4); break;
      case 'Digit5': triggerSkill(5); break;
      default:
        if (moveKeys.includes(e.code)) {
          if (state.me && state.me.dead) break;
          if (!state.keys.has(e.code)) { state.keys.add(e.code); refreshMoveInput(); }
        }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (state.keys.delete(e.code)) refreshMoveInput();
  });
  window.addEventListener('blur', () => {
    if (state.keys.size) { state.keys.clear(); if (state.joined && state.me) { state.lastInput = { x: 0, y: 0 }; send({ t: 'input', x: 0, y: 0 }); } }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.keys.size) { state.keys.clear(); if (state.joined && state.me) { state.lastInput = { x: 0, y: 0 }; send({ t: 'input', x: 0, y: 0 }); } }
  });

  // chat focus stops movement
  if (ui.el.chatInput) {
    ui.el.chatInput.addEventListener('focus', () => {
      if (state.keys.size) { state.keys.clear(); if (state.joined && state.me && !state.me.dead) { state.lastInput = { x: 0, y: 0 }; send({ t: 'input', x: 0, y: 0 }); } }
    });
  }

  // canvas mouse
  const clearHover = () => {
    if (state.hoverId !== null || state.hoverNpc !== null || state.hoverEvKey !== null) { state.hoverId = null; state.hoverNpc = null; state.hoverEv = null; state.hoverEvKey = null; canvas.style.cursor = 'default'; }
    if (ui) ui.hideTooltip();
  };
  canvas.addEventListener('mousemove', (e) => {
    if (!state.joined || state.phase !== 'playing' || state.modal || (state.me && state.me.dead)) { clearHover(); return; }
    const rect = canvas.getBoundingClientRect(); const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const mid = renderer.pickMonster(sx, sy);
    const ev = mid ? null : renderer.pickEvent(sx, sy);
    const npc = mid || ev ? null : renderer.pickNpc(sx, sy);
    const hid = mid || null, nid = npc ? npc.id : null, ekey = ev ? evKey(ev) : null;
    if (hid !== state.hoverId || nid !== state.hoverNpc || ekey !== state.hoverEvKey) {
      state.hoverId = hid; state.hoverNpc = nid; state.hoverEv = ev; state.hoverEvKey = ekey;
      canvas.style.cursor = mid ? 'crosshair' : (npc || ev) ? 'pointer' : 'default';
      if (mid) { const m = state.monsters.get(mid); if (m) ui.showMonsterTooltip(m, e.clientX, e.clientY); else ui.hideTooltip(); }
      else if (ev) ui.showEventTooltip(ev, e.clientX, e.clientY);
      else if (npc) ui.showNpcTooltip(npc, e.clientX, e.clientY);
      else ui.hideTooltip();
    } else if (mid || ev || npc) ui.moveTooltip(e.clientX, e.clientY);
  });
  canvas.addEventListener('mouseleave', clearHover);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('click', (e) => {
    if (!state.joined || state.phase !== 'playing' || !state.me) return;
    const ae = document.activeElement; if (ae && ae.tagName === 'INPUT') ae.blur();
    if (state.modal || state.me.dead) return;
    const rect = canvas.getBoundingClientRect(); const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    const mid = renderer.pickMonster(sx, sy);
    if (mid) { setTarget(mid, true); audio.uiClick(); return; }
    const ev = renderer.pickEvent(sx, sy);
    if (ev) { interactEvent(ev); return; }
    const npc = renderer.pickNpc(sx, sy);
    if (npc) { talkNpc(npc, true); return; }
    const w = renderer.screenToWorld(sx, sy);
    if (w.x < 2 || w.x > G.MAP.N - 2 || w.y < 2 || w.y > G.MAP.N - 2) return;
    clearTarget();
    walkTo(w.x, w.y, '#8fe6ff');
  });

  // minimap travel
  ui.el.minimap.addEventListener('click', (e) => {
    if (!state.joined || !state.me || state.me.dead || state.modal) return;
    const rect = ui.el.minimap.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width * 360, py = (e.clientY - rect.top) / rect.height * 360;
    const w = renderer.miniToWorld(px, py, 360);
    walkTo(w.x, w.y, '#ffd67e');
  });

  // on-screen touch stick and action buttons
  const joyBase = document.getElementById('joy-base');
  const joyKnob = document.getElementById('joy-knob');
  if (joyBase) {
    const RAD = 40;
    let joyPointer = null;
    const setJoy = (e) => {
      const r = joyBase.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      const mag = Math.min(1, len / RAD);
      const nx = len > 0.001 ? dx / len : 0, ny = len > 0.001 ? dy / len : 0;
      if (joyKnob) joyKnob.style.transform = `translate(${nx * mag * RAD}px, ${ny * mag * RAD}px)`;
      if (mag < 0.16 || !state.joined || !state.me || state.me.dead) state.joy = { active: false, x: 0, y: 0 };
      else state.joy = { active: true, x: nx * mag, y: ny * mag };
      if (state.joined && state.me && !state.me.dead) refreshMoveInput();
    };
    joyBase.addEventListener('pointerdown', (e) => {
      if (!state.joined || !state.me || state.me.dead || state.modal) return;
      e.preventDefault();
      joyPointer = e.pointerId;
      try { joyBase.setPointerCapture(joyPointer); } catch {}
      setJoy(e);
    });
    joyBase.addEventListener('pointermove', (e) => { if (joyPointer !== e.pointerId) return; e.preventDefault(); setJoy(e); });
    const endJoyPointer = (e) => {
      if (joyPointer !== e.pointerId) return;
      joyPointer = null;
      resetJoy();
      if (state.joined && state.me && !state.me.dead) refreshMoveInput();
    };
    joyBase.addEventListener('pointerup', endJoyPointer);
    joyBase.addEventListener('pointercancel', endJoyPointer);
    joyBase.addEventListener('lostpointercapture', endJoyPointer);
  }
  const tUse = document.getElementById('tbtn-use');
  if (tUse) tUse.addEventListener('click', () => { useTouchUse(); });
  const tTarget = document.getElementById('tbtn-target');
  if (tTarget) tTarget.addEventListener('click', () => cycleTarget());
  const tAttack = document.getElementById('tbtn-attack');
  if (tAttack) tAttack.addEventListener('click', () => basicAttack());

  const unlock = () => {
    audio.unlock();
    if (!state.soundOff) startSound();
    window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock); window.addEventListener('keydown', unlock);
}

// UI callbacks
function wireUI() {
  ui.cb = {
    onCreate: (name, cls) => {
      state.phase = 'creating';
      if (!send({ t: 'hello', name, cls })) {
        ui.setCreateError('Not connected to the Waygate. Reconnecting…');
        scheduleReconnect();
      }
    },
    onSlot: (n) => triggerSkill(n),
    onBasic: () => basicAttack(),
    onFlask: () => useFlask(),
    onClearTarget: () => clearTarget(),
    onEvolve: () => { if (state.joined && state.me && !state.me.dead) send({ t: 'evolve' }); },
    onTravel: () => walkToLyra(true),
    onChat: (text) => { send({ t: 'chat', text }); audio.uiClick(); },
    onToggleSound: () => toggleSound(),
    onQuestAccept: (id) => { if (state.joined && state.me && !state.me.dead) send({ t: 'q', action: 'accept', id }); },
    onQuestTalk: (npcId) => { if (state.joined && state.me && !state.me.dead) send({ t: 'q', action: 'talk', npc: npcId }); },
    onQuestChoose: (id, choice) => { if (state.joined && state.me && !state.me.dead) send({ t: 'q', action: 'choose', id, choice }); },
    onGearEquip: (id) => { if (state.joined && state.me && !state.me.dead) send({ t: 'gear', action: 'equip', id }); },
    onGearUnequip: (slot) => { if (state.joined && state.me && !state.me.dead) send({ t: 'gear', action: 'unequip', slot }); },
    onGearSalvage: (id) => { if (state.joined && state.me && !state.me.dead) send({ t: 'gear', action: 'salvage', id }); },
    onForge: (slot) => { if (state.joined && state.me && !state.me.dead) send({ t: 'forge', slot }); },
    onBountyClaim: (id) => { if (state.joined && state.me && !state.me.dead) send({ t: 'bounty', action: 'claim', id }); },
    onToggleTouch: () => toggleTouch(),
    onPartyInvite: (name) => { if (state.joined && state.me && !state.me.dead) send({ t: 'party', action: 'invite', name }); },
    onPartyAccept: () => { if (state.joined && state.me && !state.me.dead) send({ t: 'party', action: 'accept' }); },
    onPartyDecline: () => { if (state.joined && state.me && !state.me.dead) send({ t: 'party', action: 'decline' }); },
    onPartyLeave: () => { if (state.joined && state.me && !state.me.dead) send({ t: 'party', action: 'leave' }); },
    onPartyKick: (id) => { if (state.joined && state.me && !state.me.dead) send({ t: 'party', action: 'kick', id }); },
    onRift: (action) => { if (state.joined && state.me && !state.me.dead) send({ t: 'rift', action }); },
  };
  ui.setSound(true);
}

// ------------------------------------------------------------------ boot & loop
let lastFrame = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrame) / 1000));
  lastFrame = nowMs;
  if (state.modal && !state._modalPrev && state.joined) stopAllMovement();
  state._modalPrev = state.modal;
  try {
    processPending();
    renderer.render(dt, state);
    fxLayer.update(dt);
    if (ui) ui.tick(nowMs, renderer);
  } catch (err) {
    if (!frame._warned) { frame._warned = true; console.error('[frame]', err); }
  }
  requestAnimationFrame(frame);
}

function setBootProgress(p, label) {
  const fill = document.getElementById('loading-fill'), text = document.getElementById('loading-text');
  if (fill) fill.style.width = Math.round(Math.max(0.04, Math.min(1, p)) * 100) + '%';
  if (text) text.textContent = label || 'Summoning starlight…';
}

async function boot() {
  if (window.__aetherBooted) return;
  window.__aetherBooted = true;
  const labels = { tiles: 'Laying the cobblestones of Nexus Haven…', heroes: 'Forging eleven heroes and their ascensions…', monsters: 'Waking the creatures of the wilds…', boss: 'Chaining the Aether Leviathan…' };
  try {
    await renderer.load((p, label) => setBootProgress(p * 0.9, labels[label] || (p < 0.75 ? 'Binding sprites…' : 'Raising spires and waystones…')));
  } catch (err) {
    console.error(err);
    const text = document.getElementById('loading-text'); if (text) text.textContent = 'Could not load the world art. Check your connection and reload.';
    return;
  }
  setBootProgress(0.97, 'Painting the map of Aetheria…');
  ui = new UI(state, audio, renderer);
  window.__aether = { state, renderer, ui, audio, soundtrack, G, Q, A, Gear, fx: fxLayer };
  wireUI();
  applyTouchMode();
  setupInput();
  renderer.snapCamera(43.5, 42, 'attract');
  requestAnimationFrame((t) => { lastFrame = t; requestAnimationFrame(frame); });
  connect();
  // keep the connection warm and detect silent failures
  setInterval(() => { if (state.ws && state.ws.readyState === 1) send({ t: 'ping' }); }, 20000);
  setInterval(() => {
    if (state.ws && state.ws.readyState === 1 && state.joined && state.lastSnapAt && performance.now() - state.lastSnapAt > 9000) {
      try { state.ws.close(); } catch {}
    }
  }, 4000);
}

boot();
