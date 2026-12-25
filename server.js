// AETHERFALL Online - authoritative multiplayer server.
// Serves the browser client and runs the shared world over WebSocket.
import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import * as YUKA from './shared/vendor/yuka.module.js';
import {
  WORLD, MAP, PROGRESSION, CLASS_BY_ID, MONSTERS, SPAWN_TABLE, ZONE_BY_ID, EVOLVE_NPC, BOSS, ELITE, NPCS, SUMMON,
  xpToNext, jobXpToNext, deriveStats, classOf, tierInfo, zoneAt, isWalkable,
} from './shared/game-data.js';
import { QUESTS, QUEST_BY_ID, questStatus, storeQuestLog, loadQuestLog, questsView, currentStep, questKeepClear } from './shared/quests.js';
import { FISH, FORAGE, SHRINES, SHRINE_MS, DIG, shrineCost, SPOTS, SPOT_BY_ID, rollFish, emptyField, resetSpots } from './shared/activities.js';
import { ITEM_BY_ID, SCHOOL_BY_ID, INV_MAX, SLOTS, sanitizeGear, gearBonus, trinketMods, sumMods, emptyMods, rollTrinket, sellValue, rollDrop, PROC_STYLE, FORGE_SLOTS, forgeCost, forgeRoll } from './shared/gear.js';
import { BOUNTY_NPC, ensureBounties, creditBounty, claimBounty, bountiesView } from './shared/bounties.js';
import { RIFT, RIFT_NPC, RIFT_CACHE, HEROIC, PARTY, riftWaveSpec, riftWaveReward } from './shared/endgame.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Place side activity spots clear of every quest area.
resetSpots(questKeepClear());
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
    credits: p.credits, flasks: p.flasks, kills: p.kills, shards: p.shards || 0,
    hp: Math.max(1, Math.round(p.hp)), sp: Math.max(0, Math.round(p.sp)),
    x: +p.x.toFixed(2), y: +p.y.toFixed(2), lastSeen: Date.now(),
    quests: storeQuestLog(p.quests), field: p.field, bounties: p.bounties || [],
    riftEssence: p.riftEssence || 0, riftBest: p.riftBest || 0, riftRuns: p.riftRuns || 0, heroic: !!p.heroic,
    gear: { equipped: { ...p.gear.equipped }, inventory: [...p.gear.inventory] },
    blessing: p.blessing ? { zone: p.blessing.zone, until: p.blessing.until } : null,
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
let nextSummonId = 1;
let boss = null;
const parties = new Map();     // party id -> { id, leader, members: [player id] }
let nextPartyId = 1;
const spotState = new Map(); // activity spot id -> { nextAt } (forage and chest respawn timers)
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
function loadField(saved) {
  const f = emptyField();
  if (saved && typeof saved === 'object') {
    if (saved.fish && typeof saved.fish === 'object') {
      for (const [id, n] of Object.entries(saved.fish)) if (FISH[id] && Number(n) > 0) f.fish[id] = Math.floor(Number(n));
    }
    if (saved.herbs && typeof saved.herbs === 'object') {
      for (const [id, n] of Object.entries(saved.herbs)) if (Number(n) > 0) f.herbs[id] = Math.floor(Number(n));
    }
    f.chests = Math.max(0, Math.floor(Number(saved.chests) || 0));
    f.digs = Math.max(0, Math.floor(Number(saved.digs) || 0));
    f.shrines = Math.max(0, Math.floor(Number(saved.shrines) || 0));
    f.bounties = Math.max(0, Math.floor(Number(saved.bounties) || 0));
    if (saved.records && typeof saved.records === 'object') {
      for (const [id, n] of Object.entries(saved.records)) if (FISH[id] && Number(n) > 0) f.records[id] = +Number(n).toFixed(2);
    }
  }
  return f;
}

// Active blessing modifiers (the trinket part is read straight from the gear).
function blessingMods(p) {
  return p && p.blessing && p.blessing.until > Date.now() ? p.blessing.mods : null;
}
function refresh(p) {
  const st = deriveStats(p.cls, p.tier, p.level);
  const gb = gearBonus(p.gear && p.gear.equipped);
  const mods = sumMods(trinketMods(p.gear && p.gear.equipped), blessingMods(p));
  p.mods = mods;
  p.maxHp = Math.max(1, Math.round((st.maxHp + gb.hp) * (1 + mods.hpPct / 100)));
  p.maxSp = st.maxSp + gb.sp;
  p.atk = Math.round((st.atk + gb.atk) * (1 + mods.atkPct / 100) * 10) / 10;
  p.def = Math.round((st.def + gb.def) * (1 + mods.defPct / 100) * 10) / 10;
  p.range = st.range; p.speed = +(st.speed * (1 + mods.spdPct / 100)).toFixed(3);
}

function makeRuntime(c) {
  const cls = CLASS_BY_ID[c.cls] ? c.cls : 'vanguard';
  const clsDef = CLASS_BY_ID[cls];
  const p = {
    ...c, cls,
    tier: clamp(Number(c.tier) || 1, 1, clsDef.tiers.length),
    level: clamp(Number(c.level) || 1, 1, PROGRESSION.maxLevel),
    jobLevel: clamp(Number(c.jobLevel) || 1, 1, PROGRESSION.maxJob),
    xp: Number(c.xp) || 0, jobXp: Number(c.jobXp) || 0,
    credits: Number.isFinite(c.credits) ? c.credits : PROGRESSION.startCredits,
    flasks: Number.isFinite(c.flasks) ? c.flasks : PROGRESSION.flaskStart,
    kills: Number(c.kills) || 0,
    shards: Math.max(0, Math.floor(Number(c.shards) || 0)),
    x: Number.isFinite(c.x) ? c.x : WORLD.spawn.x,
    y: Number.isFinite(c.y) ? c.y : WORLD.spawn.y,
    ws: null, path: [], pathGoal: null, input: { x: 0, y: 0 }, followId: null, followAttack: false,
    followRange: 2, followRepathAt: 0, moving: false, facing: 1, cd: [0, 0, 0, 0, 0, 0, 0],
    basicReadyAt: 0, flaskReadyAt: 0, shield: 0, shieldUntil: 0, dead: false, respawnAt: 0, lastChatAt: 0,
    fish: null, collectReadyAt: 0, summons: [], blessing: null, mods: emptyMods(), _spSyncAt: 0,
    rift: null, riftEssence: Math.max(0, Math.floor(Number(c.riftEssence) || 0)),
    riftBest: Math.max(0, Math.floor(Number(c.riftBest) || 0)), riftRuns: Math.max(0, Math.floor(Number(c.riftRuns) || 0)),
    heroic: !!c.heroic, invite: null, partyId: null,
  };
  p.quests = loadQuestLog(c.quests, Date.now());
  p.field = loadField(c.field);
  p.bounties = ensureBounties(c.bounties, p.level);
  p.gear = sanitizeGear(c.gear);
  p.gearCd = { w: 0, a: 0 };
  const b = c.blessing;
  if (b && SHRINES[b.zone] && Number(b.until) > Date.now()) {
    const z = SHRINES[b.zone];
    p.blessing = { zone: b.zone, name: z.name, desc: z.desc, mods: z.mods, until: Number(b.until) };
  }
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
    credits: p.credits, flasks: p.flasks, kills: p.kills, shards: p.shards || 0,
    x: +p.x.toFixed(2), y: +p.y.toFixed(2), dead: !!p.dead, respawnAt: p.respawnAt || 0,
    cd: p.cd.map((v) => Math.round(v || 0)), flaskReadyAt: p.flaskReadyAt || 0, basicReadyAt: p.basicReadyAt || 0,
    atk: p.atk, def: p.def, range: p.range, speed: p.speed, zone: zoneAt(p.x, p.y),
    tierName: t.name, tierTitle: t.title, color: classOf(p).color, color2: classOf(p).color2,
    quests: questsView(p.quests, p.level),
    field: { fish: { ...p.field.fish }, herbs: { ...p.field.herbs }, chests: p.field.chests, digs: p.field.digs || 0, shrines: p.field.shrines || 0, bounties: p.field.bounties || 0, records: { ...(p.field.records || {}) } },
    bounties: bountiesView(p.bounties),
    gear: { equipped: { weapon: p.gear.equipped.weapon || null, armor: p.gear.equipped.armor || null, trinket: p.gear.equipped.trinket || null }, inventory: [...p.gear.inventory] },
    blessing: p.blessing && p.blessing.until > Date.now() ? { zone: p.blessing.zone, name: p.blessing.name, desc: p.blessing.desc, until: p.blessing.until } : null,
    rift: {
      essence: p.riftEssence || 0, best: p.riftBest || 0, runs: p.riftRuns || 0, unlock: RIFT.unlockLevel,
      active: !!(p.rift && p.rift.active), wave: p.rift ? p.rift.wave || 0 : 0, nextAt: p.rift ? p.rift.nextAt || 0 : 0,
      left: p.rift && p.rift.active ? (p.rift.monsters || []).filter((id) => monsters.has(id)).length : 0, heroic: !!p.heroic,
    },
    party: partyView(p),
    partyInvite: p.invite ? { fromName: p.invite.fromName, expiresAt: p.invite.at + PARTY.inviteMs } : null,
    fishing: p.fish ? { state: p.fish.state, x: +p.fish.x.toFixed(2), y: +p.fish.y.toFixed(2), until: p.fish.until || 0 } : null,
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
  if (m.customName) return m.customName;
  return (m.elite ? ELITE.label + ' ' : '') + m.def.name;
}

function createMonster(type, x, y, opts = {}) {
  const def = MONSTERS[type];
  const elite = !!opts.elite && !def.boss;
  const maxHp = Math.max(1, Math.round(def.hp * (elite ? ELITE.hpMult : 1) * (opts.hpMult ?? 1)));
  const m = {
    id: nextMonsterId++, type, def, x, y, homeX: x, homeY: y, spawnHomeX: x, spawnHomeY: y, zone: zoneAt(x, y),
    elite, atk: def.atk * (elite ? ELITE.atkMult : 1) * (opts.atkMult ?? 1), armor: def.def * (elite ? ELITE.defMult : 1) * (opts.defMult ?? 1),
    hp: maxHp, maxHp, alive: true, respawnAt: 0, deadAt: 0,
    targetId: null, aggroUntil: 0, nextAttackAt: 0, nextAoeAt: 0,
    nextWander: 0, wanderTo: null, wanderUntil: 0, moving: false, facing: 1, dmg: new Map(),
    customName: opts.name || null, scaleMult: opts.scaleMult || 1, speedMult: opts.speedMult || 1,
    quest: opts.quest || null, warded: !!opts.warded, aggro: opts.aggro || null, wardNoteAt: 0, ai: null,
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

// Wild monsters steer with Yuka: a seek force to their target plus a separation force from
// close neighbours, so packs spread out and curve toward a player. Tile collisions, the hub
// safe zone and all leash rules stay in moveMonsterToward. Quest monsters keep the old
// straight-line move so scripted stages stay exact.
const AI_NEIGHBORS = 2.6;
function aiVehicle(m) {
  if (m.ai) return m.ai;
  const v = new YUKA.Vehicle();
  v.position.set(m.x, 0, m.y);
  v.maxSpeed = m.def.speed * (m.speedMult || 1);
  v.maxForce = v.maxSpeed * 3.4;
  v.updateOrientation = false;
  v.neighbors = [];
  const seekTarget = new YUKA.Vector3(m.x, 0, m.y);
  const seek = new YUKA.SeekBehavior(seekTarget);
  seek.weight = 1;
  const separation = new YUKA.SeparationBehavior();
  separation.weight = 1.5;
  v.steering.add(seek);
  v.steering.add(separation);
  m.ai = { v, seekTarget, seek, separation };
  return m.ai;
}
function yukaMove(m, tx, ty, step, dt) {
  if (step <= 0) return false;
  if (m.quest) return moveMonsterToward(m, tx, ty, step);
  const ai = aiVehicle(m);
  ai.v.position.set(m.x, 0, m.y);
  ai.v.maxSpeed = m.def.speed * (m.speedMult || 1);
  ai.seekTarget.set(tx, 0, ty);
  ai.v.neighbors.length = 0;
  for (const o of monsters.values()) {
    if (o === m || !o.alive || o.quest || o.def.boss) continue;
    const dx = o.x - m.x, dy = o.y - m.y;
    if (dx * dx + dy * dy > AI_NEIGHBORS * AI_NEIGHBORS) continue;
    const ov = aiVehicle(o).v; ov.position.set(o.x, 0, o.y);
    ai.v.neighbors.push(ov);
  }
  ai.v.update(dt);
  const vx = ai.v.velocity.x, vz = ai.v.velocity.z, sp = Math.hypot(vx, vz);
  if (sp < 0.05) return moveMonsterToward(m, tx, ty, step);
  return moveMonsterToward(m, m.x + (vx / sp) * 2, m.y + (vz / sp) * 2, step);
}

// ------------------------------------------------------------------ combat: monsters
function applyMonsterHit(m, p, rawAtk, opts = {}) {
  if (p.dead) return;
  const now = Date.now();
  // Heroic Mode: Alphas and the world boss hit a heroic hero harder.
  if (p.heroic && m && !m.rift && !m.quest && (m.elite || m.def.boss)) rawAtk *= HEROIC.dmgTakenMult;
  let dmg = Math.max(1, rawAtk * (0.92 + Math.random() * 0.16) - p.def * 0.45);
  let absorbed = 0;
  if (p.shield > 0 && p.shieldUntil > now) {
    absorbed = Math.min(p.shield, dmg); p.shield = Math.max(0, p.shield - absorbed); dmg -= absorbed;
    if (p.shield === 0) p.shieldUntil = 0;
  }
  dmg = Math.round(dmg); absorbed = Math.round(absorbed);
  if (dmg > 0) p.hp = Math.max(0, p.hp - dmg);
  if (dmg > 0 && p.fish) cancelFishing(p);
  broadcast({
    t: 'fx', e: {
      type: 'hit', kind: 'monster', pid: p.id, sid: m.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2),
      amt: dmg, absorbed, style: opts.style || (m.def.boss ? 'bossBite' : 'mhit'),
    },
  });
  if (p.hp <= 0) killPlayer(p, m);
  else { if (dmg > 0 || absorbed > 0) tryArmorProc(p, m, now); sendSelf(p); }
}

function killPlayer(p, src) {
  const now = Date.now();
  if (p.dead) return;
  p.dead = true; p.hp = 0; p.shield = 0; p.shieldUntil = 0;
  p.path = []; p.pathGoal = null; p.followId = null; p.followAttack = false; p.input = { x: 0, y: 0 }; p.moving = false; p.fish = null;
  p.summons = [];
  if (p.rift) endRift(p, 'die');
  const lost = Math.floor(p.credits * PROGRESSION.deathCreditLoss);
  p.credits = Math.max(0, p.credits - lost);
  p.respawnAt = now + PROGRESSION.deathRespawnMs;
  resetQuestsOnDeath(p);
  broadcast({ t: 'fx', e: { type: 'death', pid: p.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: classOf(p).color } });
  sendToast(p, `You were defeated by ${monsterLabel(src)}. You lost ${lost} credits and return to Nexus Haven.`, 'danger');
  sendSelf(p); saveSoon();
}

function respawnPlayer(p) {
  const s = nearestFreeSpot(WORLD.spawn.x, WORLD.spawn.y);
  p.x = s.x; p.y = s.y; p.hp = p.maxHp; p.sp = p.maxSp; p.dead = false; p.respawnAt = 0;
  p.shield = 0; p.shieldUntil = 0; p.path = []; p.followId = null; p.cd = [0, 0, 0, 0, 0, 0, 0]; p.summons = [];
  p.basicReadyAt = 0; p.flaskReadyAt = 0;
  broadcast({ t: 'fx', e: { type: 'respawn', pid: p.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2) } });
  sendToast(p, 'The Waygate draws you back to Nexus Haven. Your vitality is restored.', 'info');
  sendSelf(p); saveSoon();
}

