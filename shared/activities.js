// AETHERFALL Online - side activities: fishing, foraging, tide chests, relic mounds and shrines.
// Shared by the authoritative server (rules and rewards) and the browser client (labels and log).
// Spot positions are computed once from the world map, so every client sees the same spots.
import { MAP, WORLD, NPCS, ZONE_BY_ID, zoneAt, isWalkable, tileAt, hash2 } from './game-data.js';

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
  phoenix_koi: {
    name: 'Phoenix Koi', zones: ['emberleaf'], rarity: 'epic', weight: 2.2, credits: 90, xp: 150,
    color: '#ff7a5c', minSize: 1.2, maxSize: 2.8,
    desc: 'A blazing koi that seems to rise out of the pond like embers taking wing.',
  },
  glimmer_koi: {
    name: 'Glimmer Koi', zones: ['forest'], rarity: 'uncommon', weight: 16, credits: 11, xp: 20,
    color: '#ffd0a1', minSize: 0.7, maxSize: 2.1,
    desc: 'A white-and-gold koi that circles the Verdant pond like a slow lantern.',
  },
  emerald_koi: {
    name: 'Emerald Koi', zones: ['forest'], rarity: 'rare', weight: 6, credits: 26, xp: 46,
    color: '#7dffb0', minSize: 0.6, maxSize: 1.9,
    desc: 'A deep green koi with scales that shine like cut leaves in the Verdant pond.',
  },
  bog_sturgeon: {
    name: 'Bog Sturgeon', zones: ['marsh'], rarity: 'rare', weight: 7, credits: 30, xp: 52,
    color: '#9fd0a8', minSize: 1.8, maxSize: 4.4,
    desc: 'An old armored fish from the deep marsh. Its scales shine like wet armor.',
  },
  mire_gar: {
    name: 'Mire Gar', zones: ['marsh'], rarity: 'epic', weight: 3, credits: 64, xp: 112,
    color: '#a8d86b', minSize: 2.2, maxSize: 5.0,
    desc: 'A long green gar with a crown of reeds on its snout. It leaps only at dusk.',
  },
  sporefin: {
    name: 'Sporefin', zones: ['gloam'], rarity: 'rare', weight: 6, credits: 32, xp: 54,
    color: '#e3a8ff', minSize: 0.9, maxSize: 2.4,
    desc: 'A purple fish with a glowing tail that puffs spores when it turns.',
  },
  dreamspore_ray: {
    name: 'Dreamspore Ray', zones: ['gloam'], rarity: 'epic', weight: 2.6, credits: 68, xp: 118,
    color: '#e0b0ff', minSize: 1.8, maxSize: 4.2,
    desc: 'A wide violet ray that glides through the dark pools trailing glowing spores.',
  },
  reef_angel: {
    name: 'Reef Angel', zones: ['shore'], rarity: 'uncommon', weight: 20, credits: 22, xp: 38,
    color: '#ffc2e0', minSize: 0.5, maxSize: 1.6,
    desc: 'A small striped fish that swims in pairs around the pearl reefs.',
  },
  coral_seahorse: {
    name: 'Coral Seahorse', zones: ['shore'], rarity: 'uncommon', weight: 22, credits: 24, xp: 40,
    color: '#ffb08a', minSize: 0.2, maxSize: 0.7,
    desc: 'A tiny orange seahorse that wraps its tail around the coral shallows.',
  },
  cinder_carp: {
    name: 'Cinder Carp', zones: ['emberleaf'], rarity: 'common', weight: 30, credits: 26, xp: 46,
    color: '#ff9d5c', minSize: 0.6, maxSize: 2.0,
    desc: 'A flat orange carp that noses through the warm leaves in the Emberleaf ponds.',
  },
  peat_burbot: {
    name: 'Peat Burbot', zones: ['thornmoor'], rarity: 'rare', weight: 7, credits: 38, xp: 62,
    color: '#c98cff', minSize: 1.0, maxSize: 3.0,
    desc: 'A mottled purple fish with a whiskered chin that hides under the peat banks.',
  },
  briar_gar: {
    name: 'Briar Gar', zones: ['thornmoor'], rarity: 'epic', weight: 2.4, credits: 76, xp: 128,
    color: '#d68cff', minSize: 1.8, maxSize: 4.4,
    desc: 'A purple gar with thorns along its back. It fights the line like a wild briar.',
  },
  prism_tetra: {
    name: 'Prism Tetra', zones: ['prism'], rarity: 'common', weight: 38, credits: 18, xp: 32,
    color: '#ffb8ef', minSize: 0.2, maxSize: 0.7,
    desc: 'A tiny fish whose scales break the light into small rainbows.',
  },
  opal_koi: {
    name: 'Opal Koi', zones: ['prism'], rarity: 'uncommon', weight: 20, credits: 28, xp: 48,
    color: '#cdb8ff', minSize: 0.6, maxSize: 1.9,
    desc: 'A pale koi from the geode pools with a soft milky shine.',
  },
  geode_catfish: {
    name: 'Geode Catfish', zones: ['prism'], rarity: 'rare', weight: 8, credits: 48, xp: 86,
    color: '#9f8cff', minSize: 1.4, maxSize: 3.6,
    desc: 'A heavy violet catfish with crystal growths along its back.',
  },
  spectrum_arowana: {
    name: 'Spectrum Arowana', zones: ['prism'], rarity: 'epic', weight: 2.5, credits: 96, xp: 165,
    color: '#ff9be6', minSize: 2.2, maxSize: 4.8,
    desc: 'A long shining fish that changes color from nose to tail. It hums when it leaps.',
  },
  bone_minnow: {
    name: 'Bone Minnow', zones: ['bonereach'], rarity: 'common', weight: 38, credits: 22, xp: 38,
    color: '#efe6c8', minSize: 0.2, maxSize: 0.8,
    desc: 'A pale minnow that swims through the brine pools of the Bonereach.',
  },
  marrow_eel: {
    name: 'Marrow Eel', zones: ['bonereach'], rarity: 'uncommon', weight: 20, credits: 34, xp: 58,
    color: '#ffe6a8', minSize: 1.0, maxSize: 2.8,
    desc: 'A long cream-colored eel with a warm glow under its skin.',
  },
  pale_sturgeon: {
    name: 'Pale Sturgeon', zones: ['bonereach'], rarity: 'rare', weight: 8, credits: 56, xp: 98,
    color: '#e6dcb8', minSize: 1.8, maxSize: 4.2,
    desc: 'An old bone-white sturgeon that has swum these pools since the first kings.',
  },
  wraithfin: {
    name: 'Wraithfin', zones: ['bonereach'], rarity: 'epic', weight: 2.5, credits: 110, xp: 185,
    color: '#d6c2ff', minSize: 2.0, maxSize: 5.0,
    desc: 'A ghost-pale fish that seems to fade when the water stills. Few fishers ever see one twice.',
  },
  gale_dace: {
    name: 'Gale Dace', zones: ['galewatch'], rarity: 'common', weight: 36, credits: 28, xp: 50,
    color: '#a8e4ff', minSize: 0.2, maxSize: 0.9,
    desc: 'A quick silver-blue dace that darts through the windswept tarns of Galewatch Heights.',
  },
  peak_smelt: {
    name: 'Peak Smelt', zones: ['galewatch'], rarity: 'uncommon', weight: 22, credits: 36, xp: 62,
    color: '#c8f0ff', minSize: 0.4, maxSize: 1.2,
    desc: 'A slim chilled smelt that gathers in the cold mountain tarns.',
  },
  cloudfin_ray: {
    name: 'Cloudfin Ray', zones: ['galewatch'], rarity: 'rare', weight: 8, credits: 62, xp: 104,
    color: '#e6f4ff', minSize: 1.4, maxSize: 3.2,
    desc: 'A pale ray with wide cloud-white fins that glides just under the wind-rippled surface.',
  },
  thunder_eel: {
    name: 'Thunder Eel', zones: ['galewatch'], rarity: 'epic', weight: 2.4, credits: 112, xp: 188,
    color: '#ffe27a', minSize: 1.8, maxSize: 4.6,
    desc: 'A gold-backed eel that crackles faintly when it surfaces. Fishers say it drinks the storm.',
  },
  mist_minnow: {
    name: 'Mist Minnow', zones: ['whisperfen'], rarity: 'common', weight: 36, credits: 30, xp: 54,
    color: '#cfe9d8', minSize: 0.2, maxSize: 0.9,
    desc: 'A pale minnow that gathers in the still black pools of Whisperfen.',
  },
  fen_bream: {
    name: 'Fen Bream', zones: ['whisperfen'], rarity: 'uncommon', weight: 22, credits: 40, xp: 68,
    color: '#a8d8b8', minSize: 0.6, maxSize: 1.8,
    desc: 'A flat green-gold bream that tastes faintly of reeds and cold water.',
  },
  reed_pike: {
    name: 'Reed Pike', zones: ['whisperfen'], rarity: 'rare', weight: 8, credits: 66, xp: 110,
    color: '#9fe0c8', minSize: 1.4, maxSize: 3.8,
    desc: 'A long pike with reed-green stripes that waits without moving in the mist.',
  },
  lantern_carp: {
    name: 'Lantern Carp', zones: ['whisperfen'], rarity: 'epic', weight: 2.4, credits: 120, xp: 200,
    color: '#ffd98a', minSize: 2.0, maxSize: 4.8,
    desc: 'A golden carp that glows faintly under the water, like a lantern sunk long ago.',
  },
};

