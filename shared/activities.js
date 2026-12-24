// AETHERFALL Online - side activities: fishing, foraging and tide chests.
// Shared by the authoritative server (rules and rewards) and the browser client (labels and log).
// Spot positions are computed once from the world map, so every client sees the same spots.
import { MAP, WORLD, NPCS, zoneAt, isWalkable, tileAt, hash2 } from './game-data.js';

// ------------------------------------------------------------------ fish
// Each fish lives in one or more zones and has a weight inside its zone pool.
export const FISH = {
  pond_minnow: {
    name: 'Pond Minnow', zones: ['forest', 'gloam'], rarity: 'common', weight: 42, credits: 4, xp: 9,
    color: '#9fd8ff', minSize: 0.2, maxSize: 0.8,
    desc: 'A quick silver minnow that flashes in every forest pool.',
  },
  glass_perch: {
    name: 'Glass Perch', zones: ['marsh', 'gloam'], rarity: 'common', weight: 36, credits: 6, xp: 11,
    color: '#7fe6c8', minSize: 0.4, maxSize: 1.4,
    desc: 'A clear-finned perch from the still waters of Glasswater Marsh.',
  },
  marsh_pike: {
    name: 'Marsh Pike', zones: ['marsh'], rarity: 'uncommon', weight: 20, credits: 14, xp: 24,
    color: '#8ef0a0', minSize: 1.2, maxSize: 3.4,
    desc: 'A long green hunter with a mouth full of needle teeth.',
  },
  lantern_eel: {
    name: 'Lantern Eel', zones: ['gloam'], rarity: 'uncommon', weight: 22, credits: 16, xp: 26,
    color: '#d29bff', minSize: 1.0, maxSize: 2.8,
    desc: 'An eel with a glowing brow that lights the Gloamcap ponds.',
  },
  tide_sardine: {
    name: 'Tide Sardine', zones: ['shore'], rarity: 'common', weight: 40, credits: 7, xp: 12,
    color: '#a9e4ff', minSize: 0.2, maxSize: 0.9,
    desc: 'A tiny bright fish that swims in big sparkling schools.',
  },
  pearl_bream: {
    name: 'Pearl Bream', zones: ['shore'], rarity: 'uncommon', weight: 24, credits: 18, xp: 30,
    color: '#ffe6f2', minSize: 0.8, maxSize: 2.2,
    desc: 'A round pale bream with scales like pearl buttons.',
  },
  moonfin: {
    name: 'Silver Moonfin', zones: ['shore'], rarity: 'rare', weight: 9, credits: 34, xp: 58,
    color: '#dfe9ff', minSize: 1.4, maxSize: 2.6,
    desc: 'A moon-bright fish that sings through the tide pools at dusk.',
  },
  storm_marlin: {
    name: 'Storm Marlin', zones: ['shore'], rarity: 'epic', weight: 3, credits: 70, xp: 120,
    color: '#8fb4ff', minSize: 2.6, maxSize: 5.8,
    desc: 'A spear-billed leaping giant. Old fishers speak of it in a whisper.',
  },
  heather_carp: {
    name: 'Heather Carp', zones: ['thornmoor'], rarity: 'common', weight: 34, credits: 15, xp: 26,
    color: '#e79cff', minSize: 0.6, maxSize: 2.4,
    desc: 'A purple-scaled carp that browses the peat pools of Thornmoor.',
  },
  moor_pike: {
    name: 'Moor Pike', zones: ['thornmoor'], rarity: 'uncommon', weight: 18, credits: 24, xp: 42,
    color: '#ff8ad8', minSize: 1.2, maxSize: 3.2,
    desc: 'A lean pink hunter with spines along its back.',
  },
  emberfin: {
    name: 'Emberfin', zones: ['emberleaf'], rarity: 'uncommon', weight: 22, credits: 30, xp: 52,
    color: '#ffb35c', minSize: 0.5, maxSize: 1.8,
    desc: 'A warm-finned fish that drifts through the Emberleaf ponds like a live coal.',
  },
  leaf_goldfish: {
    name: 'Leaf Goldfish', zones: ['emberleaf'], rarity: 'rare', weight: 8, credits: 44, xp: 78,
    color: '#ffe08a', minSize: 0.4, maxSize: 1.2,
    desc: 'A round golden fish with fins like maple leaves.',
  },
};

export const RARITY_COLOR = { common: '#cfe3ff', uncommon: '#8dffd2', rare: '#8fb4ff', epic: '#ffd36e' };