// Scripted event stages (boss / defend / chase / escort) take full focus: wandering zone
// creatures keep away from players who are busy with an event, so adds never ruin a stage.
const EVENT_STEP_TYPES = { boss: 1, defend: 1, chase: 1, escort: 1 };
function inScriptedEvent(p) {
  const log = p.quests && p.quests.active;
  if (!log) return false;
  for (const qid of Object.keys(log)) {
    const step = currentStep(QUEST_BY_ID[qid], log[qid]);
    if (step && EVENT_STEP_TYPES[step.type]) return true;
  }
  return false;
}
function monsterAI(m, now, dt) {
  let target = m.targetId ? players.get(m.targetId) : null;
  if (target && (target.dead || !target.ws || zoneAt(target.x, target.y) === 'hub'
    || Math.hypot(target.x - m.homeX, target.y - m.homeY) > 14 || now > m.aggroUntil
    || (!m.quest && inScriptedEvent(target)))) {
    target = null; m.targetId = null;
  }
  const spd = m.def.speed * (m.speedMult || 1);
  // Stunned monsters cannot move or attack for a short time.
  if (m.stunUntil && now < m.stunUntil) {
    m.moving = false; m.wanderTo = null;
    if (m.ai) m.ai.v.velocity.set(0, 0, 0);
    return;
  }
  if (!target) {
    let best = null, bd = m.aggro || m.def.aggro;
    for (const p of players.values()) {
      if (p.dead || !p.ws || zoneAt(p.x, p.y) === 'hub') continue;
      if (!m.quest && inScriptedEvent(p)) continue;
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
      const sp = Math.min(spd * dt, want);
      if (!yukaMove(m, target.x, target.y, sp, dt)) {
        // try to side-step around small obstacles while chasing
        const ang = Math.atan2(target.y - m.y, target.x - m.x) + (Math.random() < 0.5 ? 1 : -1) * 0.9;
        if (m.ai) m.ai.v.velocity.set(0, 0, 0);
        moveMonsterToward(m, m.x + Math.cos(ang) * 2, m.y + Math.sin(ang) * 2, spd * dt);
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
      moveMonsterToward(m, m.homeX, m.homeY, Math.min(spd * 0.7 * dt, dh - 1.0));
    } else {
      if (m.wanderTo) {
        const dw = Math.hypot(m.wanderTo.x - m.x, m.wanderTo.y - m.y);
        if (dw < 0.15 || now > m.wanderUntil) m.wanderTo = null;
        else yukaMove(m, m.wanderTo.x, m.wanderTo.y, Math.min(spd * 0.4 * dt, dw), dt);
      } else if (now > m.nextWander && !m.quest) {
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
function award(pl, xpGain, jobGain, creditGain, opts = {}) {
  const mods = pl.mods || null;
  if (mods) {
    xpGain = Math.round(xpGain * (1 + (mods.xpPct || 0) / 100));
    creditGain = Math.round(creditGain * (1 + (mods.goldPct || 0) / 100));
  }
  pl.xp += xpGain; pl.jobXp += jobGain; pl.credits += creditGain;
  if (opts.kill !== false) pl.kills += 1;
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
  if (m.quest && m.quest.owner !== p.id) {
    if (now > (p._qblockAt || 0)) { p._qblockAt = now + 4000; sendToast(p, 'This trial belongs to another hero.', 'info'); }
    return 0;
  }
  if (m.rift && m.rift.owner !== p.id) {
    if (now > (p._qblockAt || 0)) { p._qblockAt = now + 4000; sendToast(p, 'That rift belongs to another hero.', 'info'); }
    return 0;
  }
  const effDef = m.armor * (1 - (opts.pierce || 0));
  let dmg = Math.max(1, rawAtk - effDef * 0.55);
  // Heroic Mode: a heroic hero deals less damage to Alphas and the world boss.
  if (p.heroic && !m.rift && !m.quest && (m.elite || m.def.boss)) dmg *= HEROIC.dmgDealtMult;
  dmg *= 0.92 + Math.random() * 0.16;
  const crit = Math.random() < 0.12;
  if (crit) dmg *= 1.55;
  if (m.warded) {
    dmg = Math.max(1, dmg * 0.12);
    if (now > (m.wardNoteAt || 0)) {
      m.wardNoteAt = now + 4500;
      const ow = m.quest && players.get(m.quest.owner);
      if (ow) sendToast(ow, 'The wards absorb most of the blow. Break the wards first!', 'warn');
    }
  }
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
  if (m.alive) tryWeaponProc(p, m, now);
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
  const summonCount = sk.summon || 0;
  // A pure summon skill cannot be cast when every skeleton is already up.
  if (summonCount && !(sk.mult > 0) && (p.summons || []).length >= maxSummons(p)) {
    sendToast(p, `You already command ${p.summons.length} skeletons. Ascend to command more.`, 'info'); return;
  }
  let target = null, tx = p.x, ty = p.y;
  if (sk.target === 'enemy') {
    target = monsters.get(Number(targetId));
    if (!target || !target.alive) { sendToast(p, 'Pick an enemy target first.', 'warn'); return; }
    if (dist(p, target) > sk.range + 0.55) { sendToast(p, `${sk.name} is out of range. Move closer.`, 'warn'); return; }
    tx = target.x; ty = target.y;
  }
  const oldX = p.x, oldY = p.y;
  p.sp -= sk.mana;
  const cdr = 1 - Math.min(0.6, ((p.mods && p.mods.cdrPct) || 0) / 100);
  p.cd[slot] = now + Math.round(sk.cooldown * 1000 * cdr);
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
  if (sk.spPct) {
    const sr = sk.healRadius || 5;
    for (const pl of players.values()) {
      if (pl.dead || !pl.ws) continue;
      if (pl.id !== p.id && dist({ x: ox, y: oy }, pl) > sr) continue;
      const gain = Math.min(pl.maxSp - pl.sp, Math.round(pl.maxSp * sk.spPct));
      if (gain > 0) { pl.sp += gain; heals.push({ id: pl.id, x: +pl.x.toFixed(2), y: +pl.y.toFixed(2), amt: 0, sp: gain }); sendSelf(pl); }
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

  let dealtTotal = 0; const stunned = [];
  for (const m of targets) {
    dealtTotal += doPlayerDamage(p, m, p.atk * (sk.mult || 0), { slot, style: sk.style, pierce: sk.pierce || 0, main: !!(target && m.id === target.id) });
    if (sk.stunMs && m.alive && !m.def.boss) { m.stunUntil = Math.max(m.stunUntil || 0, now + sk.stunMs); stunned.push(m); }
  }
  for (const m of stunned) qFloat(m.x, m.y - 0.5, 'Stunned', '#ffe08a', 0);
  if (sk.leechPct && dealtTotal > 0 && !p.dead && p.hp < p.maxHp) {
    const heal = Math.round(dealtTotal * sk.leechPct);
    if (heal > 0) { p.hp = Math.min(p.maxHp, p.hp + heal); qFloat(p.x, p.y - 0.5, '+' + heal, '#8dffd2', 0); }
  }
  if (target && target.alive) tryWeaponProc(p, target, now);
  if (summonCount) raiseSkeletons(p, summonCount, now);
  sendSelf(p);
}

// ------------------------------------------------------------------ necromancer skeletons
function maxSummons(p) {
  return SUMMON.baseMax + Math.max(0, p.tier - 1);
}

function raiseSkeletons(p, count, now) {
  p.summons = p.summons || [];
  let raised = 0;
  for (let i = 0; i < count; i++) {
    if (p.summons.length >= maxSummons(p)) {
      // At the cap: renew the skeleton with the least time left.
      let old = p.summons[0];
      for (const s of p.summons) if (s.until < old.until) old = s;
      old.until = now + SUMMON.lifeMs;
      continue;
    }
    let sx = p.x, sy = p.y;
    const base = Math.random() * Math.PI * 2;
    for (let k = 0; k < 8; k++) {
      const a = base + k * 0.85, r = 0.85 + (k % 3) * 0.32;
      const nx = p.x + Math.cos(a) * r, ny = p.y + Math.sin(a) * r;
      if (isWalkable(nx, ny, 0.24)) { sx = nx; sy = ny; break; }
    }
    const s = {
      id: nextSummonId++, ownerId: p.id, x: sx, y: sy, until: now + SUMMON.lifeMs,
      nextAttackAt: now + 400, facing: 1, moving: false, targetId: null,
    };
    p.summons.push(s); raised += 1;
    broadcast({ t: 'fx', e: { type: 'raise', sid: s.id, pid: p.id, x: +sx.toFixed(2), y: +sy.toFixed(2) } });
  }
  return raised;
}

function moveSummonToward(s, tx, ty, step) {
  if (step <= 0) return false;
  const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
  if (d < 1e-4) return false;
  const ux = dx / d, uy = dy / d, len = Math.min(step, d);
  const tryPos = (nx, ny) => { if (!isWalkable(nx, ny, 0.24)) return false; s.x = nx; s.y = ny; return true; };
  let ok = tryPos(s.x + ux * len, s.y + uy * len)
    || tryPos(s.x + ux * len, s.y) || tryPos(s.x, s.y + uy * len);
  if (!ok) {
    for (const a of [0.7, -0.7, 1.3, -1.3]) {
      const c = Math.cos(a), sn = Math.sin(a);
      if (tryPos(s.x + (ux * c - uy * sn) * len, s.y + (ux * sn + uy * c) * len)) { ok = true; break; }
    }
  }
  if (ok) { s.moving = true; faceMove(s, ux, uy); }
  return ok;
}

function tickSummons(now, dt) {
  for (const p of players.values()) {
    const list = p.summons;
    if (!list || !list.length) continue;
    if (p.dead || !p.ws) { p.summons = []; continue; }
    const limit = maxSummons(p);
    if (list.length > limit) list.length = limit;
    const ownerInHub = zoneAt(p.x, p.y) === 'hub';
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i];
      if (now >= s.until) {
        list.splice(i, 1);
        broadcast({ t: 'fx', e: { type: 'vanish', x: +s.x.toFixed(2), y: +s.y.toFixed(2), color: '#b48cff' } });
        continue;
      }
      s.moving = false;
      let t = s.targetId ? monsters.get(s.targetId) : null;
      if (t && (!t.alive || ownerInHub || Math.hypot(t.x - p.x, t.y - p.y) > 16
        || Math.hypot(t.x - s.x, t.y - s.y) > 12 || (t.quest && t.quest.owner !== p.id) || (t.rift && t.rift.owner !== p.id))) t = null;
      if (!t && !ownerInHub) {
        let best = null, bd = SUMMON.seek;
        for (const m of monsters.values()) {
          if (!m.alive) continue;
          if (m.quest && m.quest.owner !== p.id) continue;
          if (m.rift && m.rift.owner !== p.id) continue;
          const away = Math.hypot(m.x - p.x, m.y - p.y);
          if (away > 14) continue;
          const d = Math.min(Math.hypot(m.x - s.x, m.y - s.y), away + 1.5);
          if (d < bd) { bd = d; best = m; }
        }
        if (best) t = best;
      }
      s.targetId = t ? t.id : null;
      const spd = SUMMON.speed * dt;
      if (t) {
        const d = Math.hypot(t.x - s.x, t.y - s.y);
        if (d > SUMMON.range * 0.9) {
          moveSummonToward(s, t.x, t.y, Math.min(spd, d - SUMMON.range * 0.8));
        } else {
          faceTarget(s, t.x, t.y);
          if (now >= s.nextAttackAt) {
            s.nextAttackAt = now + SUMMON.cd;
            broadcast({
              t: 'fx', e: {
                type: 'cast', sid: s.id, style: 'slash', color: '#cdb8ff', color2: '#9dffb0', cls: 'necromancer',
                summon: 1, basic: true, x: +s.x.toFixed(2), y: +s.y.toFixed(2), tx: +t.x.toFixed(2), ty: +t.y.toFixed(2), radius: 0,
              },
            });
            doPlayerDamage(p, t, p.atk * SUMMON.dmgMult * (0.9 + Math.random() * 0.2), { style: 'slash' });
          }
        }
      } else {
        const d = Math.hypot(p.x - s.x, p.y - s.y);
        if (d > 16) {
          // Too far behind: step out of the dust beside the owner.
          for (let k = 0; k < 8; k++) {
            const a = Math.random() * Math.PI * 2, r = 0.9 + (k % 3) * 0.3;
            const nx = p.x + Math.cos(a) * r, ny = p.y + Math.sin(a) * r;
            if (isWalkable(nx, ny, 0.24)) { s.x = nx; s.y = ny; break; }
          }
        } else if (d > 1.4) {
          moveSummonToward(s, p.x, p.y, Math.min(spd * 1.15, d - 1.05));
        } else {
          faceTarget(s, p.x, p.y);
        }
      }
    }
  }
}

// ------------------------------------------------------------------ gear procs & drops
function canProcHit(p, m) {
  return m && m.alive && (!m.quest || m.quest.owner === p.id) && (!m.rift || m.rift.owner === p.id);
}

function gearProcCast(p, proc, tx, ty) {
  const sc = SCHOOL_BY_ID[proc.school] || { color: '#8fe6ff', color2: '#ffffff' };
  broadcast({
    t: 'fx', e: {
      type: 'cast', sid: p.id, slot: -2, proc: 1, procName: proc.name, style: PROC_STYLE[proc.shape] || 'bolt',
      color: sc.color, color2: sc.color2, cls: p.cls, tier: p.tier, basic: false,
      x: +p.x.toFixed(2), y: +p.y.toFixed(2), tx: +tx.toFixed(2), ty: +ty.toFixed(2), radius: 0,
    },
  });
  qFloat(p.x, p.y - 0.3, proc.name, sc.color, 0);
}

function gearProcChance(p, proc) {
  return proc.chance + Math.min(0.5, ((p.mods && p.mods.procPct) || 0) / 100);
}
function tryWeaponProc(p, target, now) {
  if (p.dead || !p.gear) return;
  const it = ITEM_BY_ID[p.gear.equipped.weapon];
  const proc = it && it.proc;
  if (!proc || !target) return;
  if (now < (p.gearCd.w || 0)) return;
  if (Math.random() >= gearProcChance(p, proc)) return;
  p.gearCd.w = now + proc.cd;
  gearProcCast(p, proc, target.x, target.y);
  const style = proc.style;
  const dmg = p.atk * (proc.mult || 0);
  if (proc.shape === 'nova') {
    for (const m of [...monsters.values()]) if (canProcHit(p, m) && Math.hypot(m.x - p.x, m.y - p.y) <= 2.9) doPlayerDamage(p, m, dmg, { style });
  } else if (proc.shape === 'blast') {
    for (const m of [...monsters.values()]) if (canProcHit(p, m) && Math.hypot(m.x - target.x, m.y - target.y) <= 2.7) doPlayerDamage(p, m, dmg, { style });
  } else if (proc.shape === 'chain') {
    const near = [...monsters.values()].filter((m) => canProcHit(p, m) && Math.hypot(m.x - target.x, m.y - target.y) <= 4.5)
      .sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y)).slice(0, 3);
    for (const m of near) doPlayerDamage(p, m, dmg, { style });
  } else {
    const dealt = doPlayerDamage(p, target, dmg, { style });
    if (proc.shape === 'drain' && dealt > 0) p.hp = Math.min(p.maxHp, p.hp + Math.round(dealt * 0.4));
  }
  sendSelf(p);
}

function tryArmorProc(p, attacker, now) {
  if (p.dead || !p.gear) return;
  const it = ITEM_BY_ID[p.gear.equipped.armor];
  const proc = it && it.proc;
  if (!proc) return;
  if (now < (p.gearCd.a || 0)) return;
  if (Math.random() >= gearProcChance(p, proc)) return;
  if (proc.shape === 'mend' && p.hp >= p.maxHp) return;
  if (proc.shape === 'ward' && (p.shield || 0) >= p.maxHp * 0.5) return;
  p.gearCd.a = now + proc.cd;
  gearProcCast(p, proc, p.x, p.y);
  const style = proc.style;
  if (proc.shape === 'thorns') {
    if (attacker && canProcHit(p, attacker)) doPlayerDamage(p, attacker, p.atk * (proc.mult || 0), { style });
  } else if (proc.shape === 'burst') {
    for (const m of [...monsters.values()]) if (canProcHit(p, m) && Math.hypot(m.x - p.x, m.y - p.y) <= 2.8) doPlayerDamage(p, m, p.atk * (proc.mult || 0), { style });
  } else if (proc.shape === 'ward') {
    p.shield = Math.max(p.shield || 0, Math.round(p.maxHp * proc.shieldPct + p.atk * 0.4));
    p.shieldUntil = now + 6500;
  } else if (proc.shape === 'mend') {
    p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * proc.healPct + p.atk * 0.3));
  }
  sendSelf(p);
}

function gearLine(it) {
  return it.proc ? it.proc.brief : it.passive.brief;
}
function grantItem(pl, id, prefix = 'Found') {
  const it = ITEM_BY_ID[id]; if (!it) return;
  const rar = it.rarity;
  const rarName = rar.charAt(0).toUpperCase() + rar.slice(1);
  const slotName = it.slot;
  let msg;
  if (!pl.gear.equipped[it.slot]) {
    pl.gear.equipped[it.slot] = id;
    refresh(pl); pl.hp = Math.min(pl.hp, pl.maxHp);
    msg = `${prefix} ${it.name} (${rarName} ${slotName}, Lv ${it.ilvl}) — equipped! ${gearLine(it)}`;
  } else if (pl.gear.inventory.length < INV_MAX) {
    pl.gear.inventory.push(id);
    msg = `${prefix} ${it.name} (${rarName} ${slotName}, Lv ${it.ilvl}). ${gearLine(it)} — press G to open your pack.`;
  } else {
    const cr = sellValue(it); pl.credits += cr;
    msg = `${prefix} ${it.name}, but your pack is full. Salvaged for ${cr} credits.`;
  }
  sendToast(pl, msg, 'reward');
  sendSelf(pl); saveSoon();
}

function maybeDropGear(pl, m) {
  const lvl = m.def.level || 1;
  const ilvl = clamp(lvl + Math.floor(Math.random() * 3) - 1, 1, 40);
  const id = rollDrop(ilvl, { elite: m.elite, boss: !!m.def.boss });
  if (id) grantItem(pl, id);
}

function handleGear(p, msg, now) {
  if (p.dead || !p.gear) return;
  const act = String(msg.action || '');
  if (act === 'equip') {
    const id = String(msg.id || '');
    const it = ITEM_BY_ID[id];
    const idx = p.gear.inventory.indexOf(id);
    if (!it || idx < 0) return;
    p.gear.inventory.splice(idx, 1);
    const old = p.gear.equipped[it.slot];
    p.gear.equipped[it.slot] = id;
    if (old) p.gear.inventory.push(old);
    refresh(p); p.hp = Math.min(p.hp, p.maxHp); p.sp = Math.min(p.sp, p.maxSp);
    sendToast(p, `Equipped ${it.name}. ${gearLine(it)}`, 'info');
  } else if (act === 'unequip') {
    const slot = SLOTS.includes(msg.slot) ? msg.slot : 'weapon';
    const id = p.gear.equipped[slot];
    if (!id) return;
    if (p.gear.inventory.length >= INV_MAX) { sendToast(p, 'Your pack is full.', 'warn'); return; }
    p.gear.equipped[slot] = null; p.gear.inventory.push(id);
    refresh(p); p.hp = Math.min(p.hp, p.maxHp);
  } else if (act === 'salvage') {
    const id = String(msg.id || '');
    const idx = p.gear.inventory.indexOf(id);
    const it = ITEM_BY_ID[id];
    if (!it || idx < 0) return;
    p.gear.inventory.splice(idx, 1);
    const cr = sellValue(it); p.credits += cr;
    sendToast(p, `Salvaged ${it.name} for ${cr} credits.`, 'info');
  } else return;
  sendSelf(p); saveSoon();
}

// ------------------------------------------------------------------ the Runeforge
function handleForge(p, msg) {
  if (p.dead) return;
  const slot = String(msg.slot || '');
  if (!FORGE_SLOTS.includes(slot)) return;
  const cost = forgeCost(slot, p.level);
  const shards = p.shards || 0;
  if (shards < cost.shards || p.credits < cost.credits) {
    sendToast(p, `The Runeforge asks for ${cost.shards} Aether Shards and ${cost.credits} credits.`, 'warn');
    return;
  }
  let id = null;
  if (slot === 'trinket') {
    const owned = [...(p.gear.equipped.trinket ? [p.gear.equipped.trinket] : []), ...p.gear.inventory];
    id = rollTrinket(owned);
    if (!id) { sendToast(p, 'You already own every trinket. The Runeforge has nothing new for your trinket slot.', 'info'); return; }
  } else {
    id = forgeRoll(slot, p.level);
    if (!id) return;
  }
  p.shards = shards - cost.shards;
  p.credits -= cost.credits;
  broadcast({ t: 'fx', e: { type: 'ping', x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: '#ffb25e' } });
  grantItem(p, id, 'Forged');
  sendSelf(p); saveSoon();
}

// ------------------------------------------------------------------ bounty board
function handleBounty(p, msg) {
  if (p.dead) return;
  if (String(msg.action || '') !== 'claim') return;
  const npc = NPCS.find((n) => n.id === BOUNTY_NPC);
  if (!npc || dist(p, npc) > 7.5) { sendToast(p, 'Visit Bounty Master Rook at the Bounty Board in Nexus Haven to claim that contract.', 'warn'); return; }
  const res = claimBounty(p.bounties, msg.id, p.level);
  if (!res || res.error === 'missing') return;
  if (res.error === 'incomplete') { sendToast(p, `That contract is not finished yet (${res.bounty.have} / ${res.bounty.need}).`, 'warn'); return; }
  const r = res.reward;
  const md = MONSTERS[res.claimed.type] || { name: res.claimed.type };
  const zb = ZONE_BY_ID[res.claimed.zone] || { name: res.claimed.zone };
  award(p, r.xp, r.jobXp, r.credits);
  p.shards = (p.shards || 0) + r.shards;
  p.field.bounties = (p.field.bounties || 0) + 1;
  broadcast({ t: 'fx', e: { type: 'ping', x: +npc.x.toFixed(2), y: +npc.y.toFixed(2), color: '#ffd36e' } });
  qFloat(p.x, p.y, 'Bounty paid!', '#ffd36e', 1);
  sendToast(p, `Bounty paid: ${res.claimed.need} ${md.name} in ${zb.name}. +${r.xp} XP · +${r.jobXp} JP · +${r.credits} credits · +${r.shards} shard${r.shards > 1 ? 's' : ''}`, 'reward');
  sendSelf(p); saveSoon();
}

function onMonsterDeath(m, killer) {
  const now = Date.now();
  m.alive = false; m.targetId = null; m.wanderTo = null; m.moving = false; m.deadAt = now;
  if (m.quest) {
    m.dmg.clear();
    broadcast({
      t: 'fx', e: {
        type: 'mdeath', id: m.id, x: +m.x.toFixed(2), y: +m.y.toFixed(2), boss: m.quest.role === 'boss', quest: 1, elite: m.elite ? 1 : 0,
        color: m.def.color, scale: (m.def.scale || 1) * (m.scaleMult || 1) * (m.elite ? ELITE.scaleMult : 1),
      },
    });
    monsters.delete(m.id);
    const owner = players.get(m.quest.owner);
    if (owner && owner.quests && owner.quests.active[m.quest.qid]) onQuestKill(owner, m.quest.qid, m.quest.role, m);
    else for (const [qid, run] of Object.entries(owner?.quests?.active || {})) if (run.monsters) run.monsters = run.monsters.filter((id) => id !== m.id);
    return;
  }
  if (m.rift) {
    // Rift creatures belong to one hero and vanish when they fall.
    m.respawnAt = Infinity; m.dmg.clear();
    broadcast({
      t: 'fx', e: {
        type: 'mdeath', id: m.id, x: +m.x.toFixed(2), y: +m.y.toFixed(2), boss: false, elite: m.elite ? 1 : 0,
        color: m.def.color, scale: (m.def.scale || 1) * (m.scaleMult || 1) * (m.elite ? ELITE.scaleMult : 1),
      },
    });
    const owner = players.get(m.rift.owner);
    monsters.delete(m.id);
    if (owner && owner.rift && owner.rift.active) {
      owner.rift.monsters = (owner.rift.monsters || []).filter((id) => id !== m.id);
      const rw = m.rewardMult || 1;
      const xp = Math.max(1, Math.round(m.def.xp * rw));
      const jxp = Math.max(1, Math.round(m.def.jobXp * rw));
      const cr = Math.max(1, Math.round(m.def.credits * rw));
      award(owner, xp, jxp, cr);
      const sh = m.elite ? (Math.random() < 0.6 ? 2 : 1) : 1;
      owner.shards = (owner.shards || 0) + sh;
      const healPct = (owner.mods && owner.mods.healOnKillPct) || 0;
      if (healPct > 0 && !owner.dead && owner.hp < owner.maxHp) owner.hp = Math.min(owner.maxHp, owner.hp + Math.round(owner.maxHp * healPct / 100));
      sendToast(owner, `Defeated ${monsterLabel(m)}:  +${xp} XP  ·  +${jxp} JP  ·  +${cr} credits  ·  +${sh} shard${sh > 1 ? 's' : ''}`, 'reward');
      if (m.elite) maybeDropGear(owner, m);
      sendSelf(owner);
      if (!owner.rift.monsters.length) riftWaveCleared(owner);
    }
    saveSoon();
    return;
  }
  if (m.def.boss) { m.respawnAt = now + BOSS.respawnMs; m.x = m.homeX; m.y = m.homeY; }
  else m.respawnAt = now + 8500 + Math.random() * 5500;

  let entries = [...m.dmg.entries()].filter(([pid, rec]) => rec.last > now - 25000 && players.has(pid));
  if (!entries.length && killer && players.has(killer.id)) entries = [[killer.id, { amount: 1, last: now }]];
  const total = entries.reduce((a, [, r]) => a + r.amount, 0) || 1;
  const bonus = entries.length > 1 ? 1.2 : 1;
  for (const [pid, rec] of entries) {
    const pl = players.get(pid);
    if (!pl) continue;
    const share = entries.length === 1 ? 1 : rec.amount / total;
    const rw = m.elite ? ELITE.rewardMult : 1;
    // Heroic Mode: Alphas and the world boss pay a heroic hero much more.
    const heroicHit = !!pl.heroic && (m.elite || !!m.def.boss);
    const hr = heroicHit ? HEROIC.rewardMult : 1;
    const xp = Math.max(1, Math.round(m.def.xp * rw * hr * bonus * share));
    const jxp = Math.max(1, Math.round(m.def.jobXp * rw * hr * bonus * share));
    const cr = Math.max(1, Math.round(m.def.credits * rw * hr * bonus * share));
    award(pl, xp, jxp, cr);
    let sh = m.def.boss ? 10 : m.elite ? (Math.random() < 0.55 ? 2 : 1) : (Math.random() < 0.28 ? 1 : 0);
    let essence = 0;
    if (heroicHit) {
      sh += m.def.boss ? HEROIC.shardBonusBoss : HEROIC.shardBonusElite;
      essence = m.def.boss ? HEROIC.essenceBoss : HEROIC.essenceAlpha;
      pl.riftEssence = (pl.riftEssence || 0) + essence;
    }
    if (sh) pl.shards = (pl.shards || 0) + sh;
    const doneB = creditBounty(pl.bounties, m.zone, m.type);
    const healPct = (pl.mods && pl.mods.healOnKillPct) || 0;
    if (healPct > 0 && !pl.dead && pl.hp < pl.maxHp) pl.hp = Math.min(pl.maxHp, pl.hp + Math.round(pl.maxHp * healPct / 100));
    sendToast(pl, `Defeated ${monsterLabel(m)}${heroicHit ? ' (Heroic)' : ''}:  +${xp} XP  ·  +${jxp} JP  ·  +${cr} credits${sh ? `  ·  +${sh} shard${sh > 1 ? 's' : ''}` : ''}${essence ? `  ·  +${essence} Rift Essence` : ''}`, 'reward');
    for (const b of doneB) {
      const md = MONSTERS[b.type] || { name: b.type };
      const zb = ZONE_BY_ID[b.zone] || { name: b.zone };
      sendToast(pl, `Bounty ready: ${b.need} ${md.name} in ${zb.name}. Claim it at Bounty Master Rook in Nexus Haven.`, 'quest');
    }
    sendSelf(pl);
    maybeDropGear(pl, m);
  }
  // Party share: the killer's party members nearby get part of the reward, even without a hit.
  const kp = killer ? partyOf(killer) : null;
  if (kp) {
    const helped = new Set(entries.map(([pid]) => pid));
    for (const pid of kp.members) {
      if (helped.has(pid)) continue;
      const pl = players.get(pid);
      if (!pl || pl.dead || !pl.ws) continue;
      if (Math.hypot(pl.x - m.x, pl.y - m.y) > PARTY.shareRange) continue;
      const rw = m.elite ? ELITE.rewardMult : 1;
      const xp = Math.max(1, Math.round(m.def.xp * rw * bonus * PARTY.shareXp));
      const jxp = Math.max(1, Math.round(m.def.jobXp * rw * bonus * PARTY.shareXp));
      const cr = Math.max(1, Math.round(m.def.credits * rw * bonus * PARTY.shareCredits));
      award(pl, xp, jxp, cr, { kill: false });
      sendToast(pl, `Party share: ${monsterLabel(m)}:  +${xp} XP  ·  +${jxp} JP  ·  +${cr} credits`, 'reward');
      sendSelf(pl);
    }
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

// ------------------------------------------------------------------ quests & scripted events
function qFloat(x, y, text, color = '#ffe08a', big = 0) {
  broadcast({ t: 'fx', e: { type: 'float', x: +x.toFixed(2), y: +y.toFixed(2), text, color, big } });
}

function clearQuestMonsters(run) {
  if (!run || !run.monsters) return;
  for (const id of run.monsters) monsters.delete(id);
  run.monsters = [];
}

function suspendQuests(p) {
  for (const run of Object.values(p.quests.active)) {
    clearQuestMonsters(run);
    run.echo = null; run.wards = 0; run.active = false; run.timer = 0; run.wavesDone = 0; run.leaveT = 0; run.needsResume = true;
  }
}

function resetQuestsOnDeath(p) {
  const now = Date.now();
  for (const [qid, run] of Object.entries(p.quests.active)) {
    const q = QUEST_BY_ID[qid]; if (!q) continue;
    const step = q.steps[run.step]; if (!step || step.type === 'talk' || step.type === 'choice') continue;
    failStep(p, q, run, '', now, true);
  }
}

function questSpawnSpot(zone, cx, cy, radius, opts = {}) {
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2, r = radius * (0.35 + Math.random() * 0.65);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (zoneAt(x, y) !== zone) continue;
    if (!isWalkable(x, y, 0.44)) continue;
    if (Math.hypot(x - WORLD.hub.x, y - WORLD.hub.y) < WORLD.hub.r + 1.4) continue;
    if (zone === 'chasm' && Math.hypot(x - WORLD.bossHome.x, y - WORLD.bossHome.y) < 5.6) continue;
    let near = false;
    for (const pl of players.values()) if (!pl.dead && pl.ws && Math.hypot(pl.x - x, pl.y - y) < (opts.minPlayerDist || 2.4)) near = true;
    if (near) continue;
    return { x, y };
  }
  return null;
}

function spawnQuestList(p, q, run, list, role, cx, cy, radius, now) {
  let spawned = 0;
  for (const spec of list) {
    const n = spec.n || 1;
    for (let i = 0; i < n; i++) {
      const spot = questSpawnSpot(q.zone, cx, cy, radius);
      if (!spot) continue;
      const m = createMonster(spec.type, spot.x, spot.y, {
        hpMult: spec.hpMult ?? 1, atkMult: spec.atkMult ?? 1, defMult: spec.defMult ?? 1, speedMult: spec.speedMult ?? 1,
        elite: !!spec.elite, name: spec.name || null, scaleMult: spec.scaleMult || 1,
        quest: { owner: p.id, qid: q.id, role },
      });
      m.aggro = spec.aggro || null;
      m.nextAttackAt = now + 900 + Math.random() * 900;
      m.aggroUntil = now + 16000;
      if (role !== 'ward') { m.targetId = p.id; m.aggroUntil = now + 16000; }
      run.monsters.push(m.id);
      spawned++;
    }
  }
  return spawned;
}

function spawnBossStep(p, q, run, step, now) {
  run.wards = 0; run.monsters = [];
  const hasWards = step.spawns.some((o) => o.role === 'ward');
  for (const sp of step.spawns) {
    let x = sp.x, y = sp.y;
    if (!isWalkable(x, y, 0.4)) { const s = nearestFreeSpot(x, y); x = s.x; y = s.y; }
    const m = createMonster(sp.type, x, y, {
      hpMult: sp.hpMult ?? 1, atkMult: sp.atkMult ?? 1, defMult: sp.defMult ?? 1, speedMult: sp.speedMult ?? 1,
      elite: !!sp.elite, name: sp.name, scaleMult: sp.scaleMult || 1, warded: sp.role === 'boss' && hasWards,
      quest: { owner: p.id, qid: q.id, role: sp.role },
    });
    m.aggro = sp.aggro || null;
    m.nextAttackAt = now + 1200;
    if (sp.role === 'boss') { m.targetId = p.id; m.aggroUntil = now + 30000; }
    if (sp.role === 'ward') run.wards++;
    run.monsters.push(m.id);
  }
  broadcast({ t: 'fx', e: { type: 'bossSpawn', x: step.anchor.x, y: step.anchor.y, color: '#ffb56b' } });
  if (step.startMsg) sendToast(p, step.startMsg, 'quest');
}

function enterStep(p, q, run, idx, opts = {}) {
  const now = opts.now || Date.now();
  clearQuestMonsters(run);
  run.step = idx; run.active = false; run.timer = 0; run.wavesDone = 0; run.leaveT = 0; run.ambushDone = false;
  run.wards = 0; run.echo = null; run.caught = false; run.lastSelfAt = 0; run.needsResume = false;
  const step = q.steps[idx];
  if (!step) return;
  if (!opts.keepLit) run.lit = [];
  if (step.type === 'escort') {
    run.sx = step.start.x; run.sy = step.start.y; run.ambushDone = false;
    if (!opts.quiet) { sendToast(p, step.startMsg || 'Escort started!', 'quest'); qFloat(p.x, p.y, 'New objective', '#ffd36e', 1); }
  } else if (step.type === 'boss') {
    spawnBossStep(p, q, run, step, now);
    if (!opts.quiet) qFloat(p.x, p.y, 'New objective', '#ffd36e', 1);
  } else if (step.type === 'chase') {
    placeChaseEcho(q, run, step, p);
    run.echoGraceUntil = now + 900;
    if (!opts.quiet) { sendToast(p, step.startMsg || 'Chase started!', 'quest'); qFloat(step.anchor.x, step.anchor.y, 'Rift Echo!', step.color || '#c49bff', 1); }
  } else if (step.type === 'fish' && !opts.quiet) {
    sendToast(p, step.startMsg || step.text, 'quest');
    qFloat(p.x, p.y, 'New objective', '#ffd36e', 1);
  } else if (step.type === 'talk' && !opts.quiet) {
    sendToast(p, step.text, 'quest');
  }
  sendSelf(p);
}

function advanceStep(p, q, run, now) {
  clearQuestMonsters(run);
  run.echo = null;
  const next = run.step + 1;
  if (next >= q.steps.length) { completeQuest(p, q, run, now); return; }
  run.lit = [];
  qFloat(p.x, p.y, 'Objective complete', '#ffe08a', 1);
  broadcast({ t: 'fx', e: { type: 'ping', x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: '#ffe08a' } });
  enterStep(p, q, run, next, { now });
  saveSoon();
}

function failStep(p, q, run, msg, now, quiet) {
  clearQuestMonsters(run);
  run.echo = null; run.wards = 0;
  if (!quiet) {
    if (msg) sendToast(p, msg, 'warn');
    qFloat(p.x, p.y, 'Stage reset', '#ff8f7a', 1);
  }
  enterStep(p, q, run, run.step, { now, quiet: true });
  saveSoon();
}

function onQuestKill(owner, qid, role, m) {
  const now = Date.now();
  const run = owner.quests.active[qid]; if (!run) return;
  run.monsters = (run.monsters || []).filter((id) => id !== m.id);
  const q = QUEST_BY_ID[qid]; const step = q && q.steps[run.step];
  if (!step || step.type !== 'boss') return;
  if (role === 'boss') {
    qFloat(m.x, m.y, `${m.customName || 'Boss'} falls!`, '#ffd36e', 1);
    sendToast(owner, `${m.customName || 'The boss'} is defeated!`, 'quest');
    advanceStep(owner, q, run, now);
    return;
  }
  if (role === 'ward') {
    run.wards = Math.max(0, (run.wards || 0) - 1);
    if (run.wards === 0) {
      for (const id of run.monsters) { const bm = monsters.get(id); if (bm && bm.quest && bm.quest.role === 'boss') bm.warded = false; }
      sendToast(owner, step.wardsBrokenMsg || 'The wards shatter!', 'levelup');
      qFloat(m.x, m.y, 'Wards broken!', '#ffe08a', 1);
    }
    sendSelf(owner);
  }
}

function completeQuest(p, q, run, now) {
  clearQuestMonsters(run);
  delete p.quests.active[q.id];
  if (!p.quests.done.includes(q.id)) p.quests.done.push(q.id);
  const rw = q.rewards || { xp: 0, jobXp: 0, credits: 0 };
  broadcast({ t: 'fx', e: { type: 'questdone', pid: p.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: '#ffe08a' } });
  qFloat(p.x, p.y, 'Quest Complete', '#ffe08a', 1);
  if (q.turnInLine) sendToast(p, q.turnInLine, 'quest');
  award(p, rw.xp || 0, rw.jobXp || 0, rw.credits || 0);
  sendToast(p, `Quest complete: ${q.name}  ·  +${rw.xp} XP  ·  +${rw.jobXp} JP  ·  +${rw.credits} credits`, 'reward');
  sendSelf(p);
  saveSoon();
}

function handleQuest(p, msg, now) {
  if (p.dead) return;
  const action = String(msg.action || '');
  const npc = NPCS.find((n) => n.id === msg.npc);
  if (action === 'accept') {
    const q = QUEST_BY_ID[msg.id]; if (!q) return;
    const giver = NPCS.find((n) => n.id === q.giver);
    if (!giver || dist(p, giver) > 7.5) { sendToast(p, `Speak with ${giver ? giver.name : 'the quest giver'} to accept that quest.`, 'warn'); return; }
    const st = questStatus(q, p);
    if (st === 'active') { sendToast(p, 'That quest is already in your journal.', 'info'); return; }
    if (st === 'done') { sendToast(p, 'You already completed that quest.', 'info'); return; }
    if (st !== 'available') {
      sendToast(p, q.minLevel > p.level ? `Requires level ${q.minLevel}.` : 'Finish the earlier quest first.', 'warn'); return;
    }
    const run = makeRunFor(q, null, now);
    p.quests.active[q.id] = run;
    enterStep(p, q, run, 0, { now });
    sendToast(p, `Quest accepted: ${q.name}`, 'quest');
    saveSoon();
    return;
  }
  if (action === 'talk') {
    if (!npc || dist(p, npc) > 7.5) return;
    for (const [qid, run] of Object.entries(p.quests.active)) {
      const q = QUEST_BY_ID[qid]; const step = q && q.steps[run.step];
      if (step && step.type === 'talk' && step.npc === npc.id) {
        broadcast({ t: 'fx', e: { type: 'ping', x: npc.x, y: npc.y, color: '#ffe08a' } });
        completeQuest(p, q, run, now);
        return;
      }
    }
    sendToast(p, npc.name + ' has nothing more for you right now.', 'info');
    return;
  }
  if (action === 'interact') {
    const qid = String(msg.id || ''); const run = p.quests.active[qid]; const q = QUEST_BY_ID[qid];
    if (!run || !q) return;
    const step = q.steps[run.step]; if (!step) return;
    const role = String(msg.role || '');
    if (step.type === 'sequence' || step.type === 'gather') {
      const obj = step.objects.find((o) => o.role === role); if (!obj) return;
      if (dist(p, obj) > 3.0) { sendToast(p, 'Move closer.', 'warn'); return; }
      if (run.lit.includes(role)) return;
      if (step.type === 'sequence') {
        const expected = step.order[run.lit.length];
        if (role !== expected) {
          run.lit = [];
          broadcast({ t: 'fx', e: { type: 'ping', x: obj.x, y: obj.y, color: '#ff6b78' } });
          sendToast(p, step.wrongMsg || 'The sequence resets.', 'warn');
          sendSelf(p);
          return;
        }
        run.lit.push(role);
      } else {
        run.lit.push(role);
      }
      broadcast({ t: 'fx', e: { type: 'ping', x: obj.x, y: obj.y, color: obj.color || '#ffe08a' } });
      qFloat(obj.x, obj.y, step.type === 'gather' ? (step.floatText || 'Thawed!') : (obj.short + ' wakes'), obj.color || '#ffe08a', 0);
      let amb = null;
      if (step.type === 'sequence') {
        if (step.ambushAfter && run.lit.length === step.ambushAfter.when && !run.ambushDone) { run.ambushDone = true; amb = step.ambushAfter; }
      } else {
        clearQuestMonsters(run);
        if (step.ambush) amb = step.ambush;
      }
      if (amb) {
        spawnQuestList(p, q, run, amb.monsters, 'ambush', p.x, p.y, 5.0, now);
        if (amb.msg) sendToast(p, amb.msg, 'danger');
        qFloat(p.x, p.y, 'Ambush!', '#ff8f7a', 1);
      }
      const need = step.type === 'sequence' ? step.order.length : step.objects.length;
      if (run.lit.length >= need) {
        if (step.type === 'gather' && step.msg) sendToast(p, step.msg, 'quest');
        broadcast({ t: 'fx', e: { type: 'ping', x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: '#ffe08a' } });
        advanceStep(p, q, run, now);
      } else sendSelf(p);
      return;
    }
    if (step.type === 'interact') {
      const o = step.object;
      if (role && o.role && role !== o.role) return;
      if (dist(p, o) > 3.4) { sendToast(p, 'Move closer.', 'warn'); return; }
      run.lit = [o.role];
      broadcast({ t: 'fx', e: { type: 'ping', x: o.x, y: o.y, color: o.color || '#ffe08a' } });
      qFloat(o.x, o.y, o.label + ' wakes!', o.color || '#ffe08a', 1);
      if (step.msg) sendToast(p, step.msg, 'quest');
      advanceStep(p, q, run, now);
      return;
    }
    if (step.type === 'chase') {
      if (!run.echo) return;
      if (Math.hypot(p.x - run.echo.x, p.y - run.echo.y) > 2.6) { sendToast(p, 'Get closer to the echo!', 'warn'); return; }
      catchEcho(p, q, run, step, now);
    }
    return;
  }
  if (action === 'choose') {
    const qid = String(msg.id || ''); const run = p.quests.active[qid]; const q = QUEST_BY_ID[qid];
    if (!run || !q) return;
    const step = q.steps[run.step];
    if (!step || step.type !== 'choice') return;
    const ch = step.choices.find((c) => c.id === msg.choice); if (!ch) return;
    run.choice = ch.id;
    broadcast({ t: 'fx', e: { type: 'ping', x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: '#c49bff' } });
    qFloat(p.x, p.y, 'Choice made', '#d9b8ff', 1);
    sendToast(p, ch.result, 'quest');
    const bonus = ch.bonus || {};
    if (bonus.xp || bonus.jobXp || bonus.credits) {
      award(p, bonus.xp || 0, bonus.jobXp || 0, bonus.credits || 0);
      const parts = [];
      if (bonus.xp) parts.push(`+${bonus.xp} XP`);
      if (bonus.jobXp) parts.push(`+${bonus.jobXp} JP`);
      if (bonus.credits) parts.push(`+${bonus.credits} credits`);
      sendToast(p, 'Bonus: ' + parts.join(' · '), 'reward');
    }
    advanceStep(p, q, run, now);
  }
}

function makeRunFor(q, saved, now) {
  const run = {
    step: 0, startedAt: now, lit: [], choice: null, needsResume: false, active: false, timer: 0, wavesDone: 0, wards: 0,
    monsters: [], leaveT: 0, ambushDone: false, sx: 0, sy: 0, whiteoutUntil: 0, echo: null, echoT: 0, echoDir: 1, echoFlipAt: 0, caught: false, lastSelfAt: 0,
  };
  if (saved) {
    run.step = clamp(Number(saved.step) | 0, 0, q.steps.length - 1);
    run.startedAt = Number(saved.startedAt) || now;
    run.lit = Array.isArray(saved.lit) ? saved.lit.slice() : [];
    run.choice = saved.choice || null;
  }
  return run;
}

function resumeStep(p, q, run, now) {
  const step = q.steps[run.step];
  run.needsResume = false; run.active = false; run.timer = 0; run.wavesDone = 0; run.leaveT = 0; run.echo = null; run.wards = 0; run.monsters = []; run.caught = false;
  if (!step) return;
  if (step.type === 'escort') { run.sx = step.start.x; run.sy = step.start.y; run.ambushDone = false; }
  else if (step.type === 'boss') { spawnBossStep(p, q, run, step, now); sendToast(p, `${q.name}: the battle resumes!`, 'quest'); }
  else if (step.type === 'chase') { run.echo = { x: step.anchor.x, y: step.anchor.y }; run.echoT = 0; run.echoDir = 1; run.echoFlipAt = 0; }
  sendSelf(p);
}

function catchEcho(p, q, run, step, now) {
  if (run.caught) return;
  run.caught = true;
  if (step.caughtMsg) sendToast(p, step.caughtMsg, 'quest');
  const ex = run.echo ? run.echo.x : p.x, ey = run.echo ? run.echo.y : p.y;
  qFloat(ex, ey, 'Caught!', step.color || '#c49bff', 1);
  broadcast({ t: 'fx', e: { type: 'ping', x: +ex.toFixed(2), y: +ey.toFixed(2), color: step.color || '#c49bff' } });
  advanceStep(p, q, run, now);
}

function tickEscort(p, q, run, step, now, dt) {
  const d = step.dest;
  const dx = p.x - run.sx, dy = p.y - run.sy, gap = Math.hypot(dx, dy);
  if (gap > 1.25) {
    const move = Math.min(gap - 1.15, 3.6 * dt);
    const nx = run.sx + (dx / gap) * move, ny = run.sy + (dy / gap) * move;
    if (isWalkable(nx, ny, 0.26)) { run.sx = nx; run.sy = ny; }
    else if (isWalkable(nx, run.sy, 0.26)) run.sx = nx;
    else if (isWalkable(run.sx, ny, 0.26)) run.sy = ny;
  }
  if (step.ambush && !run.ambushDone) {
    const total = Math.hypot(d.x - step.start.x, d.y - step.start.y) || 1;
    const frac = clamp(1 - Math.hypot(run.sx - d.x, run.sy - d.y) / total, 0, 1);
    if (frac >= (step.ambush.at ?? 0.45)) {
      run.ambushDone = true;
      clearQuestMonsters(run);
      spawnQuestList(p, q, run, step.ambush.monsters, 'ambush', p.x, p.y, 5.2, now);
      sendToast(p, step.ambush.msg, 'danger');
      qFloat(p.x, p.y, 'Ambush!', '#ff8f7a', 1);
      if (step.whiteout) {
        run.whiteoutUntil = now + step.whiteout;
        broadcast({ t: 'fx', e: { type: 'whiteout', dur: step.whiteout } });
        system('A whiteout sweeps across Frostspire Reach!');
      }
    }
  }
  if (Math.hypot(p.x - run.sx, p.y - run.sy) > 11) {
    run.leaveT += dt * 1000;
    if (run.leaveT >= 4000) { failStep(p, q, run, 'You left the Sprite behind. The escort resets.', now); return; }
  } else run.leaveT = 0;
  if (Math.hypot(run.sx - d.x, run.sy - d.y) <= d.r && Math.hypot(p.x - d.x, p.y - d.y) <= d.r + 1.6) {
    if (step.doneMsg) sendToast(p, step.doneMsg, 'quest');
    qFloat(d.x, d.y, 'Escort complete!', '#8fe6ff', 1);
    broadcast({ t: 'fx', e: { type: 'ping', x: d.x, y: d.y, color: '#8fe6ff' } });
    advanceStep(p, q, run, now);
  }
}

function tickDefend(p, q, run, step, now, dt) {
  const a = step.anchor;
  const d = Math.hypot(p.x - a.x, p.y - a.y);
  if (!run.active) {
    if (d <= 3.6 && zoneAt(p.x, p.y) === q.zone) {
      run.active = true; run.timer = 0; run.wavesDone = 0; run.leaveT = 0;
      if (step.startMsg) sendToast(p, step.startMsg, 'quest');
      qFloat(a.x, a.y, 'Hold the ring!', '#ffd36e', 1);
      broadcast({ t: 'fx', e: { type: 'ping', x: a.x, y: a.y, color: '#ffd36e' } });
      sendSelf(p);
    } else return;
  }
  run.timer += dt * 1000;
  while (run.wavesDone < step.waves.length && step.waves[run.wavesDone].at * 1000 <= run.timer) {
    const w = step.waves[run.wavesDone++];
    spawnQuestList(p, q, run, w.monsters, 'wave', p.x, p.y, 6.2, now);
    sendToast(p, `Wave ${run.wavesDone} / ${step.waves.length}!`, 'danger');
  }
  if (d > a.r + 2.0) {
    run.leaveT += dt * 1000;
    if (run.leaveT >= 5000) { failStep(p, q, run, step.leaveMsg || 'You left the ring. The hold resets.', now); return; }
  } else run.leaveT = 0;
  if (run.timer >= step.duration * 1000) {
    clearQuestMonsters(run);
    run.active = false;
    if (step.doneMsg) sendToast(p, step.doneMsg, 'quest');
    qFloat(a.x, a.y, 'Held!', '#ffd36e', 1);
    broadcast({ t: 'fx', e: { type: 'ping', x: a.x, y: a.y, color: '#ffe08a' } });
    advanceStep(p, q, run, now);
    return;
  }
  if (now - run.lastSelfAt >= 500) { run.lastSelfAt = now; sendSelf(p); }
}

// The echo appears on the far side of its ring, opposite the player, so it never spawns in reach.
function placeChaseEcho(q, run, step, p) {
  const a = step.anchor, R = Math.max(2.5, (step.arena || 0) * 0.6);
  const base = Math.atan2(p.y - a.y, p.x - a.x) + Math.PI;
  run.echoT = base; run.echoDir = Math.random() < 0.5 ? 1 : -1; run.echoFlipAt = 0;
  const ex = a.x + Math.cos(base) * R, ey = a.y + Math.sin(base) * R;
  if (isWalkable(ex, ey, 0.3) && zoneAt(ex, ey) === q.zone) run.echo = { x: ex, y: ey };
  else run.echo = { x: a.x, y: a.y };
}

function tickChase(p, q, run, step, now, dt) {
  if (!run.echo) { placeChaseEcho(q, run, step, p); run.echoGraceUntil = now + 900; }
  const a = step.anchor, R = Math.max(2.5, step.arena * 0.6), spd = 3.3;
  if (Math.hypot(run.echo.x - p.x, run.echo.y - p.y) < 3.8 && now > run.echoFlipAt) { run.echoDir *= -1; run.echoFlipAt = now + 1300; }
  run.echoT += dt * 1.15 * run.echoDir;
  const tx = a.x + Math.cos(run.echoT) * R, ty = a.y + Math.sin(run.echoT) * R;
  const dx = tx - run.echo.x, dy = ty - run.echo.y, dd = Math.hypot(dx, dy);
  if (dd > 0.02) {
    const mv = Math.min(dd, spd * dt);
    const nx = run.echo.x + (dx / dd) * mv, ny = run.echo.y + (dy / dd) * mv;
    if (isWalkable(nx, ny, 0.3) && zoneAt(nx, ny) === q.zone) { run.echo.x = nx; run.echo.y = ny; }
    else { run.echoDir *= -1; run.echoT += dt * 2.3 * run.echoDir; }
  }
  if (now >= (run.echoGraceUntil || 0) && Math.hypot(run.echo.x - p.x, run.echo.y - p.y) <= 1.8) catchEcho(p, q, run, step, now);
}

function tickQuests(now, dt) {
  for (const p of players.values()) {
    if (p.dead || !p.ws) continue;
    for (const [qid, run] of Object.entries(p.quests.active)) {
      const q = QUEST_BY_ID[qid]; if (!q) { delete p.quests.active[qid]; continue; }
      if (run.needsResume) resumeStep(p, q, run, now);
      const step = q.steps[run.step]; if (!step) continue;
      if (step.type === 'escort') tickEscort(p, q, run, step, now, dt);
      else if (step.type === 'defend') tickDefend(p, q, run, step, now, dt);
      else if (step.type === 'chase') tickChase(p, q, run, step, now, dt);
    }
  }
}

function questEvents() {
  const ev = [];
  for (const p of players.values()) {
    if (!p.ws || p.ws.readyState !== 1) continue;
    for (const [qid, run] of Object.entries(p.quests.active)) {
      const q = QUEST_BY_ID[qid]; const step = q && q.steps[run.step]; if (!step) continue;
      const push = (o) => { if (ev.length < 90) ev.push({ o: p.id, q: qid, ...o }); };
      if (step.type === 'sequence' || step.type === 'gather') {
        for (const ob of step.objects) push({ t: 'prop', r: ob.role, k: ob.prop, x: ob.x, y: ob.y, n: ob.label, c: ob.color, s: ob.scale || 1, lit: run.lit.includes(ob.role) ? 1 : 0, i: 1, q: qid, act: 'interact' });
      } else if (step.type === 'interact') {
        const o = step.object;
        if (o.existing) push({ t: 'mark', r: o.role, x: o.x, y: o.y, n: o.label, c: o.color, i: 1, q: qid, act: 'interact' });
        else push({ t: 'prop', r: o.role, k: o.prop, x: o.x, y: o.y, n: o.label, c: o.color, s: o.scale || 1, i: 1, q: qid, act: 'interact' });
      } else if (step.type === 'escort') {
        push({ t: 'spirit', k: step.sprite.mon, x: +run.sx.toFixed(2), y: +run.sy.toFixed(2), n: step.sprite.name, c: step.sprite.color, s: step.sprite.scale });
        push({ t: 'ring', x: step.dest.x, y: step.dest.y, rad: step.dest.r, c: step.sprite.color || '#8fe6ff', n: step.dest.label, kind: 'goal' });
      } else if (step.type === 'defend') {
        const a = step.anchor;
        if (a.prop) push({ t: 'prop', k: a.prop, x: a.x, y: a.y, n: a.label, c: a.color, s: a.scale || 1, lit: run.active ? 1 : 0 });
        push({ t: 'ring', x: a.x, y: a.y, rad: a.r, c: '#ffd36e', n: a.label, kind: 'hold', on: run.active ? 1 : 0, tmr: Math.max(0, Math.min(1, run.timer / ((step.duration || 1) * 1000))) });
      } else if (step.type === 'boss') {
        push({ t: 'ring', x: step.anchor.x, y: step.anchor.y, rad: step.anchor.r, c: run.wards > 0 ? '#ff9a66' : '#ff6b78', n: run.wards > 0 ? `Wards: ${run.wards}` : '', kind: 'boss', on: 1 });
      } else if (step.type === 'chase' && run.echo) {
        push({ t: 'ring', x: step.anchor.x, y: step.anchor.y, rad: step.arena, c: '#c49bff', n: '', kind: 'chase', on: 0 });
        push({ t: 'spirit', k: step.mon, x: +run.echo.x.toFixed(2), y: +run.echo.y.toFixed(2), n: step.name, c: step.color, s: step.scale, i: 1, q: qid, act: 'interact', r: 'echo' });
      } else if (step.type === 'fish' && step.anchor) {
        push({ t: 'ring', x: step.anchor.x, y: step.anchor.y, rad: step.anchor.r || 8, c: '#bfe6ff', n: 'Moonfin waters', kind: 'goal', on: 1 });
      }
    }
  }
  // side activity spots: the same spots for every player; forage and chests hide while they restock
  const spotNow = Date.now();
  for (const s of SPOTS) {
    if (s.kind !== 'fish') {
      const st = spotState.get(s.id);
      if (st && spotNow < st.nextAt) continue;
    }
    ev.push({
      t: 'spot', k: s.kind, r: s.id, x: s.x, y: s.y, zone: s.zone,
      n: s.kind === 'fish' ? 'Fishing spot' : s.label, c: s.color, i: 1, act: 'collect', q: 'spot',
    });
  }
  return ev;
}

// ------------------------------------------------------------------ actions
function tryEvolve(p) {
  const now = Date.now();
  if (p.dead) return;
  const cls = classOf(p);
  if (p.tier >= cls.tiers.length) { sendToast(p, 'You have already reached your final evolution.', 'info'); return; }
  if (Math.hypot(p.x - EVOLVE_NPC.x, p.y - EVOLVE_NPC.y) > 5.2) {
    sendToast(p, 'Find Fate Weaver Lyra in Nexus Haven to evolve.', 'warn'); return;
  }
  const req = PROGRESSION.evolveReqs[p.tier];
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
  for (const s of p.summons || []) s.until = now + SUMMON.lifeMs;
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
  const fboost = 1 + ((p.mods && p.mods.flaskPct) || 0) / 100;
  const heal = Math.round(p.maxHp * PROGRESSION.flaskHeal * fboost);
  const sp = Math.round(p.maxSp * PROGRESSION.flaskRestore * fboost);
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

// ------------------------------------------------------------------ side activities: fishing, foraging, tide chests
function cancelFishing(p, quiet = true) {
  if (!p.fish) return;
  p.fish = null;
  if (!quiet) sendToast(p, 'Your line goes slack.', 'info');
  sendSelf(p);
}

function startFishing(p, spot, now) {
  if (p.dead || !spot || spot.kind !== 'fish') return;
  if (p.fish) return;
  if (Math.hypot(p.x - spot.x, p.y - spot.y) > 3.4) { sendToast(p, 'Move closer to the water.', 'warn'); return; }
  if (now < (p.collectReadyAt || 0)) return;
  p.path = []; p.pathGoal = null; p.followId = null; p.followAttack = false; p.input = { x: 0, y: 0 };
  const wait = 2200 + Math.random() * 3200;
  p.fish = { spotId: spot.id, x: spot.x, y: spot.y, zone: spot.zone, state: 'cast', biteAt: now + wait, until: 0, startedAt: now };
  broadcast({ t: 'fx', e: { type: 'splash', x: +spot.x.toFixed(2), y: +spot.y.toFixed(2), phase: 'cast', color: '#8fe6ff' } });
  sendToast(p, 'You cast your line into the glowing water…', 'info');
  sendSelf(p);
}

function tickFishing(p, now) {
  const f = p.fish;
  if (!f) return;
  if (p.dead || Math.hypot(p.x - f.x, p.y - f.y) > 4.2) { cancelFishing(p); return; }
  if (f.state === 'cast' && now >= f.biteAt) {
    f.state = 'bite'; f.until = now + 2400;
    sendToast(p, 'A bite! Press F or Space now!', 'quest');
    broadcast({ t: 'fx', e: { type: 'splash', x: +f.x.toFixed(2), y: +f.y.toFixed(2), phase: 'bite', color: '#ffd36e' } });
    sendSelf(p);
  } else if (f.state === 'bite' && now > f.until + 400) {
    p.fish = null; p.collectReadyAt = now + 900;
    sendToast(p, 'The fish slipped away. Cast again.', 'info');
    sendSelf(p);
  }
}

function grantGather(p, xpGain, jobGain, credits, x, y, text, color) {
  award(p, xpGain, jobGain, credits, { kill: false });
  qFloat(x, y, text, color || '#ffe08a', 0);
}

function reelFishing(p, now) {
  if (!p.fish) return;
  const f = p.fish;
  if (f.state === 'cast') {
    p.fish = null; p.collectReadyAt = now + 1000;
    broadcast({ t: 'fx', e: { type: 'splash', x: +f.x.toFixed(2), y: +f.y.toFixed(2), phase: 'miss', color: '#9fb8ff' } });
    sendToast(p, 'Too early! The fish was only nibbling.', 'warn');
    sendSelf(p); return;
  }
  if (f.state !== 'bite' || now > f.until + 400) {
    p.fish = null; p.collectReadyAt = now + 900;
    sendToast(p, 'The fish slipped away. Cast again.', 'info');
    sendSelf(p); return;
  }
  // An active fish quest raises the chance for its target species.
  let questFish = null;
  for (const [qid, run] of Object.entries(p.quests.active)) {
    const q = QUEST_BY_ID[qid]; const step = q && q.steps[run.step];
    if (step && step.type === 'fish' && step.zone === f.zone) { questFish = { q, run, step }; break; }
  }
  const boosted = !!(questFish && questFish.step.fish && !(questFish.run.lit || []).includes(questFish.step.fish));
  const luck = (p.mods && p.mods.fishLuckPct) || 0;
  const id = rollFish(f.zone, boosted ? questFish.step.fish : null, boosted ? 60 : 0, Math.random, luck);
  p.fish = null; p.collectReadyAt = now + 800;
  if (!id) { sendSelf(p); return; }
  const def = FISH[id];
  const size = +(def.minSize + Math.random() * (def.maxSize - def.minSize)).toFixed(1);
  const first = !p.field.fish[id];
  p.field.fish[id] = (p.field.fish[id] || 0) + 1;
  if (!p.field.records) p.field.records = {};
  const isRecord = size > (p.field.records[id] || 0);
  if (isRecord) p.field.records[id] = size;
  const credits = def.credits + (first ? def.credits * 4 : 0) + (isRecord ? Math.round(def.credits * 0.25) : 0);
  const xp = def.xp + (first ? def.xp * 3 : 0);
  const jobXp = Math.round(def.xp / 2) + (first ? def.xp : 0);
  grantGather(p, xp, jobXp, credits, p.x, p.y, 'Caught ' + def.name, def.color);
  broadcast({ t: 'fx', e: { type: 'splash', x: +f.x.toFixed(2), y: +f.y.toFixed(2), phase: 'catch', color: def.color } });
  sendToast(p, `Caught ${def.name} (${size} kg)!  +${xp} XP · +${jobXp} JP · +${credits} credits${isRecord ? ' · New record!' : ''}${first ? ' · New species!' : ''}`, 'reward');
  if (questFish && boosted) {
    if (!questFish.run.lit) questFish.run.lit = [];
    questFish.run.lit.push(questFish.step.fish);
    if (questFish.step.catchMsg) sendToast(p, questFish.step.catchMsg, 'quest');
    broadcast({ t: 'fx', e: { type: 'ping', x: +f.x.toFixed(2), y: +f.y.toFixed(2), color: def.color } });
    advanceStep(p, questFish.q, questFish.run, now);
  }
  sendSelf(p); saveSoon();
}

function gatherForage(p, spot, now) {
  const def = spot.def || FORAGE[spot.zone];
  if (!def) return;
  const st = spotState.get(spot.id);
  if (st && now < st.nextAt) { sendToast(p, 'This patch is picked clean. Come back in a little while.', 'info'); return; }
  spotState.set(spot.id, { nextAt: now + (def.respawnMs || 45000) });
  p.field.forage = (p.field.forage || 0) + 1;
  p.field.herbs[def.id] = (p.field.herbs[def.id] || 0) + 1;
  p.collectReadyAt = now + 700;
  grantGather(p, def.xp, Math.round(def.xp / 2), def.credits, p.x, p.y, '+' + def.name, def.color);
  broadcast({ t: 'fx', e: { type: 'ping', x: +spot.x.toFixed(2), y: +spot.y.toFixed(2), color: def.color } });
  sendToast(p, `Gathered ${def.name}: +${def.xp} XP · +${Math.round(def.xp / 2)} JP · +${def.credits} credits`, 'reward');
  sendSelf(p); saveSoon();
}

function openChest(p, spot, now) {
  const st = spotState.get(spot.id);
  if (st && now < st.nextAt) { sendToast(p, 'This chest is already looted. Another will wash ashore later.', 'info'); return; }
  const def = spot.def || { respawnMs: 240000 };
  spotState.set(spot.id, { nextAt: now + def.respawnMs });
  const credits = (def.credits || 34) + Math.round(Math.random() * 30) + p.level * 2;
  const xp = (def.xp || 48) + p.level * 4;
  const jobXp = 14 + p.level * 2;
  p.field.chests = (p.field.chests || 0) + 1;
  p.collectReadyAt = now + 700;
  let flask = false;
  if (p.flasks < PROGRESSION.flaskMax && Math.random() < 0.5) { p.flasks += 1; flask = true; }
  const shards = 1 + (Math.random() < 0.35 ? 1 : 0);
  p.shards = (p.shards || 0) + shards;
  grantGather(p, xp, jobXp, credits, p.x, p.y, 'Tide Chest!', '#ffd36e');
  broadcast({ t: 'fx', e: { type: 'ping', x: +spot.x.toFixed(2), y: +spot.y.toFixed(2), color: '#ffd36e' } });
  sendToast(p, `You open the Tide Chest: +${credits} credits · +${xp} XP · +${jobXp} JP${flask ? ' · +1 Aether Flask' : ''} · +${shards} shard${shards > 1 ? 's' : ''}`, 'reward');
  sendSelf(p); saveSoon();
}

function digRelic(p, spot, now) {
  const st = spotState.get(spot.id);
  if (st && now < st.nextAt) { sendToast(p, 'This mound is already dug out. The earth will turn up another one later.', 'info'); return; }
  const def = spot.def || DIG;
  spotState.set(spot.id, { nextAt: now + (def.respawnMs || DIG.respawnMs) });
  p.field.digs = (p.field.digs || 0) + 1;
  p.collectReadyAt = now + 900;
  const credits = (def.credits || DIG.credits) + Math.round(Math.random() * 16) + p.level * 2;
  const xp = (def.xp || DIG.xp) + p.level * 3;
  const jobXp = 10 + p.level;
  const shards = 1 + (Math.random() < 0.4 ? 1 : 0);
  p.shards = (p.shards || 0) + shards;
  grantGather(p, xp, jobXp, credits, p.x, p.y, 'Relic dig!', '#ffd38a');
  broadcast({ t: 'fx', e: { type: 'ping', x: +spot.x.toFixed(2), y: +spot.y.toFixed(2), color: '#ffd38a' } });
  const owned = [...(p.gear.equipped.trinket ? [p.gear.equipped.trinket] : []), ...p.gear.inventory];
  const trinketId = rollTrinket(owned);
  let extra = '';
  if (trinketId) {
    const it = ITEM_BY_ID[trinketId];
    let where;
    if (!p.gear.equipped.trinket) {
      p.gear.equipped.trinket = trinketId; refresh(p); p.hp = Math.min(p.hp, p.maxHp); where = 'It is now equipped.';
    } else if (p.gear.inventory.length < INV_MAX) {
      p.gear.inventory.push(trinketId); where = 'Press G to open your pack.';
    } else {
      const cr = sellValue(it); p.credits += cr; where = `Your pack is full, so you got ${cr} credits for it.`;
    }
    extra = ` You dig up ${it.name}! ${it.passive.brief}. ${where}`;
  } else {
    const bonus = 30 + p.level * 3; p.credits += bonus;
    extra = ` You already own every trinket, so the mound holds ${bonus} bonus credits.`;
  }
  sendToast(p, `You dig out the Relic Mound: +${credits} credits · +${xp} XP · +${jobXp} JP · +${shards} shard${shards > 1 ? 's' : ''}.${extra}`, 'reward');
  sendSelf(p); saveSoon();
}

function offerShrine(p, spot, now) {
  const def = (spot && spot.def) || (spot && SHRINES[spot.zone]);
  if (!def) return;
  const cost = shrineCost(p.level);
  if (p.credits < cost) { sendToast(p, `The ${def.name} asks for ${cost} credits as an offering. You do not have enough.`, 'warn'); return; }
  p.credits -= cost;
  p.blessing = { zone: spot.zone, name: def.name, desc: def.desc, mods: def.mods, until: now + SHRINE_MS };
  p.field.shrines = (p.field.shrines || 0) + 1;
  p.collectReadyAt = now + 900;
  refresh(p);
  p.hp = Math.min(p.maxHp, p.hp); p.sp = Math.min(p.maxSp, p.sp);
  qFloat(spot.x, spot.y - 0.8, def.name, def.color, 1);
  broadcast({ t: 'fx', e: { type: 'ping', x: +spot.x.toFixed(2), y: +spot.y.toFixed(2), color: def.color } });
  sendToast(p, `You leave ${cost} credits at the ${def.name}. Blessing for 5 minutes: ${def.desc}.`, 'reward');
  sendSelf(p); saveSoon();
}

function handleCollect(p, msg, now) {
  if (p.dead) return;
  const spot = SPOT_BY_ID[String(msg.id || '')];
  if (!spot) return;
  if (Math.hypot(p.x - spot.x, p.y - spot.y) > 3.4) { sendToast(p, 'Move closer.', 'warn'); return; }
  if (spot.kind === 'fish') { startFishing(p, spot, now); return; }
  if (p.fish || now < (p.collectReadyAt || 0)) return;
  if (spot.kind === 'forage') gatherForage(p, spot, now);
  else if (spot.kind === 'chest') openChest(p, spot, now);
  else if (spot.kind === 'dig') digRelic(p, spot, now);
  else if (spot.kind === 'shrine') offerShrine(p, spot, now);
}

// ------------------------------------------------------------------ parties
function partyOf(p) { return p && p.partyId ? parties.get(p.partyId) || null : null; }
function partyView(p) {
  const party = partyOf(p);
  if (!party) return null;
  return {
    id: party.id, leader: party.leader, max: PARTY.max,
    members: party.members.map((id) => {
      const m = players.get(id), c = chars[id];
      return {
        id, name: m ? m.name : (c && c.name) || '???', cls: m ? m.cls : (c && c.cls) || 'vanguard',
        tier: m ? m.tier : (c && c.tier) || 1, level: m ? m.level : (c && c.level) || 1,
        leader: id === party.leader, online: !!m, dead: m ? !!m.dead : false,
      };
    }),
  };
}
function sendSelfParty(party) {
  for (const id of party.members) { const m = players.get(id); if (m) sendSelf(m); }
}
function leaveParty(p, quiet = false) {
  const party = partyOf(p);
  if (!party) { p.partyId = null; return; }
  party.members = party.members.filter((id) => id !== p.id);
  p.partyId = null;
  if (!party.members.length) parties.delete(party.id);
  else {
    if (party.leader === p.id) party.leader = party.members[0];
    sendSelfParty(party);
  }
  if (!quiet) { sendToast(p, 'You left the party.', 'info'); sendSelf(p); }
}
function handleParty(p, msg) {
  const act = String(msg.action || '');
  if (act === 'invite') {
    const raw = String(msg.name || '').trim();
    const name = raw.toLowerCase();
    if (!name) return;
    if (name === p.name.toLowerCase()) { sendToast(p, 'You cannot invite yourself.', 'warn'); return; }
    const target = [...players.values()].find((o) => o.name.toLowerCase() === name);
    if (!target) { sendToast(p, `No hero named ${raw} is online.`, 'warn'); return; }
    if (target.id === p.id) return;
    let party = partyOf(p);
    if (party && target.partyId === party.id) { sendToast(p, `${target.name} is already in your party.`, 'info'); return; }
    if (target.partyId) { sendToast(p, `${target.name} is already in another party.`, 'warn'); return; }
    if (!party) {
      const id = 'pt' + (nextPartyId++);
      party = { id, leader: p.id, members: [p.id] };
      parties.set(id, party); p.partyId = id;
      sendSelf(p);
    }
    if (party.members.length >= PARTY.max) { sendToast(p, `Your party is full (${PARTY.max} heroes).`, 'warn'); return; }
    target.invite = { partyId: party.id, fromId: p.id, fromName: p.name, at: Date.now() };
    sendToast(p, `Invited ${target.name} to your party.`, 'info');
    sendToast(target, `${p.name} invites you to a party. Accept it in the party window (P).`, 'quest');
    sendSelf(target);
    return;
  }
  if (act === 'accept') {
    const inv = p.invite;
    if (!inv) return;
    p.invite = null;
    if (Date.now() - inv.at > PARTY.inviteMs) { sendToast(p, 'That party invite expired.', 'info'); sendSelf(p); return; }
    const party = parties.get(inv.partyId);
    if (!party || !party.members.includes(inv.fromId)) { sendToast(p, 'That party is no longer together.', 'warn'); sendSelf(p); return; }
    if (party.members.length >= PARTY.max) { sendToast(p, 'That party is full.', 'warn'); sendSelf(p); return; }
    if (p.partyId) leaveParty(p, true);
    party.members.push(p.id); p.partyId = party.id;
    sendToast(p, 'You joined the party.', 'quest');
    for (const id of party.members) {
      const m = players.get(id);
      if (m && m.id !== p.id) sendToast(m, `${p.name} joined the party.`, 'info');
    }
    sendSelfParty(party);
    return;
  }
  if (act === 'decline') {
    if (!p.invite) return;
    p.invite = null;
    sendToast(p, 'Invite declined.', 'info');
    sendSelf(p);
    return;
  }
  if (act === 'leave') { leaveParty(p); return; }
  if (act === 'kick') {
    const party = partyOf(p);
    if (!party || party.leader !== p.id) return;
    const id = String(msg.id || '');
    if (id === p.id || !party.members.includes(id)) return;
    const t = players.get(id);
    if (t) { t.partyId = null; sendToast(t, `You were removed from the party by ${p.name}.`, 'warn'); sendSelf(t); }
    party.members = party.members.filter((x) => x !== id);
    sendToast(p, 'Member removed from the party.', 'info');
    sendSelfParty(party);
  }
}

// ------------------------------------------------------------------ the Endless Rift
function hubSpotNear(npc) {
  for (let r = 1.4; r <= 4.5; r += 0.4) {
    for (let a = 0; a < 16; a++) {
      const ang = a * Math.PI / 8;
      const x = npc.x + Math.cos(ang) * r, y = npc.y + Math.sin(ang) * r;
      if (isWalkable(x, y, 0.3) && zoneAt(x, y) === 'hub') return { x, y };
    }
  }
  return nearestFreeSpot(WORLD.spawn.x, WORLD.spawn.y);
}
function riftMonsterSpot(i, count) {
  const a = RIFT.arena;
  const ang = (i / Math.max(1, count)) * Math.PI * 2 + 0.35;
  for (let k = 0; k < 12; k++) {
    const r = RIFT.spawnRadius - (k % 3) * 0.35;
    const aa = ang + k * 0.5;
    const x = a.x + Math.cos(aa) * r, y = a.y + Math.sin(aa) * r;
    if (isWalkable(x, y, 0.4) && Math.hypot(x - a.x, y - a.y) <= a.r - 0.4) return { x, y };
  }
  return { x: a.x, y: a.y - 2 };
}
function addRiftMonster(p, type, wave, spec, idx, total, opts = {}) {
  const s = riftMonsterSpot(idx, total);
  const def = MONSTERS[type];
  const m = createMonster(type, s.x, s.y, {
    elite: !!opts.elite,
    hpMult: opts.hpMult ?? spec.hpMult,
    atkMult: opts.atkMult ?? spec.atkMult,
    defMult: opts.defMult ?? spec.defMult,
    scaleMult: opts.scaleMult ?? (1.04 + Math.min(0.22, wave * 0.01)),
    speedMult: 1.04,
    name: opts.name || `Rift ${def.name}`,
  });
  m.rift = { owner: p.id, wave, level: spec.level };
  m.rewardMult = opts.rewardMult ?? spec.rewardMult;
  m.aggro = 40;
  m.nextAttackAt = Date.now() + 700;
  return m;
}
function spawnRiftWave(p, wave) {
  const r = p.rift;
  if (!r) return;
  const spec = riftWaveSpec(wave);
  const ids = [];
  const total = spec.types.length + (spec.echo ? 1 : 0) + (spec.devourer ? 1 : 0);
  let idx = 0;
  for (const type of spec.types) {
    const m = addRiftMonster(p, type, wave, spec, idx++, total);
    ids.push(m.id);
  }
  if (spec.echo) {
    const def = MONSTERS[spec.echoType];
    const m = addRiftMonster(p, spec.echoType, wave, spec, idx++, total, {
      elite: true, name: `Hardened ${def.name}`,
      hpMult: spec.hpMult * 1.15, atkMult: spec.atkMult * 1.1, defMult: spec.defMult * 1.1,
      scaleMult: 1.24, rewardMult: spec.rewardMult * 1.2,
    });
    ids.push(m.id);
  }
  if (spec.devourer) {
    const m = addRiftMonster(p, 'aether_wyrm', wave, spec, idx++, total, {
      elite: true, name: 'Rift Devourer',
      hpMult: spec.hpMult * 2.1, atkMult: spec.atkMult * 1.2, defMult: spec.defMult * 1.2,
      scaleMult: 1.55, rewardMult: spec.rewardMult * 1.6,
    });
    ids.push(m.id);
  }
  p.rift = { owner: p.id, active: true, wave, nextAt: 0, monsters: ids, startedAt: r.startedAt || Date.now() };
  sendToast(p, `Rift wave ${wave} begins! ${total} creature${total > 1 ? 's' : ''} step out of the rift.`, 'quest');
  sendSelf(p);
}
function riftWaveCleared(p) {
  const r = p.rift;
  if (!r || !r.active) return;
  const wave = r.wave;
  if (wave > (p.riftBest || 0)) p.riftBest = wave;
  const rw = riftWaveReward(wave);
  award(p, rw.xp, rw.jobXp, rw.credits, { kill: false });
  p.shards = (p.shards || 0) + (rw.shards || 0);
  p.riftEssence = (p.riftEssence || 0) + rw.essence;
  const parts = [`+${rw.xp} XP`, `+${rw.jobXp} JP`, `+${rw.credits} credits`, `+${rw.essence} Rift Essence`];
  if (rw.shards) parts.push(`+${rw.shards} shards`);
  sendToast(p, `Rift wave ${wave} cleared! ${parts.join('  ·  ')}`, 'levelup');
  broadcast({ t: 'fx', e: { type: 'questdone', pid: p.id, x: +p.x.toFixed(2), y: +p.y.toFixed(2) } });
  r.active = false; r.nextAt = Date.now() + RIFT.waveDelayMs; r.monsters = [];
  sendSelf(p); saveSoon();
}
function endRift(p, reason, quiet = false) {
  if (!p.rift) return;
  const wave = p.rift.wave || 0;
  const wasActive = p.rift.active;
  for (const id of p.rift.monsters || []) monsters.delete(id);
  p.rift = null;
  if (quiet) return;
  if (reason === 'leave') sendToast(p, `You step out of the Rift${wasActive ? ` at wave ${wave}` : ''}. Best wave: ${p.riftBest || 0}.`, 'info');
  else if (reason === 'die') sendToast(p, `The Rift claims you at wave ${wave}. Best wave: ${p.riftBest || 0}.`, 'warn');
  else if (reason === 'exit') sendToast(p, `You left the Rift arena. Your run ended at wave ${wave}.`, 'info');
  sendSelf(p); saveSoon();
}
function handleRift(p, msg, now) {
  const act = String(msg.action || '');
  const npc = NPCS.find((n) => n.id === RIFT_NPC);
  const nearSera = !!(npc && dist(p, npc) <= 8);
  if (act === 'start') {
    if (p.dead) return;
    if (!nearSera) { sendToast(p, 'Speak to Riftkeeper Sera in Nexus Haven to enter the Endless Rift.', 'warn'); return; }
    if (p.level < RIFT.unlockLevel) { sendToast(p, `The Endless Rift opens at level ${RIFT.unlockLevel}. Return when you are stronger.`, 'warn'); return; }
    if (p.rift && p.rift.active) { sendToast(p, 'You are already in the Endless Rift.', 'info'); return; }
    if (p.rift) endRift(p, 'leave', true);
    cancelFishing(p);
    p.path = []; p.pathGoal = null; p.input = { x: 0, y: 0 }; p.followId = null; p.followAttack = false; p.moving = false;
    p.shield = 0; p.shieldUntil = 0;
    p.x = RIFT.arena.x; p.y = RIFT.arena.y;
    p.rift = { owner: p.id, active: false, wave: 0, nextAt: now + RIFT.firstDelayMs, monsters: [], startedAt: now };
    p.riftRuns = (p.riftRuns || 0) + 1;
    broadcast({ t: 'fx', e: { type: 'ping', x: RIFT.arena.x, y: RIFT.arena.y, color: '#c9a6ff' } });
    sendToast(p, 'You step into the Endless Rift. The first wave gathers…', 'quest');
    sendSelf(p); saveSoon();
  } else if (act === 'leave') {
    if (!p.rift) return;
    endRift(p, 'leave');
    if (zoneAt(p.x, p.y) === 'rift') {
      const spot = npc ? hubSpotNear(npc) : nearestFreeSpot(WORLD.spawn.x, WORLD.spawn.y);
      p.x = spot.x; p.y = spot.y;
      broadcast({ t: 'fx', e: { type: 'ping', x: spot.x, y: spot.y, color: '#c9a6ff' } });
      sendSelf(p); saveSoon();
    }
  } else if (act === 'heroic') {
    if (p.dead) return;
    if (!nearSera) { sendToast(p, 'Speak to Riftkeeper Sera in Nexus Haven to change Heroic Mode.', 'warn'); return; }
    if (p.level < HEROIC.unlockLevel) { sendToast(p, `Heroic Mode opens at level ${HEROIC.unlockLevel}.`, 'warn'); return; }
    p.heroic = !p.heroic;
    sendToast(p, p.heroic
      ? 'Heroic Mode is ON. Alphas and the Aether Leviathan are much stronger and take longer to fell, but they pay Rift Essence and extra rewards.'
      : 'Heroic Mode is OFF. Alphas and the Aether Leviathan return to normal.', p.heroic ? 'quest' : 'info');
    sendSelf(p); saveSoon();
  } else if (act === 'cache') {
    if (p.dead) return;
    if (!nearSera) { sendToast(p, 'Speak to Riftkeeper Sera in Nexus Haven to open a Rift Cache.', 'warn'); return; }
    if ((p.riftEssence || 0) < RIFT.cacheCost) { sendToast(p, `A Rift Cache costs ${RIFT.cacheCost} Rift Essence. Clear Rift waves to earn more.`, 'warn'); return; }
    p.riftEssence -= RIFT.cacheCost;
    p.shards = (p.shards || 0) + RIFT_CACHE.shards;
    p.credits += RIFT_CACHE.credits;
    broadcast({ t: 'fx', e: { type: 'ping', x: +p.x.toFixed(2), y: +p.y.toFixed(2), color: '#c9a6ff' } });
    sendToast(p, `Rift Cache opened: +${RIFT_CACHE.credits} credits  ·  +${RIFT_CACHE.shards} Aether Shards.`, 'reward');
    const slot = Math.random() < 0.5 ? 'weapon' : 'armor';
    const id = forgeRoll(slot, RIFT_CACHE.ilvl);
    if (id) grantItem(p, id, 'Rift Cache:');
    else { sendSelf(p); saveSoon(); }
  }
}
// Rift creatures chase only their owner and stay in the arena.
function riftAI(m, now, dt) {
  const owner = players.get(m.rift.owner);
  const a = RIFT.arena;
  if (!owner || owner.dead || !owner.ws || !owner.rift || !owner.rift.active || zoneAt(owner.x, owner.y) !== 'rift') return;
  if (m.stunUntil && now < m.stunUntil) {
    m.moving = false;
    if (m.ai) m.ai.v.velocity.set(0, 0, 0);
    return;
  }
  const spd = m.def.speed * (m.speedMult || 1);
  const out = Math.hypot(m.x - a.x, m.y - a.y);
  if (out > a.r - 0.25) { moveMonsterToward(m, a.x, a.y, Math.min(spd * dt, out - (a.r - 0.6))); return; }
  m.aggroUntil = now + 9000;
  const d = dist(m, owner);
  if (d > m.def.range * 0.9) {
    const want = d - m.def.range * 0.8 + 0.01;
    const sp = Math.min(spd * dt, want);
    if (d <= 18 && !yukaMove(m, owner.x, owner.y, sp, dt)) {
      const ang = Math.atan2(owner.y - m.y, owner.x - m.x) + (Math.random() < 0.5 ? 1 : -1) * 0.9;
      if (m.ai) m.ai.v.velocity.set(0, 0, 0);
      moveMonsterToward(m, m.x + Math.cos(ang) * 2, m.y + Math.sin(ang) * 2, sp);
    }
  } else if (now >= m.nextAttackAt) {
    m.nextAttackAt = now + Math.round(m.def.cd * 1000);
    faceTarget(m, owner.x, owner.y);
    broadcast({
      t: 'fx', e: {
        type: 'cast', sid: m.id, style: 'mhit', color: m.def.color, cls: 'monster', monster: true, basic: true,
        x: +m.x.toFixed(2), y: +m.y.toFixed(2), tx: +owner.x.toFixed(2), ty: +owner.y.toFixed(2), radius: 0,
      },
    });
    applyMonsterHit(m, owner, m.atk);
  }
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
    if (p.blessing && now >= p.blessing.until) {
      p.blessing = null; refresh(p); p.hp = Math.min(p.hp, p.maxHp); p.sp = Math.min(p.sp, p.maxSp);
      sendToast(p, 'Your shrine blessing fades.', 'info'); sendSelf(p);
    }
    if (p.mods && p.mods.spRegen && p.sp < p.maxSp) {
      p.sp = Math.min(p.maxSp, p.sp + p.mods.spRegen * dt);
      if (now >= (p._spSyncAt || 0)) { p._spSyncAt = now + 1000; sendSelf(p); }
    }
    p.moving = false;
    if (p.invite && now - p.invite.at > PARTY.inviteMs) { p.invite = null; sendSelf(p); }
    if (p.rift) {
      if (!p.rift.active) {
        if (now >= p.rift.nextAt) spawnRiftWave(p, (p.rift.wave || 0) + 1);
      } else if (zoneAt(p.x, p.y) !== 'rift') {
        endRift(p, 'exit');
      }
    }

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

  tickSummons(now, dt);
  tickQuests(now, dt);

  for (const p of players.values()) {
    if (p.dead || !p.ws) continue;
    if (p.fish && (p.moving || p.path.length || p.followId || p.input.x || p.input.y)) { cancelFishing(p); continue; }
    if (p.fish) tickFishing(p, now);
  }

  for (const m of monsters.values()) {
    m.moving = false;
    if (!m.alive) {
      if (m.rift) { monsters.delete(m.id); continue; }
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
          if (m.ai) { m.ai.v.velocity.set(0, 0, 0); m.ai.v.position.set(spot.x, 0, spot.y); }
        }
      }
      continue;
    }
    if (m.rift) riftAI(m, now, dt); else if (m.def.boss) bossAI(m, now, dt); else monsterAI(m, now, dt);
  }

  if (tickCount % 3 === 0) broadcastSnap(now);
}

function broadcastSnap(now) {
  const ps = [], ms = [], ss = []; const ev = questEvents();
  for (const p of players.values()) {
    if (p.dead || !p.ws || p.ws.readyState !== 1) continue;
    ps.push({
      i: p.id, n: p.name, c: p.cls, t: p.tier, l: p.level, x: +p.x.toFixed(2), y: +p.y.toFixed(2),
      h: Math.round(p.hp), m: p.maxHp, v: p.moving ? 1 : 0, f: p.facing,
    });
    for (const s of p.summons || []) {
      if (s.until <= now) continue;
      ss.push({ i: s.id, o: p.id, x: +s.x.toFixed(2), y: +s.y.toFixed(2), v: s.moving ? 1 : 0, f: s.facing });
    }
  }
  for (const m of monsters.values()) {
    if (!m.alive) continue;
    ms.push({
      i: m.id, k: m.type, x: +m.x.toFixed(2), y: +m.y.toFixed(2), h: Math.max(0, Math.round(m.hp)), m: m.maxHp,
      v: m.moving ? 1 : 0, f: m.facing, t: m.targetId || 0, e: m.elite ? 1 : 0,
      q: m.quest ? 1 : 0, ...(m.customName ? { n: m.customName, sm: m.scaleMult || 1 } : {}), ...(m.warded ? { w: 1 } : {}),
      ...(m.rift ? { rf: 1, rw: m.rift.wave, rl: m.rift.level || 0 } : {}),
    });
  }
  broadcast({ t: 'snap', ts: now, p: ps, m: ms, s: ss, ev, boss: bossView() });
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
    if (!CLASS_BY_ID[cls]) { send(ws, { t: 'createError', error: 'Pick one of the eleven classes.' }); return; }
    if (Object.values(chars).some((c) => String(c.name).toLowerCase() === name.toLowerCase())) {
      send(ws, { t: 'createError', error: 'That hero name is already taken. Try another.' }); return;
    }
    const id = crypto.randomBytes(9).toString('hex');
    const st = deriveStats(cls, 1, 1);
    char = {
      id, name, cls, tier: 1, level: 1, jobLevel: 1, xp: 0, jobXp: 0, hp: st.maxHp, sp: st.maxSp,
      credits: PROGRESSION.startCredits, flasks: PROGRESSION.flaskStart, kills: 0,
      x: WORLD.spawn.x, y: WORLD.spawn.y, createdAt: Date.now(), quests: { active: {}, done: [] },
      gear: { equipped: { weapon: null, armor: null, trinket: null }, inventory: [] },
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
  p.fish = null;
  if (p.dead || p.hp <= 0) {
    p.dead = false; refresh(p); p.hp = p.maxHp; p.sp = p.maxSp; p.summons = [];
    const s = nearestFreeSpot(WORLD.spawn.x, WORLD.spawn.y); p.x = s.x; p.y = s.y;
  }
  if (!isWalkable(p.x, p.y, 0.27)) { const s = nearestFreeSpot(p.x, p.y); p.x = s.x; p.y = s.y; }
  // A hero who logs in inside the Rift arena without a run goes back to Nexus Haven.
  if (!p.rift && zoneAt(p.x, p.y) === 'rift') { const s = nearestFreeSpot(WORLD.spawn.x, WORLD.spawn.y); p.x = s.x; p.y = s.y; }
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
      useSkill(p, clamp(Number(msg.slot) | 0, 0, 5), msg.target);
      break;
    }
    case 'evolve': tryEvolve(p); break;
    case 'q': handleQuest(p, msg, now); break;
    case 'collect': handleCollect(p, msg, now); break;
    case 'fish': if (msg.action === 'reel') reelFishing(p, now); else if (msg.action === 'cancel') cancelFishing(p); break;
    case 'flask': useFlask(p); break;
    case 'gear': handleGear(p, msg, now); break;
    case 'forge': handleForge(p, msg); break;
    case 'bounty': handleBounty(p, msg); break;
    case 'rift': handleRift(p, msg, now); break;
    case 'party': handleParty(p, msg); break;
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
    if (p.rift) endRift(p, 'disconnect', true);
    p.invite = null;
    if (p.partyId) leaveParty(p, true);
    players.delete(p.id);
    suspendQuests(p);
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