export const RARITY_COLOR = { common: '#cfe3ff', uncommon: '#8dffd2', rare: '#8fb4ff', epic: '#ffd36e' };

export function fishForZone(zone) {
  return Object.entries(FISH).filter(([, f]) => f.zones.includes(zone));
}

// Weighted pick from the zone pool. boostId (a quest fish) gets boostPct extra weight.
// luckPct raises the weight of rare and epic fish (trinkets and shrine blessings).
export function rollFish(zone, boostId = null, boostPct = 0, rnd = Math.random, luckPct = 0) {
  const pool = fishForZone(zone);
  if (!pool.length) return null;
  const rare = (f) => f.rarity === 'rare' || f.rarity === 'epic';
  const items = pool.map(([id, f]) => ({ id, w: f.weight * (rare(f) ? 1 + luckPct / 100 : 1) + (id === boostId ? boostPct : 0) }));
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
  galewatch: { id: 'stormbell', name: 'Stormbell Bloom', patch: 'Stormbell Patch', color: '#8fd8ff', credits: 21, xp: 38, respawnMs: 52000 },
  whisperfen: { id: 'mistbloom', name: 'Mistbloom', patch: 'Mistbloom Patch', color: '#9fe0c8', credits: 23, xp: 42, respawnMs: 53000 },
};