export function fishForZone(zone) {
  return Object.entries(FISH).filter(([, f]) => f.zones.includes(zone));
}

// Weighted pick from the zone pool. boostId (a quest fish) gets boostPct extra weight.
export function rollFish(zone, boostId = null, boostPct = 0, rnd = Math.random) {
  const pool = fishForZone(zone);
  if (!pool.length) return null;
  const items = pool.map(([id, f]) => ({ id, w: f.weight + (id === boostId ? boostPct : 0) }));
  const total = items.reduce((a, i) => a + i.w, 0);
  let r = rnd() * total;
  for (const i of items) { if ((r -= i.w) <= 0) return i.id; }
  return items[items.length - 1].id;
}

// ------------------------------------------------------------------ forage
export const FORAGE = {
  forest: { id: 'dewcap', name: 'Dewcap Herb', patch: 'Dewcap Patch', color: '#8fe07f', credits: 6, xp: 14, respawnMs: 45000 },
  marsh: { id: 'glowreed', name: 'Glowreed Stalk', patch: 'Glowreed Stand', color: '#7fd8ff', credits: 9, xp: 18, respawnMs: 45000 },
  gloam: { id: 'gloamspore', name: 'Gloamcap Spore', patch: 'Spore Cluster', color: '#c58cff', credits: 13, xp: 24, respawnMs: 50000 },
  shore: { id: 'tidebloom', name: 'Tideglass Bloom', patch: 'Tide Bloom', color: '#6fe0d8', credits: 20, xp: 36, respawnMs: 55000 },
  prism: { id: 'prismbud', name: 'Prism Bud', patch: 'Prism Bud Cluster', color: '#ff9be6', credits: 16, xp: 30, respawnMs: 50000 },
  thornmoor: { id: 'heatherbell', name: 'Heather Bell', patch: 'Heather Bell Patch', color: '#ff8ad8', credits: 14, xp: 26, respawnMs: 48000 },
  bonereach: { id: 'gravebloom', name: 'Gravebloom', patch: 'Gravebloom Patch', color: '#e6dcb8', credits: 22, xp: 40, respawnMs: 55000 },
  emberleaf: { id: 'embercap', name: 'Embercap', patch: 'Embercap Patch', color: '#ffa25c', credits: 24, xp: 44, respawnMs: 55000 },
};

// ------------------------------------------------------------------ spot placement
const ROAD_MARGIN = 2;
function onRoad(x, y) {
  if (Math.abs(x - 45) <= ROAD_MARGIN || Math.abs(y - 45) <= ROAD_MARGIN) return true;
  if (Math.abs(x - 82) <= ROAD_MARGIN) return true;
  if (Math.abs(y - 82) <= ROAD_MARGIN && x <= 46) return true;
  if (Math.abs(x - 8) <= ROAD_MARGIN && y <= 46) return true;
  return false;
}

function pickSpots(cands, count, spacing, avoid = []) {
  cands.sort((a, b) => a.h - b.h);
  const out = [];
  for (const c of cands) {
    if (out.length >= count) break;
    if (out.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < spacing)) continue;
    if (avoid.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 2.4)) continue;
    out.push(c);
  }
  return out;
}

