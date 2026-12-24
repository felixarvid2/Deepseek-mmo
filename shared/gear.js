// AETHERFALL Online - weapons, armor and their unique proc effects.
// 110 weapons (five on-attack shapes) and 110 armor pieces (four on-hit shapes),
// spread over 12 schools and proc levels I-V. Every item has a unique spell effect.

export const INV_MAX = 30;
export const SLOTS = ['weapon', 'armor'];
export const SLOT_LABEL = { weapon: 'Weapon', armor: 'Armor' };
export const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

export const RARITY = {
  common: { id: 'common', name: 'Common', color: '#a9b9d6', mult: 1.0, chance: 0.0, sell: 1.0 },
  rare: { id: 'rare', name: 'Rare', color: '#6fd0ff', mult: 1.22, chance: 0.02, sell: 1.6 },
  epic: { id: 'epic', name: 'Epic', color: '#c08cff', mult: 1.5, chance: 0.04, sell: 2.4 },
  legendary: { id: 'legendary', name: 'Legendary', color: '#ffcf6b', mult: 1.85, chance: 0.06, sell: 3.6 },
};
const RARITY_ORDER = ['common', 'rare', 'epic', 'legendary'];

export const SCHOOLS = [
  { id: 'fire', name: 'Fire', color: '#ff8a3c', color2: '#ffd36e',
    stems: ['Cinder', 'Ember', 'Flame', 'Pyre', 'Magma', 'Blaze', 'Scorch', 'Ash', 'Inferno', 'Solar', 'Smolder', 'Furnace'],
    spells: { bolt: 'Fireball', blast: 'Inferno Burst', nova: 'Flame Nova', chain: 'Cinder Chain', drain: 'Searing Drain', thorns: 'Flame Thorns', burst: 'Flame Burst', ward: 'Ember Ward', mend: 'Warmth' } },
  { id: 'frost', name: 'Frost', color: '#8fe3ff', color2: '#e4f8ff',
    stems: ['Frost', 'Ice', 'Glacier', 'Rime', 'Snow', 'Chill', 'Boreal', 'Hail', 'Winter', 'Shiver', 'Icicle', 'Tundra'],
    spells: { bolt: 'Ice Lance', blast: 'Glacier Crash', nova: 'Frost Nova', chain: 'Rime Chain', drain: 'Winter Drain', thorns: 'Frost Thorns', burst: 'Hail Burst', ward: 'Frost Ward', mend: 'Cold Comfort' } },
  { id: 'storm', name: 'Storm', color: '#8fb8ff', color2: '#fff07a',
    stems: ['Storm', 'Thunder', 'Bolt', 'Tempest', 'Squall', 'Spark', 'Volt', 'Gale', 'Cyclone', 'Static', 'Charged', 'Maelstrom'],
    spells: { bolt: 'Shock Bolt', blast: 'Thunder Crash', nova: 'Squall Nova', chain: 'Lightning Chain', drain: 'Voltaic Drain', thorns: 'Static Thorns', burst: 'Thunder Burst', ward: 'Storm Ward', mend: 'Second Wind' } },
  { id: 'void', name: 'Void', color: '#b58cff', color2: '#ff7ad9',
    stems: ['Void', 'Umbra', 'Rift', 'Null', 'Dusk', 'Night', 'Eclipse', 'Hollow', 'Abyss', 'Gloom', 'Phantom', 'Twilight'],
    spells: { bolt: 'Void Bolt', blast: 'Rift Tear', nova: 'Umbral Nova', chain: 'Void Chain', drain: 'Shadow Drain', thorns: 'Void Thorns', burst: 'Umbra Burst', ward: 'Rift Ward', mend: 'Night Mend' } },
  { id: 'light', name: 'Light', color: '#ffe9a8', color2: '#fff6d8',
    stems: ['Dawn', 'Radiant', 'Lumen', 'Halo', 'Solaris', 'Gleam', 'Sun', 'Bright', 'Aurora', 'Seraph', 'Beacon', 'Lucent'],
    spells: { bolt: 'Radiance Bolt', blast: 'Solar Flare', nova: 'Dawn Nova', chain: 'Light Chain', drain: 'Luminous Drain', thorns: 'Halo Thorns', burst: 'Radiant Burst', ward: 'Light Ward', mend: 'Blessing' } },
  { id: 'nature', name: 'Nature', color: '#8fe07f', color2: '#d6ff9e',
    stems: ['Thorn', 'Bloom', 'Verdant', 'Root', 'Bramble', 'Petal', 'Moss', 'Grove', 'Wild', 'Spore', 'Vine', 'Forest'],
    spells: { bolt: 'Thorn Shot', blast: 'Briar Burst', nova: 'Bloom Nova', chain: 'Vine Chain', drain: 'Sap Drain', thorns: 'Bramble Thorns', burst: 'Petal Burst', ward: 'Bark Ward', mend: 'Bloom Mend' } },
  { id: 'tide', name: 'Tide', color: '#5fe6d8', color2: '#c4f8ff',
    stems: ['Tide', 'Wave', 'Coral', 'Pearl', 'Brine', 'Lagoon', 'Reef', 'Depth', 'Mist', 'Foam', 'Current', 'Tidal'],
    spells: { bolt: 'Tide Lance', blast: 'Wave Crash', nova: 'Tide Nova', chain: 'Riptide Chain', drain: 'Brine Drain', thorns: 'Coral Thorns', burst: 'Foam Burst', ward: 'Pearl Ward', mend: 'Tidal Mend' } },
  { id: 'star', name: 'Star', color: '#c49bff', color2: '#6fe6ff',
    stems: ['Star', 'Nova', 'Comet', 'Astral', 'Nebula', 'Meteor', 'Cosmos', 'Zodiac', 'Quasar', 'Orbit', 'Celestial', 'Pulsar'],
    spells: { bolt: 'Star Shard', blast: 'Comet Crash', nova: 'Lunar Nova', chain: 'Star Chain', drain: 'Nebula Drain', thorns: 'Star Thorns', burst: 'Meteor Burst', ward: 'Astral Ward', mend: 'Starlight Mend' } },
  { id: 'forge', name: 'Forge', color: '#ff9a66', color2: '#ffd36e',
    stems: ['Forge', 'Anvil', 'Slag', 'Iron', 'Molten', 'Crucible', 'Soot', 'Brazier', 'Kiln', 'Tongs', 'Ingot', 'Coal'],
    spells: { bolt: 'Forge Bolt', blast: 'Slag Burst', nova: 'Forge Nova', chain: 'Iron Chain', drain: 'Molten Drain', thorns: 'Anvil Thorns', burst: 'Ember Burst', ward: 'Brazier Ward', mend: 'Tempered Mend' } },
  { id: 'rune', name: 'Rune', color: '#ff7b6b', color2: '#ffd98a',
    stems: ['Rune', 'Glyph', 'Sigil', 'Oath', 'Stone', 'Carve', 'Mark', 'Elder', 'Lore', 'Tablet', 'Monolith', 'Cairn'],
    spells: { bolt: 'Rune Bolt', blast: 'Sigil Crash', nova: 'Rune Nova', chain: 'Glyph Chain', drain: 'Oath Drain', thorns: 'Rune Thorns', burst: 'Sigil Burst', ward: 'Elder Ward', mend: 'Rune Mend' } },
  { id: 'venom', name: 'Venom', color: '#a6e05e', color2: '#dcffa0',
    stems: ['Venom', 'Toxic', 'Blight', 'Serpent', 'Fang', 'Acid', 'Poison', 'Mire', 'Sting', 'Hiss', 'Coil', 'Slime'],
    spells: { bolt: 'Venom Bolt', blast: 'Blight Burst', nova: 'Venom Nova', chain: 'Acid Chain', drain: 'Toxic Drain', thorns: 'Serpent Thorns', burst: 'Poison Burst', ward: 'Mire Ward', mend: 'Antidote' } },
  { id: 'arcane', name: 'Arcane', color: '#7ad7ff', color2: '#d8bfff',
    stems: ['Arcane', 'Mystic', 'Ether', 'Mana', 'Spell', 'Charm', 'Hex', 'Aether', 'Prism', 'Oracle', 'Fable', 'Wish'],
    spells: { bolt: 'Arcane Bolt', blast: 'Mystic Burst', nova: 'Arcane Nova', chain: 'Ether Chain', drain: 'Mana Drain', thorns: 'Hex Thorns', burst: 'Prism Burst', ward: 'Arcane Ward', mend: 'Mystic Mend' } },
];
export const SCHOOL_BY_ID = Object.fromEntries(SCHOOLS.map((s) => [s.id, s]));

