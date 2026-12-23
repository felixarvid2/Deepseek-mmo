// AETHERFALL Online - authoritative multiplayer server.
// Serves the browser client and runs the shared world over WebSocket.
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import {
  WORLD, MAP, PROGRESSION, CLASS_BY_ID, MONSTERS, SPAWN_TABLE, ZONE_BY_ID, EVOLVE_NPC, BOSS, ELITE,
  xpToNext, jobXpToNext, deriveStats, classOf, tierInfo, zoneAt, isWalkable,
} from './shared/game-data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'characters.json');

// ------------------------------------------------------------------ persistence
fs.mkdirSync(DATA_DIR, { recursive: true });
let chars = {};
try {
  const raw = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) chars = raw;
} catch { chars = {}; }

let saveTimer = null;
function syncChar(p) {
  const c = chars[p.id];
  if (!c) return;
  Object.assign(c, {
    tier: p.tier, level: p.level, jobLevel: p.jobLevel, xp: p.xp, jobXp: p.jobXp,
    credits: p.credits, flasks: p.flasks, kills: p.kills,
    hp: Math.max(1, Math.round(p.hp)), sp: Math.max(0, Math.round(p.sp)),
    x: +p.x.toFixed(2), y: +p.y.toFixed(2), lastSeen: Date.now(),
  });
}
function saveNow() {
  for (const p of players.values()) syncChar(p);
  try {
    const tmp = DB_PATH + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(chars));
    fs.renameSync(tmp, DB_PATH);
  } catch (e) { console.error('[save] failed:', e.message); }
}
function saveSoon() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; saveNow(); }, 1000);
}

// ------------------------------------------------------------------ runtime state
const players = new Map();     // id -> runtime player
const monsters = new Map();    // numeric id -> monster
let nextMonsterId = 1;
let boss = null;
const recentChats = [];
let lastTick = Date.now();
let tickCount = 0;

// ------------------------------------------------------------------ helpers
function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function nearestWalkable(ix, iy) {
  const N = MAP.N;
  if (ix >= 0 && iy >= 0 && ix < N && iy < N && !MAP.blocked[iy * N + ix]) return { x: ix, y: iy };
  for (let r = 1; r <= 9; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = ix + dx, ny = iy + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        if (!MAP.blocked[ny * N + nx]) return { x: nx, y: ny };
      }
    }
  }
  return null;
}
function nearestFreeSpot(x, y) {
  const t = nearestWalkable(Math.floor(x), Math.floor(y));
  if (!t) return { x: WORLD.spawn.x, y: WORLD.spawn.y };
  return { x: t.x + 0.5, y: t.y + 0.5 };
}

// ------------------------------------------------------------------ networking
function send(ws, obj) {
  if (ws && ws.readyState === 1) {
    try { ws.send(JSON.stringify(obj)); } catch { /* socket closing */ }
  }
}
function broadcast(obj) {
  const data = JSON.stringify(obj);
  for (const p of players.values()) {
    if (p.ws && p.ws.readyState === 1) {
      try { p.ws.send(data); } catch { /* ignore */ }
    }
  }
}
function sendToast(p, text, kind = 'info') { send(p.ws, { t: 'toast', text, kind }); }
function pushChat(msg) {
  recentChats.push(msg);
  if (recentChats.length > 40) recentChats.shift();
  broadcast({ t: 'chat', msg });
}
function system(text) { pushChat({ system: true, text, ts: Date.now() }); }
function broadcastOnline() { broadcast({ t: 'online', n: players.size }); }

// ------------------------------------------------------------------ player state
function refresh(p) {
  const st = deriveStats(p.cls, p.tier, p.level);
  p.maxHp = st.maxHp; p.maxSp = st.maxSp; p.atk = st.atk; p.def = st.def;
  p.range = st.range; p.speed = st.speed;
}

function makeRuntime(c) {
  const cls = CLASS_BY_ID[c.cls] ? c.cls : 'vanguard';
  const p = {
    ...c, cls,
    tier: clamp(Number(c.tier) || 1, 1, 3),
    level: clamp(Number(c.level) || 1, 1, PROGRESSION.maxLevel),
    jobLevel: clamp(Number(c.jobLevel) || 1, 1, PROGRESSION.maxJob),
    xp: Number(c.xp) || 0, jobXp: Number(c.jobXp) || 0,
    credits: Number.isFinite(c.credits) ? c.credits : PROGRESSION.startCredits,
    flasks: Number.isFinite(c.flasks) ? c.flasks : PROGRESSION.flaskStart,
    kills: Number(c.kills) || 0,
    x: Number.isFinite(c.x) ? c.x : WORLD.spawn.x,
    y: Number.isFinite(c.y) ? c.y : WORLD.spawn.y,
    ws: null, path: [], pathGoal: null, input: { x: 0, y: 0 }, followId: null, followAttack: false,
    followRange: 2, followRepathAt: 0, moving: false, facing: 1, cd: [0, 0, 0, 0, 0],
    basicReadyAt: 0, flaskReadyAt: 0, shield: 0, shieldUntil: 0, dead: false, respawnAt: 0, lastChatAt: 0,
  };
  refresh(p);
  if (!Number.isFinite(p.hp) || p.hp <= 0) p.hp = p.maxHp;
  if (!Number.isFinite(p.sp)) p.sp = p.maxSp;
  p.hp = clamp(p.hp, 0, p.maxHp); p.sp = clamp(p.sp, 0, p.maxSp);
  return p;
}

function selfView(p) {
  const t = tierInfo(p);
  return {
    id: p.id, name: p.name, cls: p.cls, tier: p.tier, level: p.level, jobLevel: p.jobLevel,
    xp: Math.round(p.xp), xpNext: xpToNext(p.level), jobXp: Math.round(p.jobXp), jobXpNext: jobXpToNext(p.jobLevel),
    hp: Math.round(p.hp), maxHp: p.maxHp, sp: Math.round(p.sp), maxSp: p.maxSp,
    shield: Math.round(p.shield || 0), shieldUntil: p.shieldUntil || 0,
    credits: p.credits, flasks: p.flasks, kills: p.kills,
    x: +p.x.toFixed(2), y: +p.y.toFixed(2), dead: !!p.dead, respawnAt: p.respawnAt || 0,
    cd: p.cd.map((v) => Math.round(v || 0)), flaskReadyAt: p.flaskReadyAt || 0, basicReadyAt: p.basicReadyAt || 0,
    atk: p.atk, def: p.def, range: p.range, speed: p.speed, zone: zoneAt(p.x, p.y),
    tierName: t.name, tierTitle: t.title, color: classOf(p).color, color2: classOf(p).color2,
  };
}
function sendSelf(p) { send(p.ws, { t: 'self', you: selfView(p), ts: Date.now() }); }