// ------------------------------------------------------------------ shrines
// One shrine per wild zone. An offering pays credits and grants a 5-minute blessing.
export const SHRINE_MS = 300000;
export const SHRINES = {
  forest: { name: 'Shrine of Roots', color: '#7df2a8', mods: { xpPct: 10 }, desc: '+10% XP from kills' },
  marsh: { name: 'Shrine of Reeds', color: '#76b8ff', mods: { fishLuckPct: 35 }, desc: '+35% rare fish luck' },
  gloam: { name: 'Shrine of Spores', color: '#c58cff', mods: { spRegen: 3 }, desc: '+3 Aether per second' },
  shore: { name: 'Shrine of Tides', color: '#6fe0d8', mods: { goldPct: 15, spdPct: 6 }, desc: '+15% credits, +6% move speed' },
  foundry: { name: 'Shrine of Sparks', color: '#ff9a66', mods: { procPct: 20 }, desc: '+20% gear proc chance' },
  chasm: { name: 'Shrine of Rifts', color: '#d18cff', mods: { cdrPct: 12 }, desc: '-12% skill cooldowns' },
  frost: { name: 'Shrine of Snows', color: '#a9e4ff', mods: { hpPct: 10, defPct: 6 }, desc: '+10% Health, +6% Defense' },
  solstice: { name: 'Shrine of Noon', color: '#ffcf7a', mods: { atkPct: 10 }, desc: '+10% Attack' },
  prism: { name: 'Shrine of Prisms', color: '#ff9be6', mods: { xpPct: 12 }, desc: '+12% XP from kills' },
  thornmoor: { name: 'Shrine of Heather', color: '#ff8ad8', mods: { spdPct: 12 }, desc: '+12% move speed' },
  bonereach: { name: 'Shrine of Bones', color: '#e6dcb8', mods: { atkPct: 6, healOnKillPct: 5 }, desc: '+6% Attack, heal 5% Health on a kill' },
  emberleaf: { name: 'Shrine of Embers', color: '#ffa25c', mods: { goldPct: 18, atkPct: 6 }, desc: '+18% credits, +6% Attack' },
  galewatch: { name: 'Shrine of Gales', color: '#8fd8ff', mods: { spdPct: 8, cdrPct: 8 }, desc: '+8% move speed, -8% skill cooldowns' },
  whisperfen: { name: 'Shrine of Mists', color: '#9fe0c8', mods: { hpPct: 8, fishLuckPct: 25 }, desc: '+8% Health, +25% rare fish luck' },
};
export function shrineCost(level) { return 25 + Math.max(1, level) * 2; }