export const WEAPON_SHAPES = ['bolt', 'blast', 'nova', 'chain', 'drain'];
export const ARMOR_SHAPES = ['thorns', 'burst', 'ward', 'mend'];
export const SHAPES = {
  bolt: { slot: 'weapon', mult: (lv) => 0.55 + 0.22 * (lv - 1), text: (n, pct, pr) => `casts ${n} on your target for ${pct}% of your attack.` },
  blast: { slot: 'weapon', mult: (lv) => 0.45 + 0.18 * (lv - 1), text: (n, pct) => `casts ${n} on your target; hits every foe within 2.7 tiles for ${pct}% of your attack.` },
  nova: { slot: 'weapon', mult: (lv) => 0.42 + 0.17 * (lv - 1), text: (n, pct) => `casts ${n}; hits every foe within 2.9 tiles of you for ${pct}% of your attack.` },
  chain: { slot: 'weapon', mult: (lv) => 0.44 + 0.17 * (lv - 1), text: (n, pct) => `casts ${n} on your target; arcs to up to 3 foes within 4.5 tiles for ${pct}% of your attack.` },
  drain: { slot: 'weapon', mult: (lv) => 0.5 + 0.2 * (lv - 1), text: (n, pct) => `casts ${n} on your target for ${pct}% of your attack and heals you for 40% of the damage.` },
  thorns: { slot: 'armor', mult: (lv) => 0.5 + 0.2 * (lv - 1), text: (n, pct) => `reflects ${n} at the attacker for ${pct}% of your attack.` },
  burst: { slot: 'armor', mult: (lv) => 0.42 + 0.17 * (lv - 1), text: (n, pct) => `casts ${n}; hits every foe within 2.8 tiles of you for ${pct}% of your attack.` },
  ward: { slot: 'armor', shieldPct: (lv) => 0.08 + 0.04 * (lv - 1), text: (n, pct) => `casts ${n}; a star ward absorbs ${pct}% of your max health in damage.` },
  mend: { slot: 'armor', healPct: (lv) => 0.05 + 0.025 * (lv - 1), text: (n, pct) => `casts ${n}; restores ${pct}% of your max health.` },
};
export const PROC_STYLE = { bolt: 'bolt', chain: 'bolt', blast: 'rain', nova: 'nova', drain: 'mark', thorns: 'nova', burst: 'nova', ward: 'ward', mend: 'heal' };