function bossView() {
  if (!boss) return null;
  return {
    id: boss.id, alive: !!boss.alive, hp: Math.round(boss.hp), maxHp: boss.maxHp,
    x: +boss.x.toFixed(2), y: +boss.y.toFixed(2), respawnAt: boss.alive ? 0 : boss.respawnAt || 0,
  };
}

// ------------------------------------------------------------------ world spawning
function monsterLabel(m) {
  return (m.elite ? ELITE.label + ' ' : '') + m.def.name;
}

function createMonster(type, x, y, opts = {}) {
  const def = MONSTERS[type];
  const elite = !!opts.elite && !def.boss;
  const maxHp = Math.round(def.hp * (elite ? ELITE.hpMult : 1));
  const m = {
    id: nextMonsterId++, type, def, x, y, homeX: x, homeY: y, spawnHomeX: x, spawnHomeY: y, zone: zoneAt(x, y),
    elite, atk: def.atk * (elite ? ELITE.atkMult : 1), armor: def.def * (elite ? ELITE.defMult : 1),
    hp: maxHp, maxHp, alive: true, respawnAt: 0, deadAt: 0,
    targetId: null, aggroUntil: 0, nextAttackAt: 0, nextAoeAt: 0,
    nextWander: 0, wanderTo: null, wanderUntil: 0, moving: false, facing: 1, dmg: new Map(),
  };
  monsters.set(m.id, m);
  return m;
}

function walkableSpots(zone, cx, cy, radius) {
  const spots = [];
  for (let y = 3; y < MAP.N - 3; y++) {
    for (let x = 3; x < MAP.N - 3; x++) {
      const wx = x + 0.5, wy = y + 0.5;
      if (zoneAt(wx, wy) !== zone) continue;
      if (Math.hypot(wx - cx, wy - cy) > radius) continue;
      if (!isWalkable(wx, wy, 0.42)) continue;
      if (Math.hypot(wx - WORLD.hub.x, wy - WORLD.hub.y) < WORLD.hub.r + 1.2) continue;
      if (zone === 'chasm' && Math.hypot(wx - (WORLD.bossHome.x + 0.5), wy - (WORLD.bossHome.y + 0.5)) < 5.6) continue;
      spots.push({ x: wx, y: wy });
    }
  }
  return spots;
}

function buildMonsters() {
  for (const [zone, specs] of Object.entries(SPAWN_TABLE)) {
    const z = ZONE_BY_ID[zone];
    const cx = z.center[0] + 0.5, cy = z.center[1] + 0.5;
    // Weaker monsters take the band nearest the hub road; stronger ones live deeper in the zone.
    const spots = walkableSpots(zone, cx, cy, 14.5)
      .map((s) => ({ ...s, band: Math.hypot(s.x - WORLD.hub.x, s.y - WORLD.hub.y) + Math.random() * 7 }))
      .sort((a, b) => a.band - b.band);
    const chosen = [];
    let cursor = 0;
    for (const spec of specs) {
      for (let n = 0; n < spec.count; n++) {
        let pick = null;
        while (cursor < spots.length) {
          const s = spots[cursor++];
          if (chosen.every((c) => Math.hypot(c.x - s.x, c.y - s.y) >= 2.25)) { pick = s; break; }
        }
        if (!pick) pick = spots.find((s) => !chosen.includes(s));
        if (!pick) break;
        chosen.push(pick);
        createMonster(spec.type, pick.x, pick.y, { elite: !!spec.elite });
      }
    }
    console.log(`[spawn] ${zone}: ${chosen.length} monsters`);
  }
  spawnBoss();
}

function spawnBoss() {
  boss = createMonster('leviathan', WORLD.bossHome.x + 0.5, WORLD.bossHome.y + 0.5);
  boss.nextAoeAt = Date.now() + 6000;
  boss.nextAttackAt = Date.now() + 1500;
}

function randomRespawnSpot(zone, cx, cy, radius) {
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (zoneAt(x, y) !== zone) continue;
    if (!isWalkable(x, y, 0.44)) continue;
    if (Math.hypot(x - WORLD.hub.x, y - WORLD.hub.y) < WORLD.hub.r + 1.5) continue;
    if (zone === 'chasm' && Math.hypot(x - (WORLD.bossHome.x + 0.5), y - (WORLD.bossHome.y + 0.5)) < 5.6) continue;
    let nearPlayer = false;
    for (const p of players.values()) if (!p.dead && Math.hypot(p.x - x, p.y - y) < 3.4) nearPlayer = true;
    if (nearPlayer) continue;
    return { x, y };
  }
  return null;
}

// ------------------------------------------------------------------ pathfinding (A*)
class MinHeap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(node, f) {
    const a = this.a; a.push({ node, f }); let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (a[p].f <= a[i].f) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop() {
    const a = this.a; const top = a[0]; const last = a.pop();
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) {
        let l = i * 2 + 1, r = l + 1, s = i;
        if (l < a.length && a[l].f < a[s].f) s = l;
        if (r < a.length && a[r].f < a[s].f) s = r;
        if (s === i) break; [a[s], a[i]] = [a[i], a[s]]; i = s;
      }
    }
    return top.node;
  }
}

const DIRS8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];

function lineWalkable(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay);
  const steps = Math.max(1, Math.ceil(d / 0.24));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!isWalkable(ax + (bx - ax) * t, ay + (by - ay) * t, 0.27)) return false;
  }
  return true;
}