// Relic mounds: one per wild zone. Each holds a trinket the hero does not own yet.
export const DIG = { label: 'Relic Mound', color: '#ffd38a', respawnMs: 150000, credits: 18, xp: 30 };

// ------------------------------------------------------------------ spot placement
const ROAD_MARGIN = 2;
// No field spot (fishing, forage, Tide Chest, Relic Mound or shrine) may sit on, or beside,
// a decorative prop (trees, crystals...). Lamps are tall and thin, so they need a wider ring.
const PROP_CLEAR = 1.6;
const LAMP_CLEAR = 3.0;
function propClear(x, y) {
  return !MAP.props.some((p) => Math.hypot(p.x - x, p.y - y) < (p.key === 'lamp' ? LAMP_CLEAR : PROP_CLEAR));
}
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

function scanWorldSpots(reserved = []) {
  const N = MAP.N;
  const spots = [];
  const npcAvoid = NPCS.map((n) => ({ x: n.x, y: n.y }));

  // --- fishing: a pool tile with a walkable bank next to it, same zone.
  // Prism Basin fishes its geode pools; every other fishing zone uses open water.
  const FISH_WANT = { forest: 2, marsh: 4, gloam: 3, shore: 7, thornmoor: 2, emberleaf: 2, prism: 3, bonereach: 3, galewatch: 3, whisperfen: 3 };
  const POOL_TILE = { prism: 'geode' };
  const fishTaken = {};
  const fishCands = [];
  for (let y = 3; y < N - 3; y++) {
    for (let x = 3; x < N - 3; x++) {
      const z = zoneAt(x + 0.5, y + 0.5);
      if (!FISH_WANT[z]) continue;
      if (!propClear(x + 0.5, y + 0.5)) continue;
      const pool = POOL_TILE[z] || 'water';
      if (tileAt(x + 0.5, y + 0.5) !== pool) continue;
      if (pool !== 'water' && isWalkable(x + 0.5, y + 0.5, 0.3)) continue; // only real pools, not loose geode tiles
      const bank = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
        .some(([dx, dy]) => tileAt(x + dx + 0.5, y + dy + 0.5) !== pool && isWalkable(x + dx + 0.5, y + dy + 0.5, 0.3)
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
    galewatch: ['heather', 'moss', 'grass'],
    whisperfen: ['moss', 'peat', 'flower'],
  };
  const FORAGE_WANT = { forest: 2, marsh: 2, gloam: 3, shore: 3, prism: 2, thornmoor: 2, bonereach: 2, emberleaf: 2, galewatch: 2, whisperfen: 2 };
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
        if (!propClear(wx, wy)) continue;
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
  for (const zone of ['forest', 'marsh', 'foundry', 'chasm', 'frost', 'solstice', 'gloam', 'shore', 'prism', 'thornmoor', 'bonereach', 'emberleaf', 'galewatch', 'whisperfen']) {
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
        if (!propClear(wx, wy)) continue;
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

  // --- relic mounds and shrines: one of each in every wild zone
  const WILD = ['forest', 'marsh', 'gloam', 'shore', 'foundry', 'chasm', 'frost', 'solstice', 'prism', 'thornmoor', 'bonereach', 'emberleaf', 'galewatch', 'whisperfen'];
  const zoneLand = (zone, avoid, avoidR = 3.0) => {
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
        if (avoid.some((p) => Math.hypot(p.x - wx, p.y - wy) < avoidR)) continue;
        if (reserved.some((p) => Math.hypot(p.x - wx, p.y - wy) < 5.0)) continue;
        if (!propClear(wx, wy)) continue;
        cands.push({ x: wx, y: wy });
      }
    }
    return cands;
  };
  for (const zone of WILD) {
    const avoid = [...npcAvoid, ...spots.filter((s) => s.zone === zone).map((p) => ({ x: p.x, y: p.y }))];
    const zc = (ZONE_BY_ID[zone] && ZONE_BY_ID[zone].center) || [WORLD.hub.x, WORLD.hub.y];
    let base = zoneLand(zone, avoid);
    // The mound and the shrine are picked as a pair. The mound takes the first free tile in hash order
    // that still leaves clear land for the shrine, so a crowded zone never loses its shrine.
    const digCands = (b) => b.map((c) => ({ ...c, h: hash2(Math.floor(c.x), Math.floor(c.y), 531) })).sort((a, b) => a.h - b.h);
    // shrine: the land tile nearest the zone centre (with a little hash noise so it is not always the exact middle)
    const shrineFor = (b, d, gap) => b
      .filter((c) => !d || Math.hypot(c.x - d.x, c.y - d.y) >= (gap || 3.0))
      .map((c) => ({ ...c, h: Math.hypot(c.x - zc[0], c.y - zc[1]) * 0.4 + hash2(Math.floor(c.x), Math.floor(c.y), 541) * 3 }))
      .sort((a, b2) => a.h - b2.h);
    const pickPair = (b, gap) => {
      for (const d of digCands(b)) {
        const s = shrineFor(b, d, gap)[0];
        if (s) return { d, s };
      }
      return null;
    };
    // 3 tiles apart where the zone has room; a crowded zone (Prism Basin) uses 2.5.
    let pair = pickPair(base, 3.0) || pickPair(base, 2.5);
    if (!pair) {
      // Very crowded after quest spots are kept clear: also permit 2 tiles to another field spot.
      base = zoneLand(zone, avoid, 2.0);
      pair = pickPair(base, 3.0) || pickPair(base, 2.5);
    }
    let digs = [], shrines = [];
    if (pair) { digs = [pair.d]; shrines = [pair.s]; }
    else {
      digs = pickSpots(digCands(base), 1, 5, avoid);
      shrines = pickSpots(shrineFor(base, digs[0]), 1, 5, [...avoid, ...digs]);
    }
    for (const p of digs) {
      spots.push({ id: 'dig_' + spots.length, kind: 'dig', x: p.x, y: p.y, zone, color: DIG.color, label: DIG.label, def: { ...DIG } });
    }
    for (const p of shrines) {
      const def = SHRINES[zone];
      spots.push({ id: 'shrine_' + spots.length, kind: 'shrine', x: p.x, y: p.y, zone, color: def.color, label: def.name, def });
    }
  }
  return spots;
}

// Side spots are placed once. The server re-places them with quest areas kept clear.
export function scanSpots(reserved = []) { return scanWorldSpots(reserved); }
export const SPOTS = scanWorldSpots();
export const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s]));
export function resetSpots(reserved = []) {
  const list = scanWorldSpots(reserved);
  SPOTS.length = 0; for (const s of list) SPOTS.push(s);
  for (const k of Object.keys(SPOT_BY_ID)) delete SPOT_BY_ID[k];
  for (const s of SPOTS) SPOT_BY_ID[s.id] = s;
  return SPOTS;
}

export function spotLabel(spot) {
  if (!spot) return '';
  if (spot.kind === 'fish') return 'Fishing spot';
  return spot.label || (spot.kind === 'chest' ? 'Tide Chest' : 'Gathering spot');
}

export function emptyField() { return { fish: {}, herbs: {}, chests: 0, digs: 0, shrines: 0, bounties: 0, records: {} }; }