const WEAPON_NOUNS = ['Blade', 'Edge', 'Fang', 'Staff', 'Bow', 'Maul', 'Spear', 'Wand', 'Scepter', 'Lance', 'Rod', 'Axe', 'Pike', 'Hammer', 'Scythe', 'Cleaver', 'Glaive', 'Dirk', 'Cane', 'Stave'];
const ARMOR_NOUNS = ['Plate', 'Mail', 'Cuirass', 'Robe', 'Vestment', 'Mantle', 'Cloak', 'Hauberk', 'Aegis', 'Guard', 'Coat', 'Jerkin', 'Brigandine', 'Shroud', 'Harness', 'Breastplate', 'Garb', 'Tunic', 'Regalia', 'Shell'];

function hash01(n) {
  let x = (Math.imul(n | 0, 2654435761) + 1013904223) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0;
  return ((x ^ (x >>> 13)) >>> 0) / 4294967296;
}

function pickRarity(seed) {
  const r = hash01(seed) * 100;
  if (r < 55) return RARITY.common;
  if (r < 83) return RARITY.rare;
  if (r < 95) return RARITY.epic;
  return RARITY.legendary;
}

function buildItems() {
  const items = [];
  const usedNames = new Set();
  for (const slot of SLOTS) {
    const nouns = slot === 'weapon' ? WEAPON_NOUNS : ARMOR_NOUNS;
    const shapes = slot === 'weapon' ? WEAPON_SHAPES : ARMOR_SHAPES;
    const cursor = {}; // proc level -> next combo index (unique school + shape + level)
    for (let ilvl = 1; ilvl <= 40; ilvl++) {
      const count = ilvl <= 30 ? 3 : 2;
      const pl = Math.min(5, 1 + Math.floor((ilvl - 1) / 8));
      for (let k = 0; k < count; k++) {
        const n = cursor[pl] || 0; cursor[pl] = n + 1;
        const school = SCHOOLS[n % SCHOOLS.length];
        // each proc level rotates the shape band, so every shape appears across the levels
        const shape = shapes[(Math.floor(n / SCHOOLS.length) + pl - 1) % shapes.length];
        const shp = SHAPES[shape];
        const rarity = pickRarity(ilvl * 131 + k * 17 + (slot === 'weapon' ? 7 : 29));
        // unique name: stem + noun, rotated if taken
        let name = '';
        let j = 0;
        for (; j < 400; j++) {
          const stem = school.stems[(ilvl + k * 3 + j) % school.stems.length];
          const noun = nouns[(ilvl + k * 7 + j * 11) % nouns.length];
          const cand = `${stem} ${noun}`;
          if (!usedNames.has(cand)) { name = cand; break; }
        }
        if (!name) name = `${school.stems[0]} ${nouns[0]} ${ilvl}-${k}`;
        usedNames.add(name);
        const baseSpell = school.spells[shape];
        const procName = `${baseSpell} ${ROMAN[pl - 1]}`;
        const chance = Math.min(0.6, +(0.15 + 0.05 * (pl - 1) + rarity.chance).toFixed(2));
        const cd = slot === 'weapon' ? 2600 - 250 * (pl - 1) : 3600 - 350 * (pl - 1);
        const proc = {
          trigger: slot === 'weapon' ? 'attack' : 'hit',
          shape, school: school.id, level: pl, name: procName, chance, cd,
          style: PROC_STYLE[shape],
        };
        let pctText;
        if (slots_stat(shape) === 'mult') {
          proc.mult = +shp.mult(pl).toFixed(2);
          pctText = Math.round(proc.mult * 100);
        } else if (shp.shieldPct) {
          proc.shieldPct = +shp.shieldPct(pl).toFixed(3);
          pctText = Math.round(proc.shieldPct * 100);
        } else {
          proc.healPct = +shp.healPct(pl).toFixed(3);
          pctText = +(proc.healPct * 100).toFixed(1);
        }
        proc.desc = shp.text(procName, pctText);
        proc.brief = `${proc.trigger === 'attack' ? 'On attack' : 'When hit'} ${Math.round(chance * 100)}%: ${procName}`;
        const stats = slot === 'weapon'
          ? { atk: Math.max(1, Math.round((1 + ilvl * 0.45) * rarity.mult)) }
          : { def: Math.max(1, Math.round((1 + ilvl * 0.32) * rarity.mult)), hp: Math.max(1, Math.round((10 + ilvl * 3.5) * rarity.mult)) };
        items.push({
          id: `${slot === 'weapon' ? 'w' : 'a'}${String(ilvl).padStart(2, '0')}_${k}`,
          name, slot, ilvl, rarity: rarity.id, stats, proc,
        });
      }
    }
  }
  return items;
}
function slots_stat(shape) {
  const shp = SHAPES[shape];
  return (shp.shieldPct || shp.healPct) ? 'special' : 'mult';
}