function findPath(sx, sy, gx, gy) {
  const N = MAP.N;
  const s = nearestWalkable(Math.floor(sx), Math.floor(sy));
  const g = nearestWalkable(Math.floor(gx), Math.floor(gy));
  if (!s || !g) return [];
  const start = s.y * N + s.x, goal = g.y * N + g.x;
  if (start === goal) {
    if (isWalkable(gx, gy, 0.27) && Math.hypot(gx - sx, gy - sy) > 0.2) return [{ x: gx, y: gy }];
    return [];
  }
  const gScore = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const open = new MinHeap();
  gScore[start] = 0;
  open.push(start, Math.hypot(s.x - g.x, s.y - g.y));
  let found = false;
  while (open.size) {
    const cur = open.pop();
    if (closed[cur]) continue;
    closed[cur] = 1;
    if (cur === goal) { found = true; break; }
    const cx = cur % N, cy = (cur / N) | 0;
    for (const [dx, dy, cost] of DIRS8) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 1 || ny < 1 || nx >= N - 1 || ny >= N - 1) continue;
      const ni = ny * N + nx;
      if (MAP.blocked[ni] || closed[ni]) continue;
      if (dx && dy && (MAP.blocked[cy * N + nx] || MAP.blocked[ny * N + cx])) continue;
      const ng = gScore[cur] + cost;
      if (ng < gScore[ni]) {
        gScore[ni] = ng; came[ni] = cur;
        open.push(ni, ng + Math.hypot(nx - g.x, ny - g.y));
      }
    }
  }
  if (!found) return [];
  const tiles = [];
  let c = goal;
  while (c !== start && c !== -1) { tiles.push({ x: (c % N) + 0.5, y: Math.floor(c / N) + 0.5 }); c = came[c]; }
  tiles.reverse();
  if (isWalkable(gx, gy, 0.27) && tiles.length) {
    const last = tiles[tiles.length - 1];
    if (Math.hypot(gx - last.x, gy - last.y) > 0.25) tiles.push({ x: gx, y: gy });
  }
  // string-pull smoothing
  const out = [];
  let px = sx, py = sy, i = 0;
  while (i < tiles.length) {
    let j = Math.min(tiles.length - 1, i + 6);
    while (j > i && !lineWalkable(px, py, tiles[j].x, tiles[j].y)) j--;
    out.push(tiles[j]); px = tiles[j].x; py = tiles[j].y; i = j + 1;
  }
  return out;
}

// ------------------------------------------------------------------ movement
function faceMove(obj, ux, uy) {
  const sx = ux - uy;
  if (Math.abs(sx) > 0.08) obj.facing = sx < 0 ? -1 : 1;
}
function faceTarget(obj, tx, ty) {
  const sx = (tx - obj.x) - (ty - obj.y);
  if (Math.abs(sx) > 0.06) obj.facing = sx < 0 ? -1 : 1;
}
function movePlayer(p, dx, dy) {
  if (isWalkable(p.x + dx, p.y + dy, 0.27)) { p.x += dx; p.y += dy; return Math.hypot(dx, dy); }
  let moved = 0;
  if (Math.abs(dx) > 1e-6 && isWalkable(p.x + dx, p.y, 0.27)) { p.x += dx; moved += Math.abs(dx); }
  if (Math.abs(dy) > 1e-6 && isWalkable(p.x, p.y + dy, 0.27)) { p.y += dy; moved += Math.abs(dy); }
  return moved;
}
function stepPath(p, dt) {
  let remaining = p.speed * dt, guard = 0;
  const startX = p.x, startY = p.y;
  while (remaining > 0.0001 && p.path.length && guard++ < 8) {
    const wp = p.path[0];
    const dx = wp.x - p.x, dy = wp.y - p.y, d = Math.hypot(dx, dy);
    if (d < 0.07) { p.path.shift(); continue; }
    const step = Math.min(remaining, d);
    const moved = movePlayer(p, (dx / d) * step, (dy / d) * step);
    if (moved <= 0.0001) {
      if (p.followId) { p.path = []; p.pathGoal = null; break; }
      p.path.shift();
      continue;
    }
    remaining -= moved;
    faceMove(p, dx, dy);
    if (d <= step + 0.02) p.path.shift();
  }
  if (Math.hypot(p.x - startX, p.y - startY) > 0.0005) p.moving = true;
}

function moveMonsterToward(m, tx, ty, step) {
  if (step <= 0) return false;
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
  if (d < 1e-4) return false;
  const ux = dx / d, uy = dy / d, s = Math.min(step, d);
  const r = Math.max(0.24, m.def.radius * 0.55);
  const tryPos = (nx, ny) => {
    if (zoneAt(nx, ny) === 'hub') return false;
    if (!isWalkable(nx, ny, r)) return false;
    m.x = nx; m.y = ny; return true;
  };
  let ok = false;
  if (tryPos(m.x + ux * s, m.y + uy * s)) ok = true;
  else if (tryPos(m.x + ux * s, m.y)) ok = true;
  else if (tryPos(m.x, m.y + uy * s)) ok = true;
  if (ok) { m.moving = true; faceMove(m, ux, uy); }
  return ok;
}

// ------------------------------------------------------------------ combat: monsters
function applyMonsterHit(m, p, rawAtk, opts = {}) {
  if (p.dead) return;
  const now = Date.now();
  let dmg = Math.max(1, rawAtk * (0.92 + Math.random() * 0.16) - p.def * 0.45);
  let absorbed = 0;
  if (p.shield > 0 && p.shieldUntil > now) {
    absorbed = Math.min(p.shield, dmg); p.shield = Math.max(0, p.shield - absorbed); dmg -= absorbed;
    if (p.shield === 0) p.shieldUntil = 0;
  }
  dmg = Math.round(dmg); absorbed = Math.round(absorbed);
  if (dmg > 0) p.hp = Math.max(0, p.hp - dmg);
  broadcast({
    t: 'fx', e: {
      type: 'hit', kind: 'monster', pid: p.id, sid: m.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2),
      amt: dmg, absorbed, style: opts.style || (m.def.boss ? 'bossBite' : 'mhit'),
    },
  });
  if (p.hp <= 0) killPlayer(p, m); else sendSelf(p);
}

function killPlayer(p, src) {
  const now = Date.now();
  if (p.dead) return;
  p.dead = true; p.hp = 0; p.shield = 0; p.shieldUntil = 0;
  p.path = []; p.pathGoal = null; p.followId = null; p.followAttack = false; p.input = { x: 0, y: 0 }; p.moving = false;
  const lost = Math.floor(p.credits * PROGRESSION.deathCreditLoss);
  p.credits = Math.max(0, p.credits - lost);
  p.respawnAt = now + PROGRESSION.deathRespawnMs;
  broadcast({ t: 'fx', e: { type: 'death', pid: p.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: classOf(p).color } });
  sendToast(p, `You were defeated by ${monsterLabel(src)}. You lost ${lost} credits and return to Nexus Haven.`, 'danger');
  sendSelf(p); saveSoon();
}

function respawnPlayer(p) {
  const s = nearestFreeSpot(WORLD.spawn.x, WORLD.spawn.y);
  p.x = s.x; p.y = s.y; p.hp = p.maxHp; p.sp = p.maxSp; p.dead = false; p.respawnAt = 0;
  p.shield = 0; p.shieldUntil = 0; p.path = []; p.followId = null; p.cd = [0, 0, 0, 0, 0];
  p.basicReadyAt = 0; p.flaskReadyAt = 0;
  broadcast({ t: 'fx', e: { type: 'respawn', pid: p.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2) } });
  sendToast(p, 'The Waygate draws you back to Nexus Haven. Your vitality is restored.', 'info');
  sendSelf(p); saveSoon();
}

