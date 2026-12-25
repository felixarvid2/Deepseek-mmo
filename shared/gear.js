// AETHERFALL Online - weapons, armor, trinkets and their unique effects.
// 110 weapons (five on-attack shapes) and 110 armor pieces (four on-hit shapes),
// spread over 12 schools and proc levels I-V. Every item has a unique spell effect.
// 23 hand-made trinkets (a third slot) carry passive bonuses instead of a proc spell.
// The Runeforge turns Aether Shards and credits into new gear near your level.

export const INV_MAX = 30;
export const SLOTS = ['weapon', 'armor', 'trinket'];
export const SLOT_LABEL = { weapon: 'Weapon', armor: 'Armor', trinket: 'Trinket' };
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
  for (const slot of ['weapon', 'armor']) {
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

// ------------------------------------------------------------------ trinkets
// Hand-made trinkets: one passive each, no proc spell. They come from relic mounds.
const P = (name, brief, desc) => ({ name, brief, desc });
export const TRINKETS = [
  { id: 'tr_pebble', name: 'Lucky Pebble', slot: 'trinket', ilvl: 4, rarity: 'common', stats: { hp: 12 }, mods: {},
    passive: P('Pebble Charm', 'Passive: +12 Health', 'A smooth river stone that makes every step feel lighter. Adds 12 Health.') },
  { id: 'tr_moss', name: 'Mossy Idol', slot: 'trinket', ilvl: 8, rarity: 'common', stats: { def: 3 }, mods: { spRegen: 1.2 },
    passive: P('Mossbound', 'Passive: +3 Defense, +1.2 Aether per second', 'A tiny idol wrapped in living moss. Adds 3 Defense and restores 1.2 Aether (SP) every second.') },
  { id: 'tr_lure', name: "Angler's Lure", slot: 'trinket', ilvl: 10, rarity: 'uncommon', stats: {}, mods: { fishLuckPct: 30 },
    passive: P('Deep Water Luck', 'Passive: +30% rare fish luck', 'A humming hook of pale bone. Rare and epic fish bite much more often ( +30% rare fish luck).') },
  { id: 'tr_clover', name: 'Golden Clover Coin', slot: 'trinket', ilvl: 12, rarity: 'uncommon', stats: {}, mods: { goldPct: 15 },
    passive: P('Lucky Purse', 'Passive: +15% credits', 'A coin with four leaves on one face. Every victory pays 15% more credits.') },
  { id: 'tr_sunstone', name: 'Sunstone Core', slot: 'trinket', ilvl: 13, rarity: 'uncommon', stats: { atk: 3, sp: 8 }, mods: { xpPct: 5 },
    passive: P('Warm Core', 'Passive: +3 Attack, +8 Aether, +5% XP', 'A sun-warmed stone that hums when you fight. Adds 3 Attack and 8 Aether and grants 5% more XP from kills.') },
  { id: 'tr_feather', name: 'Heatherwind Feather', slot: 'trinket', ilvl: 14, rarity: 'uncommon', stats: {}, mods: { spdPct: 10 },
    passive: P('Windstep', 'Passive: +10% move speed', 'A purple feather that never stops drifting. You walk and run 10% faster.') },
  { id: 'tr_spark', name: 'Stormglass Pendant', slot: 'trinket', ilvl: 16, rarity: 'rare', stats: { atk: 4 }, mods: { procPct: 15 },
    passive: P('Charged Glass', 'Passive: +4 Attack, +15% gear proc chance', 'A pendant of stormstruck glass. Adds 4 Attack and makes weapon and armor spells trigger 15% more often.') },
  { id: 'tr_compass', name: 'Tidal Compass', slot: 'trinket', ilvl: 17, rarity: 'rare', stats: {}, mods: { goldPct: 8, fishLuckPct: 12, spdPct: 4 },
    passive: P('True Tide', 'Passive: +8% credits, +12% rare fish luck, +4% move speed', 'A brass compass whose needle always points to deep water. Pays 8% more credits, adds 12% rare fish luck and 4% move speed.') },
  { id: 'tr_lantern', name: "Scholar's Lantern", slot: 'trinket', ilvl: 18, rarity: 'rare', stats: { sp: 18 }, mods: { xpPct: 8 },
    passive: P('Bright Mind', 'Passive: +18 Aether, +8% XP', 'A lantern that keeps the fog off your notes. Adds 18 Aether and grants 8% more XP from kills.') },
  { id: 'tr_shell', name: 'Tideguard Shell', slot: 'trinket', ilvl: 20, rarity: 'rare', stats: {}, mods: { defPct: 8, hpPct: 5 },
    passive: P('Tidal Shell', 'Passive: +8% Defense, +5% Health', 'A pearl shell that turns aside the tide. Raises Defense by 8% and Health by 5%.') },
  { id: 'tr_bolt', name: 'Stormbound Bolt', slot: 'trinket', ilvl: 21, rarity: 'epic', stats: { atk: 5, sp: 12 }, mods: { atkPct: 3 },
    passive: P('Static Charge', 'Passive: +5 Attack, +12 Aether, +3% Attack', 'A capped bolt that still crackles in your pack. Adds 5 Attack and 12 Aether and raises Attack by 3%.') },
  { id: 'tr_prism', name: 'Prism Heart Shard', slot: 'trinket', ilvl: 22, rarity: 'epic', stats: {}, mods: { xpPct: 6, fishLuckPct: 20 },
    passive: P('Prism Light', 'Passive: +6% XP, +20% rare fish luck', 'A splinter of the Heart Shard that still hums the lullaby. Grants 6% more XP and 20% more rare fish luck.') },
  { id: 'tr_ember', name: 'Emberheart Charm', slot: 'trinket', ilvl: 24, rarity: 'epic', stats: { atk: 6, hp: 30 }, mods: { atkPct: 4, healOnKillPct: 3 },
    passive: P('Glowing Coal', 'Passive: +6 Attack, +30 Health, +4% Attack; heal 3% Health on a kill', 'A warm coal in a copper locket. Adds 6 Attack and 30 Health, raises Attack by 4% and restores 3% Health after each kill.') },
  { id: 'tr_root', name: 'Rootbound Knot', slot: 'trinket', ilvl: 25, rarity: 'epic', stats: {}, mods: { hpPct: 8, spRegen: 2 },
    passive: P('Deep Roots', 'Passive: +8% Health, +2 Aether per second', 'A knot of old heartwood that will not let you fall. Raises Health by 8% and restores 2 Aether (SP) every second.') },
  { id: 'tr_gear', name: 'Clockwork Gear', slot: 'trinket', ilvl: 26, rarity: 'epic', stats: {}, mods: { cdrPct: 10 },
    passive: P('Tight Timing', 'Passive: -10% skill cooldowns', 'A brass gear that ticks one beat ahead of you. Every class skill comes back 10% sooner.') },
  { id: 'tr_fang', name: 'Vampire Fang', slot: 'trinket', ilvl: 28, rarity: 'epic', stats: {}, mods: { healOnKillPct: 5 },
    passive: P('Blood Tithe', 'Passive: heal 5% Health on a kill', 'An old fang set in silver. Every kill restores 5% of your Health.') },
  { id: 'tr_crown', name: 'Little Bone Crown', slot: 'trinket', ilvl: 30, rarity: 'epic', stats: { atk: 9, def: 6, hp: 40 }, mods: {},
    passive: P('Old Kings', 'Passive: +9 Attack, +6 Defense, +40 Health', 'A crown made for a child king of the Bonereach. Adds 9 Attack, 6 Defense and 40 Health.') },
  { id: 'tr_lens', name: 'Starlight Lens', slot: 'trinket', ilvl: 31, rarity: 'epic', stats: {}, mods: { xpPct: 8, cdrPct: 6 },
    passive: P('Clear Sky', 'Passive: +8% XP, -6% skill cooldowns', 'A lens cut from a fallen star. Grants 8% more XP from kills and shortens every skill cooldown by 6%.') },
  { id: 'tr_leaf', name: 'Emberleaf Pin', slot: 'trinket', ilvl: 32, rarity: 'epic', stats: {}, mods: { spdPct: 6, cdrPct: 6 },
    passive: P('Falling Fire', 'Passive: +6% move speed, -6% skill cooldowns', 'An autumn leaf that never turns to ash. You move 6% faster and your skills come back 6% sooner.') },
  { id: 'tr_core', name: 'Aetherforged Core', slot: 'trinket', ilvl: 34, rarity: 'legendary', stats: { atk: 8, def: 6 }, mods: { atkPct: 6, defPct: 6 },
    passive: P('Forge Heart', 'Passive: +8 Attack, +6 Defense, +6% Attack, +6% Defense', 'The still-warm heart of a Runeforge anvil. Adds 8 Attack and 6 Defense and raises Attack and Defense by 6%.') },
  { id: 'tr_flask', name: 'Endless Flask', slot: 'trinket', ilvl: 36, rarity: 'legendary', stats: {}, mods: { flaskPct: 25 },
    passive: P('Bottomless', 'Passive: flasks restore 25% more HP and SP', 'A flask that never empties. Each Aether Flask is 25% stronger.') },
  { id: 'tr_comet', name: 'Comet Fragment', slot: 'trinket', ilvl: 38, rarity: 'legendary', stats: {}, mods: { atkPct: 10, cdrPct: 8 },
    passive: P('Star Fall', 'Passive: +10% Attack, -8% skill cooldowns', 'A shard of falling star. Raises Attack by 10% and shortens every skill cooldown by 8%.') },
  { id: 'tr_scale', name: 'Leviathan Scale', slot: 'trinket', ilvl: 40, rarity: 'legendary', stats: {}, mods: { hpPct: 12, defPct: 10, procPct: 10 },
    passive: P('Rift Hide', 'Passive: +12% Health, +10% Defense, +10% gear proc chance', 'A scale from the Aether Leviathan. Raises Health by 12% and Defense by 10%, and gear spells trigger 10% more often.') },
];
export const TRINKET_BY_ID = Object.fromEntries(TRINKETS.map((it) => [it.id, it]));
export const ITEM_BY_ID = { ...Object.fromEntries(ITEMS.map((it) => [it.id, it])), ...TRINKET_BY_ID };

export function sellValue(item) {
  const r = RARITY[item.rarity] || RARITY.common;
  return Math.max(1, Math.round((4 + item.ilvl * 1.3) * r.sell));
}

export function gearBonus(equipped) {
  const out = { atk: 0, def: 0, hp: 0, sp: 0 };
  if (!equipped) return out;
  for (const slot of SLOTS) {
    const it = ITEM_BY_ID[equipped[slot]];
    if (!it || !it.stats) continue;
    out.atk += it.stats.atk || 0; out.def += it.stats.def || 0; out.hp += it.stats.hp || 0; out.sp += it.stats.sp || 0;
  }
  return out;
}

// Passive modifiers of every possible source: the equipped trinket plus an active shrine blessing.
export const MOD_KEYS = ['atkPct', 'defPct', 'hpPct', 'spdPct', 'xpPct', 'goldPct', 'fishLuckPct', 'cdrPct', 'procPct', 'spRegen', 'healOnKillPct', 'flaskPct'];
export function emptyMods() {
  const m = {}; for (const k of MOD_KEYS) m[k] = 0; return m;
}
export function sumMods(...list) {
  const out = emptyMods();
  for (const src of list) {
    if (!src) continue;
    for (const k of MOD_KEYS) if (src[k]) out[k] += src[k];
  }
  return out;
}
export function trinketMods(equipped) {
  const out = emptyMods();
  const it = equipped && ITEM_BY_ID[equipped.trinket];
  if (!it || it.slot !== 'trinket') return out;
  const src = it.mods || {};
  for (const k of MOD_KEYS) if (src[k]) out[k] += src[k];
  return out;
}

// Pick one trinket the hero does not own yet. Returns null when they own every trinket.
export function rollTrinket(ownedIds = [], rnd = Math.random) {
  const owned = new Set(ownedIds);
  const pool = TRINKETS.filter((t) => !owned.has(t.id));
  if (!pool.length) return null;
  return pool[Math.floor(rnd() * pool.length)].id;
}

export function sanitizeGear(raw) {
  const gear = { equipped: { weapon: null, armor: null, trinket: null }, inventory: [] };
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

// ------------------------------------------------------------------ the Runeforge
// Spend Aether Shards and credits to forge a new weapon, armor piece or trinket near your level.
// Forged weapons and armor never roll Common; trinkets are always one you do not own yet.
export const FORGE_SLOTS = ['weapon', 'armor', 'trinket'];
export const FORGE_RARITY = [0, 30, 45, 25]; // weights for Rare, Epic and Legendary (no Common)
export function forgeCost(slot, level) {
  const lv = Math.max(1, Math.min(40, Math.round(Number(level) || 1)));
  if (slot === 'trinket') return { shards: 6 + Math.floor(lv / 6), credits: 70 + lv * 16 };
  return { shards: 4 + Math.floor(lv / 7), credits: 40 + lv * 10 };
}
function poolAt(slot, lv) {
  let pool = POOL[slot + ':' + lv] || [];
  if (!pool.length) {
    for (let d = 1; d <= 3 && !pool.length; d++) {
      pool = [...(POOL[slot + ':' + (lv - d)] || []), ...(POOL[slot + ':' + (lv + d)] || [])];
    }
  }
  return pool;
}
export function forgeRoll(slot, level, rnd = Math.random) {
  if (slot !== 'weapon' && slot !== 'armor') return null;
  const base = Math.max(1, Math.min(40, Math.round(Number(level) || 1)));
  const lv = Math.max(1, Math.min(40, base + Math.floor(rnd() * 3) - 1));
  const pool = poolAt(slot, lv);
  // Forged pieces never roll Common. Take the best non-common rarity the roll allows
  // from the nearest item levels, so a level without an Epic still yields a forged piece.
  const wide = [];
  for (let d = 0; d <= 4; d++) {
    for (const v of new Set([lv - d, lv + d])) {
      if (v < 1 || v > 40) continue;
      for (const it of POOL[slot + ':' + v] || []) if (it.rarity !== 'common') wide.push(it);
    }
  }
  if (!wide.length) return pool.length ? pool[Math.floor(rnd() * pool.length)].id : null;
  let r = rnd() * 100, want = RARITY_ORDER.length - 1;
  for (let i = 0; i < FORGE_RARITY.length; i++) { r -= FORGE_RARITY[i]; if (r < 0) { want = i; break; } }
  for (let i = want; i >= 1; i--) {
    const cands = wide.filter((it) => it.rarity === RARITY_ORDER[i]);
    if (cands.length) return cands[Math.floor(rnd() * cands.length)].id;
  }
  return wide[Math.floor(rnd() * wide.length)].id;
}