function scanWorldSpots() {
  const N = MAP.N;
  const spots = [];
  const npcAvoid = NPCS.map((n) => ({ x: n.x, y: n.y }));

  // --- fishing: a water tile with a walkable bank next to it, same zone
  const FISH_WANT = { forest: 2, marsh: 4, gloam: 3, shore: 7, thornmoor: 2, emberleaf: 2 };
  const fishTaken = {};
  const fishCands = [];
  for (let y = 3; y < N - 3; y++) {
    for (let x = 3; x < N - 3; x++) {
      if (tileAt(x + 0.5, y + 0.5) !== 'water') continue;
      const z = zoneAt(x + 0.5, y + 0.5);
      if (!FISH_WANT[z]) continue;
      const bank = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
        .some(([dx, dy]) => tileAt(x + dx + 0.5, y + dy + 0.5) !== 'water' && isWalkable(x + dx + 0.5, y + dy + 0.5, 0.3)
          && zoneAt(x + dx + 0.5, y + dy + 0.5) === z);
      if (!bank) continue;
      fishCands.push({ x: x + 0.5, y: y + 0.5, zone: z, h: hash2(x, y, 501) });
    }
  }
  for (const zone of Object.keys(FISH_WANT)) {
    const list = fishCands.filter((c) => c.zone === zone);
    const picked = pickSpots(list, FISH_WANT[zone], zone === 'shore' ? 3.4 : 4.0);
    fishTaken[zone] = picked;
    for (const p of picked) spots.push({ id: 'fish_' + spots.length, kind: 'fish', x: p.x, y: p.y, zone, color: '#8fe6ff' });
  }

  // --- forage: glowing patches on wild land
  const FORAGE_TILES = {
    forest: ['flower', 'grass'], marsh: ['flower', 'moss'], gloam: ['spore', 'mycelium'], shore: ['reef', 'shore'],
    prism: ['quartz'], thornmoor: ['heather'], bonereach: ['bone', 'marrow'], emberleaf: ['emberleaf', 'emberfern'],
  };
  const FORAGE_WANT = { forest: 2, marsh: 2, gloam: 3, shore: 3, prism: 2, thornmoor: 2, bonereach: 2, emberleaf: 2 };
  for (const zone of Object.keys(FORAGE_WANT)) {
    const def = FORAGE[zone];
    const cands = [];
    for (let y = 3; y < N - 3; y++) {
      for (let x = 3; x < N - 3; x++) {
        const wx = x + 0.5, wy = y + 0.5;
        if (zoneAt(wx, wy) !== zone) continue;
        if (Math.hypot(wx - WORLD.hub.x, wy - WORLD.hub.y) < 17) continue;
        if (onRoad(x, y)) continue;
        if (!FORAGE_TILES[zone].includes(tileAt(wx, wy))) continue;
        if (!isWalkable(wx, wy, 0.42)) continue;
        cands.push({ x: wx, y: wy, h: hash2(x, y, 511) });
      }
    }
    const avoid = [...npcAvoid, ...(fishTaken[zone] || []).map((p) => ({ x: p.x, y: p.y }))];
    for (const p of pickSpots(cands, FORAGE_WANT[zone], 4.5, avoid)) {
      spots.push({ id: 'forage_' + spots.length, kind: 'forage', x: p.x, y: p.y, zone, def, color: def.color, label: def.patch });
    }
  }

  // --- tide chests: one hidden chest in every wild zone
  const LAND = ['grass', 'moss', 'flower', 'ash', 'void', 'snow', 'ice', 'sand', 'mycelium', 'spore', 'shore', 'reef',
    'emberleaf', 'emberfern', 'quartz', 'heather', 'peat', 'bone', 'marrow'];
  for (const zone of ['forest', 'marsh', 'foundry', 'chasm', 'frost', 'solstice', 'gloam', 'shore', 'prism', 'thornmoor', 'bonereach', 'emberleaf']) {
    const cands = [];
    for (let y = 3; y < N - 3; y++) {
      for (let x = 3; x < N - 3; x++) {
        const wx = x + 0.5, wy = y + 0.5;
        if (zoneAt(wx, wy) !== zone) continue;
        if (Math.hypot(wx - WORLD.hub.x, wy - WORLD.hub.y) < 19) continue;
        if (onRoad(x, y)) continue;
        if (!LAND.includes(tileAt(wx, wy))) continue;
        if (!isWalkable(wx, wy, 0.46)) continue;
        if (zone === 'chasm' && Math.hypot(wx - (WORLD.bossHome.x + 0.5), wy - (WORLD.bossHome.y + 0.5)) < 6.5) continue;
        cands.push({ x: wx, y: wy, h: hash2(x, y, 521) });
      }
    }
    const avoid = [...npcAvoid, ...spots.filter((s) => s.zone === zone).map((p) => ({ x: p.x, y: p.y }))];
    for (const p of pickSpots(cands, 1, 5, avoid)) {
      spots.push({
        id: 'chest_' + spots.length, kind: 'chest', x: p.x, y: p.y, zone, color: '#ffd36e', label: 'Tide Chest',
        def: { respawnMs: 240000, credits: 34, xp: 48 },
      });
    }
  }
  return spots;
}

export const SPOTS = scanWorldSpots();
export const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

export function spotLabel(spot) {
  if (!spot) return '';
  if (spot.kind === 'fish') return 'Fishing spot';
  return spot.label || (spot.kind === 'chest' ? 'Tide Chest' : 'Gathering spot');
}

export function emptyField() { return { fish: {}, herbs: {}, chests: 0 }; }