function monsterAI(m, now, dt) {
  let target = m.targetId ? players.get(m.targetId) : null;
  if (target && (target.dead || !target.ws || zoneAt(target.x, target.y) === 'hub'
    || Math.hypot(target.x - m.homeX, target.y - m.homeY) > 14 || now > m.aggroUntil)) {
    target = null; m.targetId = null;
  }
  if (!target) {
    let best = null, bd = m.def.aggro;
    for (const p of players.values()) {
      if (p.dead || !p.ws || zoneAt(p.x, p.y) === 'hub') continue;
      const d = dist(m, p);
      if (d < bd && Math.hypot(p.x - m.homeX, p.y - m.homeY) < 14.5) { bd = d; best = p; }
    }
    if (best) { target = best; m.targetId = best.id; m.aggroUntil = now + 9000; m.wanderTo = null; }
  }
  if (target) {
    m.aggroUntil = Math.max(m.aggroUntil, now + 6000);
    const d = dist(m, target);
    if (d > m.def.range * 0.9) {
      const want = d - m.def.range * 0.8 + 0.01;
      const sp = Math.min(m.def.speed * dt, want);
      if (!moveMonsterToward(m, target.x, target.y, sp)) {
        // try to side-step around small obstacles while chasing
        const ang = Math.atan2(target.y - m.y, target.x - m.x) + (Math.random() < 0.5 ? 1 : -1) * 0.9;
        moveMonsterToward(m, m.x + Math.cos(ang) * 2, m.y + Math.sin(ang) * 2, m.def.speed * dt);
      }
    } else if (now >= m.nextAttackAt) {
      m.nextAttackAt = now + Math.round(m.def.cd * 1000);
      faceTarget(m, target.x, target.y);
      broadcast({
        t: 'fx', e: {
          type: 'cast', sid: m.id, style: 'mhit', color: m.def.color, cls: 'monster', monster: true, basic: true,
          x: +m.x.toFixed(2), y: +m.y.toFixed(2), tx: +target.x.toFixed(2), ty: +target.y.toFixed(2), radius: 0,
        },
      });
      applyMonsterHit(m, target, m.atk);
    }
  } else {
    const dh = Math.hypot(m.x - m.homeX, m.y - m.homeY);
    if (dh > 1.4) {
      moveMonsterToward(m, m.homeX, m.homeY, Math.min(m.def.speed * 0.7 * dt, dh - 1.0));
    } else {
      if (m.wanderTo) {
        const dw = Math.hypot(m.wanderTo.x - m.x, m.wanderTo.y - m.y);
        if (dw < 0.15 || now > m.wanderUntil) m.wanderTo = null;
        else moveMonsterToward(m, m.wanderTo.x, m.wanderTo.y, Math.min(m.def.speed * 0.4 * dt, dw));
      } else if (now > m.nextWander) {
        m.nextWander = now + 3500 + Math.random() * 5500;
        const a = Math.random() * Math.PI * 2, r = 0.7 + Math.random() * 1.8;
        const wx = m.homeX + Math.cos(a) * r, wy = m.homeY + Math.sin(a) * r;
        if (isWalkable(wx, wy, Math.max(0.25, m.def.radius * 0.6)) && zoneAt(wx, wy) === m.zone) {
          m.wanderTo = { x: wx, y: wy }; m.wanderUntil = now + 2400;
        }
      }
    }
  }
}

function bossAI(m, now, dt) {
  let target = m.targetId ? players.get(m.targetId) : null;
  if (target && (target.dead || !target.ws || zoneAt(target.x, target.y) === 'hub'
    || Math.hypot(target.x - m.homeX, target.y - m.homeY) > BOSS.leash + 7)) {
    target = null; m.targetId = null;
  }
  if (!target) {
    let best = null, bd = m.def.aggro;
    for (const p of players.values()) {
      if (p.dead || !p.ws || zoneAt(p.x, p.y) === 'hub') continue;
      const d = dist(m, p);
      if (d < bd && Math.hypot(p.x - m.homeX, p.y - m.homeY) < BOSS.leash + 9) { bd = d; best = p; }
    }
    if (best) { target = best; m.targetId = best.id; m.aggroUntil = now + 12000; }
  }
  if (!target) {
    const dh = Math.hypot(m.x - m.homeX, m.y - m.homeY);
    if (dh > 0.6) moveMonsterToward(m, m.homeX, m.homeY, Math.min(m.def.speed * 0.8 * dt, dh));
    return;
  }
  const dh = Math.hypot(m.x - m.homeX, m.y - m.homeY);
  if (dh > BOSS.leash) {
    // too far from the arena: drop the chase and swim home
    if (m.targetId === target.id) { m.targetId = null; m.aggroUntil = 0; }
    moveMonsterToward(m, m.homeX, m.homeY, m.def.speed * 0.9 * dt);
    return;
  }
  m.aggroUntil = Math.max(m.aggroUntil, now + 6000);
  const d = dist(m, target);
  if (now >= m.nextAoeAt) {
    m.nextAoeAt = now + BOSS.aoeEvery;
    faceTarget(m, target.x, target.y);
    broadcast({
      t: 'fx', e: {
        type: 'cast', sid: m.id, style: 'bossSlam', color: m.def.color, cls: 'monster', monster: true, basic: true,
        x: +m.x.toFixed(2), y: +m.y.toFixed(2), tx: +target.x.toFixed(2), ty: +target.y.toFixed(2), radius: BOSS.aoeRadius,
      },
    });
    for (const p of players.values()) {
      if (p.dead || !p.ws || zoneAt(p.x, p.y) === 'hub') continue;
      if (dist(m, p) <= BOSS.aoeRadius) applyMonsterHit(m, p, m.def.atk * BOSS.aoeMult, { style: 'bossSlam' });
    }
  } else if (d > m.def.range * 0.84) {
    moveMonsterToward(m, target.x, target.y, Math.min(m.def.speed * dt, d - m.def.range * 0.78));
  } else if (now >= m.nextAttackAt) {
    m.nextAttackAt = now + Math.round(m.def.cd * 1000);
    faceTarget(m, target.x, target.y);
    broadcast({
      t: 'fx', e: {
        type: 'cast', sid: m.id, style: 'bossBite', color: m.def.color, cls: 'monster', monster: true, basic: true,
        x: +m.x.toFixed(2), y: +m.y.toFixed(2), tx: +target.x.toFixed(2), ty: +target.y.toFixed(2), radius: 0,
      },
    });
    applyMonsterHit(m, target, m.def.atk);
  }
}