export const ITEMS = buildItems();
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((it) => [it.id, it]));

export function sellValue(item) {
  const r = RARITY[item.rarity] || RARITY.common;
  return Math.max(1, Math.round((4 + item.ilvl * 1.3) * r.sell));
}

export function gearBonus(equipped) {
  const out = { atk: 0, def: 0, hp: 0 };
  if (!equipped) return out;
  for (const slot of SLOTS) {
    const it = ITEM_BY_ID[equipped[slot]];
    if (!it) continue;
    out.atk += it.stats.atk || 0; out.def += it.stats.def || 0; out.hp += it.stats.hp || 0;
  }
  return out;
}

export function sanitizeGear(raw) {
  const gear = { equipped: { weapon: null, armor: null }, inventory: [] };
  if (!raw || typeof raw !== 'object') return gear;
  if (raw.equipped && typeof raw.equipped === 'object') {
    for (const slot of SLOTS) {
      const it = ITEM_BY_ID[raw.equipped[slot]];
      if (it && it.slot === slot) gear.equipped[slot] = it.id;
    }
  }
  if (Array.isArray(raw.inventory)) {
    const seen = new Set(Object.values(gear.equipped).filter(Boolean));
    for (const id of raw.inventory) {
      const it = ITEM_BY_ID[id];
      if (!it || seen.has(id) || gear.inventory.length >= INV_MAX) continue;
      seen.add(id); gear.inventory.push(id);
    }
  }
  return gear;
}

const POOL = {};
for (const it of ITEMS) {
  const key = it.slot + ':' + it.ilvl;
  (POOL[key] = POOL[key] || []).push(it);
}

function rollRarity(boost) {
  const w = boost === 'boss' ? [0, 28, 46, 26] : boost === 'elite' ? [30, 38, 23, 9] : [55, 28, 12, 5];
  const total = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return RARITY_ORDER[i]; }
  return 'common';
}

// Roll one drop for a defeated monster. Returns an item id or null.
export function rollDrop(ilvl, opts = {}) {
  const boss = !!opts.boss, elite = !!opts.elite;
  const chance = boss ? 1 : elite ? 0.75 : 0.22;
  if (Math.random() >= chance) return null;
  const lv = Math.max(1, Math.min(40, Math.round(ilvl)));
  const slot = Math.random() < 0.5 ? 'weapon' : 'armor';
  const wantRarity = rollRarity(boss ? 'boss' : elite ? 'elite' : 'normal');
  const wantIdx = RARITY_ORDER.indexOf(wantRarity);
  let pool = POOL[slot + ':' + lv] || [];
  if (!pool.length) {
    for (let d = 1; d <= 3 && !pool.length; d++) {
      pool = [...(POOL[slot + ':' + (lv - d)] || []), ...(POOL[slot + ':' + (lv + d)] || [])];
    }
  }
  if (!pool.length) return null;
  // pick the best available rarity up to the rolled one
  for (let i = wantIdx; i >= 0; i--) {
    const cands = pool.filter((it) => it.rarity === RARITY_ORDER[i]);
    if (cands.length) return cands[Math.floor(Math.random() * cands.length)].id;
  }
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function findItem(slot, shape, school, level) {
  return ITEMS.find((it) => it.slot === slot && it.proc.shape === shape && it.proc.school === school && it.proc.level === level) || null;
}
