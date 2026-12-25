// AETHERFALL Online - Bounty Board: repeatable hunting contracts from Bounty Master Rook.
// Every hero holds up to three contracts. Kills of the named monster in its own zone count
// toward a contract. Claim a finished contract at Rook in Nexus Haven for XP, job XP,
// credits and Aether Shards; a fresh contract then fills the empty slot.
import { SPAWN_TABLE, MONSTERS, ZONE_BY_ID } from './game-data.js';

export const BOUNTY_MAX = 3;
export const BOUNTY_NPC = 'bounty';
export const BOUNTY_ZONES = [
  'forest', 'marsh', 'gloam', 'prism', 'foundry', 'shore', 'thornmoor',
  'bonereach', 'chasm', 'frost', 'emberleaf', 'solstice', 'galewatch', 'whisperfen',
];

function bandOf(zone) {
  const m = /Lv\s*(\d+)\s*-\s*(\d+)/.exec((ZONE_BY_ID[zone] || {}).level || '');
  return m ? [Number(m[1]), Number(m[2])] : [1, 40];
}
export function bountyBand(zone) { return bandOf(zone); }

// Wild monster types that spawn in a zone (elite variants are excluded; elites count as their base type).
// With a hero level, only monsters within a fair level band for that hero are offered.
export function bountyTypes(zone, level = null) {
  const all = [];
  for (const s of SPAWN_TABLE[zone] || []) {
    if (s.elite || !MONSTERS[s.type] || MONSTERS[s.type].boss) continue;
    if (!all.includes(s.type)) all.push(s.type);
  }
  if (level == null) return all;
  const lv = Math.max(1, Number(level) || 1);
  const fit = all.filter((t) => (MONSTERS[t].level || 1) <= lv + 8 && (MONSTERS[t].level || 1) >= lv - 16);
  return fit.length ? fit : all;
}

// Zones a hero can take contracts for: a little above their level, and near their own level when possible.
export function bountyZones(level) {
  const lv = Math.max(1, Number(level) || 1);
  const open = BOUNTY_ZONES.filter((z) => bandOf(z)[0] <= lv + 6);
  const near = open.filter((z) => bandOf(z)[1] >= lv - 8);
  if (near.length) return near;
  return open.length ? open : ['forest'];
}

function needFor(zone) {
  const [lo, hi] = bandOf(zone);
  return Math.max(5, Math.min(12, 5 + Math.round((lo + hi) / 12)));
}
function rewardFor(zone, type, need) {
  const def = MONSTERS[type] || { xp: 50, jobXp: 25, credits: 12 };
  const [, hi] = bandOf(zone);
  return {
    xp: Math.max(10, Math.round(def.xp * need * 0.45)),
    jobXp: Math.max(5, Math.round(def.jobXp * need * 0.45)),
    credits: Math.max(8, Math.round(def.credits * need * 0.6)),
    shards: 1 + Math.floor(hi / 12),
  };
}

let bountySeq = 0;
function newId(zone, type) {
  bountySeq += 1;
  return `bt_${zone}_${type}_${Date.now().toString(36)}${bountySeq}`;
}

// One fresh contract, avoiding the zone + monster pairs already on the board when possible.
export function makeBounty(level, list = [], rnd = Math.random) {
  const taken = new Set(list.map((b) => b.zone + ':' + b.type));
  let zones = bountyZones(level).filter((z) => bountyTypes(z, level).some((t) => !taken.has(z + ':' + t)));
  if (!zones.length) zones = bountyZones(level);
  const zone = zones[Math.floor(rnd() * zones.length)] || 'forest';
  let types = bountyTypes(zone, level).filter((t) => !taken.has(zone + ':' + t));
  if (!types.length) types = bountyTypes(zone, level);
  const type = types[Math.floor(rnd() * types.length)] || types[0];
  const need = needFor(zone);
  return { id: newId(zone, type), zone, type, need, have: 0, reward: rewardFor(zone, type, need) };
}

function cleanBounty(b) {
  if (!b || typeof b !== 'object') return null;
  if (!BOUNTY_ZONES.includes(b.zone)) return null;
  if (!bountyTypes(b.zone).includes(b.type)) return null;
  const need = Math.max(1, Math.min(20, Math.floor(Number(b.need) || needFor(b.zone))));
  const have = Math.max(0, Math.min(need, Math.floor(Number(b.have) || 0)));
  return {
    id: String(b.id || ('bt_' + b.zone + '_' + b.type)), zone: b.zone, type: b.type,
    need, have, reward: rewardFor(b.zone, b.type, need),
  };
}

// Load saved contracts and fill the board to three. New heroes get three contracts at once.
export function ensureBounties(list, level, rnd = Math.random) {
  const out = [];
  for (const b of Array.isArray(list) ? list : []) {
    const c = cleanBounty(b);
    if (c && !out.some((x) => x.id === c.id || (x.zone === c.zone && x.type === c.type))) out.push(c);
    if (out.length >= BOUNTY_MAX) break;
  }
  while (out.length < BOUNTY_MAX) out.push(makeBounty(level, out, rnd));
  return out;
}

// Count one kill toward every matching contract. Returns the contracts that just finished.
export function creditBounty(list, zone, type) {
  const done = [];
  for (const b of list || []) {
    if (b.zone !== zone || b.type !== type || b.have >= b.need) continue;
    b.have += 1;
    if (b.have >= b.need) done.push(b);
  }
  return done;
}

// Claim a finished contract. Returns { reward, claimed, fresh } or { error } when it cannot be claimed.
export function claimBounty(list, id, level, rnd = Math.random) {
  const idx = (list || []).findIndex((b) => b.id === String(id || ''));
  if (idx < 0) return { error: 'missing' };
  const b = list[idx];
  if (b.have < b.need) return { error: 'incomplete', bounty: b };
  list.splice(idx, 1);
  const reward = { ...b.reward };
  const fresh = makeBounty(level, list, rnd);
  list.push(fresh);
  return { reward, claimed: b, fresh };
}

// Compact view for the browser (HUD, journal and the bounty dialog).
export function bountiesView(list) {
  return (list || []).map((b) => {
    const def = MONSTERS[b.type] || { name: b.type };
    const zone = ZONE_BY_ID[b.zone] || { name: b.zone };
    return {
      id: b.id, zone: b.zone, zoneName: zone.name, type: b.type, name: def.name,
      need: b.need, have: b.have, done: b.have >= b.need, reward: b.reward,
    };
  });
}