// ------------------------------------------------------------------ combat: players
function award(pl, xpGain, jobGain, creditGain) {
  pl.xp += xpGain; pl.jobXp += jobGain; pl.credits += creditGain; pl.kills += 1;
  let leveled = false, jobUp = false, jobBefore = pl.jobLevel;
  while (pl.level < PROGRESSION.maxLevel) {
    const need = xpToNext(pl.level);
    if (pl.xp < need) break;
    pl.xp -= need; pl.level += 1; leveled = true;
  }
  if (pl.level >= PROGRESSION.maxLevel) pl.xp = Math.min(pl.xp, xpToNext(pl.level));
  while (pl.jobLevel < PROGRESSION.maxJob) {
    const need = jobXpToNext(pl.jobLevel);
    if (pl.jobXp < need) break;
    pl.jobXp -= need; pl.jobLevel += 1; jobUp = true;
  }
  if (jobUp) pl.jobXp = Math.min(pl.jobXp, jobXpToNext(pl.jobLevel) || 0);
  if (leveled || jobUp) {
    const oldHp = pl.maxHp, oldSp = pl.maxSp;
    refresh(pl);
    pl.hp = Math.min(pl.maxHp, pl.hp + Math.max(0, pl.maxHp - oldHp) + Math.round(pl.maxHp * 0.3));
    pl.sp = Math.min(pl.maxSp, pl.sp + Math.max(0, pl.maxSp - oldSp) + Math.round(pl.maxSp * 0.35));
    if (leveled) sendToast(pl, `LEVEL UP! You reached level ${pl.level}.`, 'levelup');
    if (jobUp) sendToast(pl, `Job level up! Job level ${jobBefore} → ${pl.jobLevel}.`, 'levelup');
    broadcast({ t: 'fx', e: { type: 'levelup', pid: pl.id, x: +pl.x.toFixed(2), y: +pl.y.toFixed(2), level: pl.level, job: pl.jobLevel, color: classOf(pl).color } });
    saveSoon();
  }
}

function doPlayerDamage(p, m, rawAtk, opts = {}) {
  if (!m.alive) return 0;
  const now = Date.now();
  const effDef = m.armor * (1 - (opts.pierce || 0));
  let dmg = Math.max(1, rawAtk - effDef * 0.55);
  dmg *= 0.92 + Math.random() * 0.16;
  const crit = Math.random() < 0.12;
  if (crit) dmg *= 1.55;
  dmg = Math.max(1, Math.round(dmg));
  m.hp = Math.max(0, m.hp - dmg);
  const rec = m.dmg.get(p.id) || { amount: 0, last: 0 };
  rec.amount += dmg; rec.last = now; m.dmg.set(p.id, rec);
  m.targetId = p.id; m.aggroUntil = now + 9000; m.wanderTo = null;
  broadcast({
    t: 'fx', e: {
      type: 'hit', kind: 'player', tid: m.id, sid: p.id, x: +m.x.toFixed(2), y: +m.y.toFixed(2),
      amt: dmg, crit, style: opts.style || 'slash', main: !!opts.main, boss: !!m.def.boss,
    },
  });
  if (m.hp <= 0) onMonsterDeath(m, p);
  return dmg;
}

function useBasic(p, m) {
  const now = Date.now();
  if (p.dead || !m || !m.alive) return;
  if (now < p.basicReadyAt) return;
  if (dist(p, m) > p.range + 0.45) return;
  const cls = classOf(p);
  p.basicReadyAt = now + 820;
  p.cd[0] = p.basicReadyAt;
  faceTarget(p, m.x, m.y);
  broadcast({
    t: 'fx', e: {
      type: 'cast', sid: p.id, slot: 0, style: cls.basicStyle, color: cls.color, color2: cls.color2,
      cls: p.cls, tier: p.tier, basic: true, x: +p.x.toFixed(2), y: +p.y.toFixed(2),
      tx: +m.x.toFixed(2), ty: +m.y.toFixed(2), radius: 0,
    },
  });
  doPlayerDamage(p, m, p.atk, { slot: 0, style: cls.basicStyle });
}

function useSkill(p, slot, targetId) {
  const now = Date.now();
  if (p.dead) return;
  if (slot === 0) {
    const m = monsters.get(Number(targetId));
    if (!m || !m.alive) return;
    useBasic(p, m);
    return;
  }
  const cls = classOf(p);
  const sk = cls.skills[slot - 1];
  if (!sk) return;
  if (sk.unlockTier > p.tier - 1) {
    sendToast(p, `${sk.name} unlocks after you evolve again.`, 'warn'); return;
  }
  if (now < (p.cd[slot] || 0)) return;
  if (p.sp < sk.mana) { sendToast(p, 'Not enough Aether (SP).', 'warn'); return; }
  let target = null, tx = p.x, ty = p.y;
  if (sk.target === 'enemy') {
    target = monsters.get(Number(targetId));
    if (!target || !target.alive) { sendToast(p, 'Pick an enemy target first.', 'warn'); return; }
    if (dist(p, target) > sk.range + 0.55) { sendToast(p, `${sk.name} is out of range. Move closer.`, 'warn'); return; }
    tx = target.x; ty = target.y;
  }
  const oldX = p.x, oldY = p.y;
  p.sp -= sk.mana;
  p.cd[slot] = now + Math.round(sk.cooldown * 1000);
  if (target) faceTarget(p, target.x, target.y);
  else faceMove(p, +(0.001), 0); // keep facing

  // Dash skills relocate beside the target.
  if (sk.style === 'dash' && target) {
    const d = dist(p, target);
    const ang = Math.atan2(p.y - target.y, p.x - target.x);
    const stop = Math.min(d, Math.max(1.3, p.range * 0.7));
    let placed = false;
    for (const off of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8]) {
      const a = ang + off;
      const nx = target.x + Math.cos(a) * stop, ny = target.y + Math.sin(a) * stop;
      if (isWalkable(nx, ny, 0.27) && zoneAt(nx, ny) !== 'hub') { p.x = nx; p.y = ny; placed = true; break; }
    }
    if (!placed) { p.x = oldX; p.y = oldY; }
    p.path = []; p.pathGoal = null; p.followRepathAt = 0;
    faceTarget(p, target.x, target.y);
  }

  // Damage targets.
  const targets = [];
  if (sk.target === 'enemy' && target) {
    if (sk.radius > 0) {
      for (const m of monsters.values()) if (m.alive && Math.hypot(m.x - tx, m.y - ty) <= sk.radius) targets.push(m);
    } else targets.push(target);
  } else if (sk.target === 'none' && (sk.mult || 0) > 0 && sk.radius > 0) {
    for (const m of monsters.values()) if (m.alive && Math.hypot(m.x - p.x, m.y - p.y) <= sk.radius) targets.push(m);
  }

  // Heals and wards.
  const heals = [];
  const ox = sk.style === 'dash' ? oldX : p.x, oy = sk.style === 'dash' ? oldY : p.y;
  if (sk.healPct) {
    const hr = sk.healRadius || 5;
    for (const pl of players.values()) {
      if (pl.dead || !pl.ws) continue;
      if (pl.id !== p.id && dist({ x: ox, y: oy }, pl) > hr) continue;
      const amount = Math.round(pl.maxHp * sk.healPct + p.atk * (sk.healAtk || 0.5));
      const actual = Math.min(pl.maxHp - pl.hp, amount);
      pl.hp += actual;
      heals.push({ id: pl.id, x: +pl.x.toFixed(2), y: +pl.y.toFixed(2), amt: Math.round(actual) });
      sendSelf(pl);
    }
  }
  if (sk.shieldPct) {
    const wr = sk.style === 'cleave' ? 0 : (sk.wardRadius || sk.radius || 2.5);
    const amount = Math.round(p.maxHp * sk.shieldPct + p.atk * 0.4);
    for (const pl of players.values()) {
      if (pl.dead || !pl.ws) continue;
      if (pl.id !== p.id && (wr <= 0 || dist({ x: ox, y: oy }, pl) > wr)) continue;
      pl.shield = Math.max(pl.shield || 0, amount);
      pl.shieldUntil = now + 6500;
      if (pl.id !== p.id) sendSelf(pl);
    }
  }

  const castEvt = {
    type: 'cast', sid: p.id, slot, style: sk.style, color: cls.color, color2: cls.color2, cls: p.cls, tier: p.tier,
    basic: false, x: +oldX.toFixed(2), y: +oldY.toFixed(2), tx: +tx.toFixed(2), ty: +ty.toFixed(2),
    radius: sk.radius || 0, heals,
  };
  if (sk.style === 'heal' || sk.style === 'ward' || sk.style === 'protocol') {
    castEvt.tx = +ox.toFixed(2); castEvt.ty = +oy.toFixed(2);
    castEvt.radius = Math.max(sk.radius || 0, sk.radius > 0 && sk.style === 'protocol' ? sk.healRadius || sk.radius : (sk.healRadius || sk.wardRadius || sk.radius || 2.6));
  }
  broadcast({ t: 'fx', e: castEvt });

  for (const m of targets) {
    doPlayerDamage(p, m, p.atk * (sk.mult || 0), { slot, style: sk.style, pierce: sk.pierce || 0, main: !!(target && m.id === target.id) });
  }
  sendSelf(p);
}

function onMonsterDeath(m, killer) {
  const now = Date.now();
  m.alive = false; m.targetId = null; m.wanderTo = null; m.moving = false; m.deadAt = now;
  if (m.def.boss) { m.respawnAt = now + BOSS.respawnMs; m.x = m.homeX; m.y = m.homeY; }
  else m.respawnAt = now + 8500 + Math.random() * 5500;

  let entries = [...m.dmg.entries()].filter(([pid, rec]) => rec.last > now - 25000 && players.has(pid));
  if (!entries.length && players.has(killer.id)) entries = [[killer.id, { amount: 1, last: now }]];
  const total = entries.reduce((a, [, r]) => a + r.amount, 0) || 1;
  const bonus = entries.length > 1 ? 1.2 : 1;
  for (const [pid, rec] of entries) {
    const pl = players.get(pid);
    if (!pl) continue;
    const share = entries.length === 1 ? 1 : rec.amount / total;
    const rw = m.elite ? ELITE.rewardMult : 1;
    const xp = Math.max(1, Math.round(m.def.xp * rw * bonus * share));
    const jxp = Math.max(1, Math.round(m.def.jobXp * rw * bonus * share));
    const cr = Math.max(1, Math.round(m.def.credits * rw * bonus * share));
    award(pl, xp, jxp, cr);
    sendToast(pl, `Defeated ${monsterLabel(m)}:  +${xp} XP  ·  +${jxp} JP  ·  +${cr} credits`, 'reward');
    sendSelf(pl);
  }
  m.dmg.clear();
  broadcast({
    t: 'fx', e: {
      type: 'mdeath', id: m.id, x: +m.x.toFixed(2), y: +m.y.toFixed(2), boss: !!m.def.boss, elite: m.elite ? 1 : 0,
      color: m.def.color, scale: (m.def.scale || 1) * (m.elite ? ELITE.scaleMult : 1),
    },
  });
  if (m.def.boss) system('The Aether Leviathan has fallen! The rifts calm for a while.');
  saveSoon();
}

// ------------------------------------------------------------------ actions
function tryEvolve(p) {
  const now = Date.now();
  if (p.dead) return;
  if (p.tier >= 3) { sendToast(p, 'You have already reached your final evolution.', 'info'); return; }
  if (Math.hypot(p.x - EVOLVE_NPC.x, p.y - EVOLVE_NPC.y) > 5.2) {
    sendToast(p, 'Find Fate Weaver Lyra in Nexus Haven to evolve.', 'warn'); return;
  }
  const req = PROGRESSION.evolveReqs[p.tier];
  const cls = classOf(p);
  const nextTier = cls.tiers[p.tier];
  const missing = [];
  if (p.level < req.level) missing.push(`level ${req.level}`);
  if (p.jobLevel < req.job) missing.push(`job level ${req.job}`);
  if (p.credits < req.credits) missing.push(`${req.credits} credits`);
  if (missing.length) {
    sendToast(p, `Lyra shakes her head. You still need: ${missing.join(', ')}.`, 'warn');
    return;
  }
  p.credits -= req.credits;
  p.tier += 1;
  refresh(p);
  p.hp = p.maxHp; p.sp = p.maxSp; p.shield = 0; p.shieldUntil = 0;
  p.cd = [0, 0, 0, 0, 0]; p.basicReadyAt = 0; p.flaskReadyAt = 0;
  p.path = []; p.pathGoal = null; p.followId = null; p.followAttack = false;
  p.moving = false; p.facing = 1;
  broadcast({
    t: 'fx', e: {
      type: 'evolve', pid: p.id, name: p.name, cls: p.cls, tier: p.tier, color: cls.color, color2: cls.color2,
      x: +p.x.toFixed(2), y: +p.y.toFixed(2), title: nextTier.name,
    },
  });
  system(`${p.name} transcended into ${nextTier.name}, ${nextTier.title}!`);
  sendToast(p, `Ascension complete! You are now ${nextTier.name}, ${nextTier.title}. New power awakens.`, 'levelup');
  sendSelf(p);
  saveNow();
}

function useFlask(p) {
  const now = Date.now();
  if (p.dead) return;
  if (now < p.flaskReadyAt) return;
  if (p.hp >= p.maxHp && p.sp >= p.maxSp) { sendToast(p, 'You are already at full vitality.', 'info'); return; }
  if (p.flasks <= 0) {
    if (p.credits >= PROGRESSION.flaskRefillCost) {
      p.credits -= PROGRESSION.flaskRefillCost; p.flasks = 1;
      sendToast(p, `Refilled an Aether Flask for ${PROGRESSION.flaskRefillCost} credits.`, 'info');
    } else { sendToast(p, `No flasks left. Refills cost ${PROGRESSION.flaskRefillCost} credits.`, 'warn'); return; }
  }
  p.flasks -= 1;
  p.flaskReadyAt = now + PROGRESSION.flaskCooldown;
  const heal = Math.round(p.maxHp * PROGRESSION.flaskHeal);
  const sp = Math.round(p.maxSp * PROGRESSION.flaskRestore);
  p.hp = Math.min(p.maxHp, p.hp + heal);
  p.sp = Math.min(p.maxSp, p.sp + sp);
  broadcast({
    t: 'fx', e: {
      type: 'cast', sid: p.id, slot: -1, style: 'flask', color: '#8dffd2', cls: p.cls, tier: p.tier, basic: false,
      x: +p.x.toFixed(2), y: +p.y.toFixed(2), tx: +p.x.toFixed(2), ty: +p.y.toFixed(2), radius: 1.7,
      heals: [{ id: p.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2), amt: heal }],
    },
  });
  sendSelf(p); saveSoon();
}

// ------------------------------------------------------------------ tick loop
function tick() {
  const now = Date.now();
  const dt = Math.min(0.06, Math.max(0.001, (now - lastTick) / 1000));
  lastTick = now; tickCount++;

  for (const p of players.values()) {
    if (p.dead) {
      if (now >= p.respawnAt) respawnPlayer(p);
      continue;
    }
    if (p.shield > 0 && now >= p.shieldUntil) { p.shield = 0; p.shieldUntil = 0; sendSelf(p); }
    p.moving = false;

    if (p.followId) {
      const m = monsters.get(p.followId);
      if (!m || !m.alive) {
        p.followId = null; p.followAttack = false; p.path = []; p.pathGoal = null;
      } else {
        const d = dist(p, m);
        const desired = Math.max(0.7, p.followRange - 0.18);
        if (d <= desired) {
          p.path = []; p.pathGoal = null; faceTarget(p, m.x, m.y);
          if (p.followAttack && now >= p.basicReadyAt) useBasic(p, m);
        } else {
          if (!p.path.length || !p.pathGoal || Math.hypot(p.pathGoal.x - m.x, p.pathGoal.y - m.y) > 0.55 || now > p.followRepathAt) {
            p.path = findPath(p.x, p.y, m.x, m.y);
            p.pathGoal = { x: m.x, y: m.y };
            p.followRepathAt = now + 420;
          }
          if (p.path.length) stepPath(p, dt);
          else if (p.followAttack && now >= p.basicReadyAt && d <= p.range + 0.45) useBasic(p, m);
        }
      }
    } else if (p.input.x || p.input.y) {
      const sp = p.speed * dt;
      const moved = movePlayer(p, p.input.x * sp, p.input.y * sp);
      if (moved > 0) { p.moving = true; faceMove(p, p.input.x, p.input.y); }
    } else if (p.path.length) {
      stepPath(p, dt);
    }
  }

  for (const m of monsters.values()) {
    m.moving = false;
    if (!m.alive) {
      if (m.def.boss) {
        if (now >= m.respawnAt) {
          m.alive = true; m.hp = m.maxHp; m.x = m.homeX; m.y = m.homeY; m.targetId = null;
          m.nextAoeAt = now + 4000; m.nextAttackAt = now + 1200; m.dmg.clear(); m.aggroUntil = 0;
          broadcast({ t: 'fx', e: { type: 'bossSpawn', x: +m.x.toFixed(2), y: +m.y.toFixed(2), color: m.def.color } });
          system('The Aether Leviathan rises again in the Umbral Chasm!');
        }
      } else if (now >= m.respawnAt) {
        const z = ZONE_BY_ID[m.zone];
        let spot = randomRespawnSpot(m.zone, m.spawnHomeX, m.spawnHomeY, 4.5);
        if (!spot) spot = randomRespawnSpot(m.zone, z.center[0] + 0.5, z.center[1] + 0.5, 14.5);
        if (spot) {
          m.x = spot.x; m.y = spot.y; m.homeX = spot.x; m.homeY = spot.y;
          m.hp = m.maxHp; m.alive = true; m.targetId = null; m.aggroUntil = 0;
          m.nextAttackAt = 0; m.wanderTo = null; m.dmg.clear();
        }
      }
      continue;
    }
    if (m.def.boss) bossAI(m, now, dt); else monsterAI(m, now, dt);
  }

  if (tickCount % 3 === 0) broadcastSnap(now);
}

function broadcastSnap(now) {
  const ps = [], ms = [];
  for (const p of players.values()) {
    if (p.dead || !p.ws || p.ws.readyState !== 1) continue;
    ps.push({
      i: p.id, n: p.name, c: p.cls, t: p.tier, l: p.level, x: +p.x.toFixed(2), y: +p.y.toFixed(2),
      h: Math.round(p.hp), m: p.maxHp, v: p.moving ? 1 : 0, f: p.facing,
    });
  }
  for (const m of monsters.values()) {
    if (!m.alive) continue;
    ms.push({
      i: m.id, k: m.type, x: +m.x.toFixed(2), y: +m.y.toFixed(2), h: Math.max(0, Math.round(m.hp)), m: m.maxHp,
      v: m.moving ? 1 : 0, f: m.facing, t: m.targetId || 0, e: m.elite ? 1 : 0,
    });
  }
  broadcast({ t: 'snap', ts: now, p: ps, m: ms, boss: bossView() });
}

// ------------------------------------------------------------------ connection handling
function handleHello(ws, msg) {
  if (ws.player) return;
  let char = null;
  if (typeof msg.token === 'string' && chars[msg.token]) char = chars[msg.token];
  if (!char) {
    const name = String(msg.name || '').trim();
    const cls = String(msg.cls || '').trim();
    if (!name && !cls) { send(ws, { t: 'needCreate' }); return; }
    if (!/^[A-Za-z0-9_]{2,14}$/.test(name)) { send(ws, { t: 'createError', error: 'Names need 2-14 letters, numbers or underscores.' }); return; }
    if (!CLASS_BY_ID[cls]) { send(ws, { t: 'createError', error: 'Pick one of the six classes.' }); return; }
    if (Object.values(chars).some((c) => String(c.name).toLowerCase() === name.toLowerCase())) {
      send(ws, { t: 'createError', error: 'That hero name is already taken. Try another.' }); return;
    }
    const id = crypto.randomBytes(9).toString('hex');
    const st = deriveStats(cls, 1, 1);
    char = {
      id, name, cls, tier: 1, level: 1, jobLevel: 1, xp: 0, jobXp: 0, hp: st.maxHp, sp: st.maxSp,
      credits: PROGRESSION.startCredits, flasks: PROGRESSION.flaskStart, kills: 0,
      x: WORLD.spawn.x, y: WORLD.spawn.y, createdAt: Date.now(),
    };
    chars[id] = char;
    saveNow();
    console.log(`[hero] created ${name} (${cls}) id=${id}`);
  }
  attachPlayer(ws, char);
}

function attachPlayer(ws, char) {
  let p = players.get(char.id);
  let resumed = false;
  if (p) {
    // Same hero reconnecting: keep their runtime state, swap the socket.
    if (p.ws && p.ws !== ws) { try { p.ws.player = null; p.ws.close(4001, 'Session resumed'); } catch { /* ignore */ } }
    p.ws = ws; ws.player = p; resumed = true;
  } else {
    p = makeRuntime(char);
    players.set(p.id, p);
    ws.player = p; p.ws = ws;
  }
  p.input = { x: 0, y: 0 }; p.path = []; p.pathGoal = null; p.followId = null; p.followAttack = false;
  p.followRepathAt = 0; p.moving = false; p.cd = [0, 0, 0, 0, 0]; p.basicReadyAt = 0; p.flaskReadyAt = 0; p.lastChatAt = 0;
  if (p.dead || p.hp <= 0) {
    p.dead = false; refresh(p); p.hp = p.maxHp; p.sp = p.maxSp;
    const s = nearestFreeSpot(WORLD.spawn.x, WORLD.spawn.y); p.x = s.x; p.y = s.y;
  }
  if (!isWalkable(p.x, p.y, 0.27)) { const s = nearestFreeSpot(p.x, p.y); p.x = s.x; p.y = s.y; }
  p.shield = 0; p.shieldUntil = 0; p.respawnAt = 0;
  refresh(p);
  p.hp = clamp(p.hp, 1, p.maxHp); p.sp = clamp(p.sp, 0, p.maxSp);
  send(ws, {
    t: 'welcome', you: selfView(p), ts: Date.now(), online: players.size,
    chat: recentChats.slice(-30), boss: bossView(),
  });
  broadcastOnline();
  if (!resumed) system(`${p.name} the ${tierInfo(p).name} entered Aetheria.`);
  console.log(`[join] ${p.name} lv${p.level} tier${p.tier} (${resumed ? 'resumed' : 'new session'}) online=${players.size}`);
}

function handleMessage(ws, msg) {
  if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return;
  if (!ws.player) {
    if (msg.t === 'hello') handleHello(ws, msg);
    return;
  }
  const p = ws.player;
  if (p.ws !== ws) return;
  const now = Date.now();
  switch (msg.t) {
    case 'input': {
      if (p.dead) return;
      let dx = Number(msg.x) || 0, dy = Number(msg.y) || 0;
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      if (len < 0.05) { dx = 0; dy = 0; }
      p.input = { x: dx, y: dy };
      p.path = []; p.pathGoal = null; p.followId = null; p.followAttack = false;
      break;
    }
    case 'moveTo': {
      if (p.dead) return;
      let x = Number(msg.x), y = Number(msg.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      x = clamp(x, 2.4, MAP.N - 2.4); y = clamp(y, 2.4, MAP.N - 2.4);
      p.input = { x: 0, y: 0 }; p.followId = null; p.followAttack = false;
      p.path = findPath(p.x, p.y, x, y); p.pathGoal = null;
      break;
    }
    case 'follow': {
      if (p.dead) return;
      const m = monsters.get(Number(msg.id));
      if (!m || !m.alive) return;
      if (dist(p, m) > 26) { sendToast(p, 'That enemy is too far away.', 'warn'); return; }
      p.input = { x: 0, y: 0 };
      p.followId = m.id; p.followAttack = !!msg.attack;
      p.followRange = clamp(Number(msg.stopRange) || p.range, 0.9, 12.5);
      p.path = []; p.pathGoal = null; p.followRepathAt = 0;
      break;
    }
    case 'act': {
      useSkill(p, clamp(Number(msg.slot) | 0, 0, 4), msg.target);
      break;
    }
    case 'evolve': tryEvolve(p); break;
    case 'flask': useFlask(p); break;
    case 'ping': send(ws, { t: 'pong', ts: now }); break;
    case 'chat': {
      if (now - p.lastChatAt < 650) return;
      let text = String(msg.text || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 160);
      if (!text) return;
      p.lastChatAt = now;
      pushChat({ from: p.id, name: p.name, cls: p.cls, tier: p.tier, text, channel: 'world', ts: now });
      break;
    }
    default: break;
  }
}

// ------------------------------------------------------------------ HTTP + WebSocket
const app = express();
app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use('/shared', express.static(path.join(__dirname, 'shared')));
app.get('/healthz', (_req, res) => {
  res.json({ ok: true, online: players.size, monsters: [...monsters.values()].filter((m) => m.alive).length, boss: bossView(), uptime: Math.round(process.uptime()) });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.player = null;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', (data) => {
    let msg = null;
    try { msg = JSON.parse(data.toString()); } catch { return; }
    try { handleMessage(ws, msg); } catch (e) { console.error('[ws] handler error:', e); }
  });
  ws.on('close', () => {
    const p = ws.player;
    if (!p || p.ws !== ws) return;
    players.delete(p.id);
    syncChar(p);
    saveSoon();
    broadcastOnline();
    console.log(`[leave] ${p.name} online=${players.size}`);
  });
  ws.on('error', () => { /* close handler does the cleanup */ });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) { try { ws.terminate(); } catch { /* ignore */ } continue; }
    ws.isAlive = false;
    try { ws.ping(); } catch { /* ignore */ }
  }
}, 30000);

// ------------------------------------------------------------------ boot
buildMonsters();
lastTick = Date.now();
setInterval(tick, 50);
setInterval(() => { if (players.size > 0) saveNow(); }, 6000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`AETHERFALL Online listening on http://0.0.0.0:${PORT}`);
  console.log(`Loaded ${Object.keys(chars).length} saved heroes, ${monsters.size} monsters in the world.`);
});

function shutdown() {
  console.log('\nShutting down, saving heroes...');
  saveNow();
  try { wss.close(); } catch { /* ignore */ }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1200).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
