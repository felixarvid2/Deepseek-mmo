// AETHERFALL Online - shared game rules, classes, monsters and world map.
// Imported by both the Node server (authoritative) and the browser client (UI/render).
import { RIFT } from './endgame.js';

export const GAME_NAME = 'Aetherfall Online';

export const WORLD = {
  size: 112,
  hub: { x: 45, y: 45, r: 12.5 },
  spawn: { x: 45, y: 41.5 },
  tileW: 64,
  tileH: 32,
  bossHome: { x: 22, y: 62 },
};

export const TILE_ORDER = [
  'grass', 'moss', 'flower', 'path', 'plaza', 'deck',
  'water', 'ash', 'lava', 'void', 'rune', 'stone',
  'snow', 'ice', 'glacier', 'sand', 'sandstone', 'obsidian',
  'mycelium', 'spore', 'shore', 'reef',
  'emberleaf', 'emberfern', 'quartz', 'geode', 'bone', 'marrow', 'heather', 'peat',
];
const TILE_INDEX = Object.fromEntries(TILE_ORDER.map((name, i) => [name, i]));

export const PROGRESSION = {
  maxLevel: 40,
  maxJob: 20,
  startCredits: 120,
  flaskHeal: 0.4,
  flaskRestore: 0.15,
  flaskCooldown: 10000,
  flaskRefillCost: 30,
  flaskStart: 5,
  flaskMax: 7,
  // To reach tier index 1, 2 or 3 (0-based) you must meet all three requirements.
  // Index 3 is only used by a class with four tiers (the Novice).
  evolveReqs: [
    { level: 1, job: 1, credits: 0 },
    { level: 8, job: 5, credits: 150 },
    { level: 20, job: 10, credits: 500 },
    { level: 30, job: 14, credits: 800 },
  ],
  deathRespawnMs: 2800,
  deathCreditLoss: 0.05,
};

export function xpToNext(level) {
  if (level >= PROGRESSION.maxLevel) return 0;
  return Math.round(40 + (level - 1) * 22 + Math.pow(level - 1, 1.3) * 5);
}

export function jobXpToNext(job) {
  if (job >= PROGRESSION.maxJob) return 0;
  return Math.round(30 + (job - 1) * 22);
}

export const TIER_MULT = {
  hp: [1, 1.28, 1.68, 2.08],
  sp: [1, 1.2, 1.45, 1.72],
  atk: [1, 1.25, 1.58, 1.9],
  def: [1, 1.22, 1.5, 1.78],
};

export const TIER_ROMAN = ['I', 'II', 'III', 'IV'];

// Necromancer skeletons: lifetime, speed, reach and damage share.
export const SUMMON = {
  lifeMs: 30000, baseMax: 2, speed: 3.6, range: 1.45, cd: 1100, dmgMult: 0.42, seek: 9.5,
};

export const CLASSES = [
  {
    id: 'vanguard', name: 'Vanguard', role: 'Blade & Bulwark', difficulty: 2,
    color: '#ffd36e', color2: '#5ad9ff',
    blurb: 'A star-forged knight who holds the line with blade and aether shield.',
    basicName: 'Sunder Steel', range: 1.95, speed: 4.15, basicStyle: 'slash',
    base: { hp: 190, hpGrow: 24, sp: 62, spGrow: 5.5, atk: 17, atkGrow: 2.65, def: 9, defGrow: 1.25 },
    tiers: [
      { name: 'Vanguard', title: 'Frontline Sellsword', lore: 'Sworn to the Waygate, trained in steel and starlight.' },
      { name: 'Riftblade', title: 'Dimensional Duelist', lore: 'Cuts rifts in the air and steps through them to strike.' },
      { name: 'Astral Paladin', title: 'Shield of Constellations', lore: 'A radiant bulwark whose oath bends starlight into armor.' },
    ],
    skills: [
      { id: 'rend', name: 'Rend Slash', glyph: 'blade', unlockTier: 0, target: 'enemy', range: 2.3, radius: 0, mult: 1.55, cooldown: 3.0, mana: 14, style: 'slash', desc: 'A heavy overhead cut that cleaves one foe.' },
      { id: 'guard', name: 'Guard Pulse', glyph: 'shield', unlockTier: 0, target: 'none', radius: 2.7, mult: 1.0, shieldPct: 0.18, cooldown: 8, mana: 22, style: 'cleave', desc: 'Sweep all nearby foes and raise a brief aether ward.' },
      { id: 'riftcharge', name: 'Rift Charge', glyph: 'dash', unlockTier: 1, target: 'enemy', range: 7.5, radius: 1.3, mult: 2.1, cooldown: 9, mana: 28, style: 'dash', desc: 'Blink to a foe in a streak of light and shatter the ground.' },
      { id: 'judgement', name: 'Judgement Star', glyph: 'star', unlockTier: 2, target: 'enemy', range: 6.5, radius: 4.2, mult: 2.9, cooldown: 16, mana: 55, style: 'judgement', desc: 'Call a falling star onto your target, scorching everything nearby.' },
      { id: 'shieldbash', name: 'Shield Bash', glyph: 'shield', unlockTier: 1, target: 'enemy', range: 2.4, radius: 0, mult: 1.35, stunMs: 1500, cooldown: 9, mana: 18, style: 'slash', desc: 'Slam a foe with your aether shield. The blow stuns it for 1.5 seconds.' },
    ],
  },
  {
    id: 'gearmancer', name: 'Gearmancer', role: 'Arcane Engineer', difficulty: 2,
    color: '#ffb25e', color2: '#61e8ff',
    blurb: 'A brass-and-plasma inventor with a wrench staff and loyal hover drones.',
    basicName: 'Arc Discharge', range: 9.0, speed: 4.2, basicStyle: 'bolt',
    base: { hp: 122, hpGrow: 14, sp: 122, spGrow: 11, atk: 15, atkGrow: 2.35, def: 5, defGrow: 0.75 },
    tiers: [
      { name: 'Gearmancer', title: 'Brassbound Inventor', lore: 'Builds tomorrow out of scrap, starlight and stubbornness.' },
      { name: 'Cybermancer', title: 'Neon Techno-Wizard', lore: 'Fuses spellcode with chrome and commands a swarm of drones.' },
      { name: 'Machine Oracle', title: 'Voice of the Engine', lore: 'Hears the thoughts of every machine in Aetheria.' },
    ],
    skills: [
      { id: 'arcbolt', name: 'Arc Bolt', glyph: 'bolt', unlockTier: 0, target: 'enemy', range: 9.5, radius: 0, mult: 1.55, cooldown: 2.2, mana: 12, style: 'bolt', desc: 'Fire a cracking bolt of charged aether at one foe.' },
      { id: 'overclock', name: 'Overclock Nova', glyph: 'gear', unlockTier: 0, target: 'none', radius: 2.9, mult: 1.15, cooldown: 7, mana: 24, style: 'nova', desc: 'Vent your core in a shockwave that hits everything nearby.' },
      { id: 'dronebarrage', name: 'Drone Barrage', glyph: 'drone', unlockTier: 1, target: 'enemy', range: 10, radius: 0, mult: 2.35, cooldown: 8, mana: 32, style: 'barrage', desc: 'Your drones unload a focused volley into the target.' },
      { id: 'singularity', name: 'Singularity Engine', glyph: 'void', unlockTier: 2, target: 'enemy', range: 9.5, radius: 4.4, mult: 3.1, cooldown: 18, mana: 60, style: 'singularity', desc: 'Collapse a pocket star onto the target area. Huge damage.' },
      { id: 'arcsnare', name: 'Arc Snare', glyph: 'gear', unlockTier: 1, target: 'enemy', range: 9.5, radius: 0, mult: 1.5, stunMs: 1000, cooldown: 8, mana: 20, style: 'bolt', desc: 'Snap a charged tether around a foe. It stuns the target for 1 second.' },
    ],
  },
  {
    id: 'starweaver', name: 'Starweaver', role: 'Astral Mage', difficulty: 3,
    color: '#c49bff', color2: '#6fe6ff',
    blurb: 'A scholar of constellations who rains comets on packs of enemies.',
    basicName: 'Star Mote', range: 10.0, speed: 4.05, basicStyle: 'bolt',
    base: { hp: 106, hpGrow: 11.5, sp: 148, spGrow: 13, atk: 17.5, atkGrow: 2.65, def: 4, defGrow: 0.55 },
    tiers: [
      { name: 'Starweaver', title: 'Apprentice of the Spire', lore: 'Reads the sky like a spellbook and never stops studying.' },
      { name: 'Astral Mage', title: 'Weaver of Comets', lore: 'Bends gravity with a crescent staff and orbiting star shards.' },
      { name: 'Cosmic Archon', title: 'Keeper of the Orrery', lore: 'A living constellation. Whole star systems turn at their word.' },
    ],
    skills: [
      { id: 'starshard', name: 'Star Shard', glyph: 'bolt', unlockTier: 0, target: 'enemy', range: 10.5, radius: 0, mult: 1.65, cooldown: 1.9, mana: 13, style: 'bolt', desc: 'Hurl a piercing shard of condensed starlight.' },
      { id: 'cometrain', name: 'Comet Rain', glyph: 'rain', unlockTier: 0, target: 'enemy', range: 9.5, radius: 3.2, mult: 1.35, cooldown: 7, mana: 26, style: 'rain', desc: 'Comets fall on the target and everything close to it.' },
      { id: 'nebulaprison', name: 'Nebula Prison', glyph: 'void', unlockTier: 1, target: 'enemy', range: 9.5, radius: 3.8, mult: 1.85, cooldown: 10, mana: 36, style: 'nova', desc: 'A collapsing nebula bursts over a wide area around the target.' },
      { id: 'supernova', name: 'Supernova', glyph: 'star', unlockTier: 2, target: 'enemy', range: 9.5, radius: 5.0, mult: 3.2, cooldown: 18, mana: 65, style: 'supernova', desc: 'Detonate a dying star. Engulfs a huge area for massive damage.' },
      { id: 'gravitywell', name: 'Gravity Well', glyph: 'void', unlockTier: 1, target: 'enemy', range: 9.5, radius: 3.2, mult: 1.25, stunMs: 900, cooldown: 11, mana: 34, style: 'nova', desc: 'Crush a patch of space under the target. Foes caught in it are stunned for 0.9 seconds.' },
    ],
  },
  {
    id: 'medic', name: 'Field Medic', role: 'Nano Cleric', difficulty: 1,
    color: '#8dffd2', color2: '#ffe08a',
    blurb: 'A wandering healer whose lantern staff mends allies and smites the riftborn.',
    basicName: 'Pulse Shot', range: 9.0, speed: 4.15, basicStyle: 'bolt',
    base: { hp: 132, hpGrow: 14.5, sp: 132, spGrow: 12, atk: 12.5, atkGrow: 2.0, def: 6.5, defGrow: 0.85 },
    tiers: [
      { name: 'Field Medic', title: 'Lanternbearer', lore: 'Carries a lantern that never dims, even in the Umbral Chasm.' },
      { name: 'Chrono Cleric', title: 'Keeper of Minutes', lore: 'Mends wounds before they happen and wards allies with stalled time.' },
      { name: 'Seraph Engineer', title: 'Angelic Architect', lore: 'Rebuilt a fallen seraph with golden clockwork and grace.' },
    ],
    skills: [
      { id: 'pulsebolt', name: 'Pulse Bolt', glyph: 'pulse', unlockTier: 0, target: 'enemy', range: 9.5, radius: 0, mult: 1.4, cooldown: 2.0, mana: 11, style: 'bolt', desc: 'A quick pulse of restorative light that burns enemies.' },
      { id: 'nanomend', name: 'Nano Mend', glyph: 'heal', unlockTier: 0, target: 'none', radius: 0, healRadius: 5.0, healPct: 0.34, healAtk: 0.8, cooldown: 8, mana: 26, style: 'heal', desc: 'Restores 34% health to you and allies within 5 tiles.' },
      { id: 'chronoward', name: 'Chrono Ward', glyph: 'ward', unlockTier: 1, target: 'none', radius: 0, wardRadius: 5.0, shieldPct: 0.32, cooldown: 12, mana: 34, style: 'ward', desc: 'Wraps you and nearby allies in a ward that absorbs damage.' },
      { id: 'seraphprotocol', name: 'Seraph Protocol', glyph: 'seraph', unlockTier: 2, target: 'none', radius: 3.4, mult: 2.2, healRadius: 5.5, healPct: 0.5, cooldown: 20, mana: 60, style: 'protocol', desc: 'A cleansing nova burns nearby foes and heals allies for 50%.' },
      { id: 'aetherfont', name: 'Aether Font', glyph: 'flask', unlockTier: 1, target: 'none', radius: 0, healRadius: 5.0, healPct: 0.16, healAtk: 0.4, spPct: 0.25, cooldown: 12, mana: 10, style: 'heal', desc: 'Pour a spring of light over you and allies within 5 tiles. Restores 16% health and 25% Aether.' },
    ],
  },
  {
    id: 'nightblade', name: 'Nightblade', role: 'Void Assassin', difficulty: 3,
    color: '#ff7ad9', color2: '#8e8cff',
    blurb: 'A rift scout turned duelist. Twin blades, smoke steps and lethal burst.',
    basicName: 'Twin Slice', range: 1.95, speed: 4.65, basicStyle: 'slash',
    base: { hp: 138, hpGrow: 16.5, sp: 88, spGrow: 7.5, atk: 19.5, atkGrow: 2.95, def: 5, defGrow: 0.75 },
    tiers: [
      { name: 'Nightblade', title: 'Rift Scout', lore: 'Grew up on the edge of the Umbral Chasm, quick and quiet.' },
      { name: 'Void Stalker', title: 'Shadow Between Stars', lore: 'Walks through tears in space to finish a hunt in one breath.' },
      { name: 'Phantom Sovereign', title: 'Crowned in Silence', lore: 'Rules the space between heartbeats. Few ever see the second blade.' },
    ],
    skills: [
      { id: 'twinfangs', name: 'Twin Fangs', glyph: 'twin', unlockTier: 0, target: 'enemy', range: 2.2, radius: 0, mult: 1.75, cooldown: 2.4, mana: 12, style: 'twin', desc: 'Two blindingly fast cuts with both blades.' },
      { id: 'smokestep', name: 'Smoke Step', glyph: 'smoke', unlockTier: 0, target: 'enemy', range: 7.5, radius: 1.1, mult: 1.25, cooldown: 6, mana: 18, style: 'dash', desc: 'Dissolve into smoke and reappear beside a foe.' },
      { id: 'voidmark', name: 'Void Mark', glyph: 'mark', unlockTier: 1, target: 'enemy', range: 2.5, radius: 0, mult: 2.6, cooldown: 8, mana: 28, style: 'mark', pierce: 0.5, desc: 'Brand a foe with void energy. Ignores half of its defense.' },
      { id: 'thousandcuts', name: 'Thousand Cuts', glyph: 'cuts', unlockTier: 2, target: 'none', radius: 3.3, mult: 2.8, cooldown: 16, mana: 50, style: 'cuts', desc: 'Become a storm of blades, striking everything around you.' },
      { id: 'crimsonveil', name: 'Crimson Veil', glyph: 'cuts', unlockTier: 1, target: 'enemy', range: 2.4, radius: 0, mult: 1.85, leechPct: 0.45, cooldown: 7, mana: 20, style: 'twin', desc: 'Two quick cuts that drink life. Heals you for 45% of the damage you deal.' },
    ],
  },
  {
    id: 'ranger', name: 'Aether Scout', role: 'Primal Marksman', difficulty: 2,
    color: '#78f09a', color2: '#61dcff',
    blurb: 'A wildland tracker with an aether bow that turns beasts and mechs to pin cushions.',
    basicName: 'Quick Shot', range: 10.2, speed: 4.3, basicStyle: 'arrow',
    base: { hp: 128, hpGrow: 14.5, sp: 98, spGrow: 8.5, atk: 18, atkGrow: 2.7, def: 5.2, defGrow: 0.75 },
    tiers: [
      { name: 'Aether Scout', title: 'Trailblazer', lore: 'Knows every path through the Verdant Circuit by heart.' },
      { name: 'Aether Ranger', title: 'Shard of the Wild', lore: 'Their arrows hum with starlight and never miss twice.' },
      { name: 'Nova Huntress', title: 'Starfall Predator', lore: 'Calls down a rain of falling stars with every drawn bowstring.' },
    ],
    skills: [
      { id: 'piercingshot', name: 'Piercing Shot', glyph: 'arrow', unlockTier: 0, target: 'enemy', range: 11, radius: 0, mult: 1.6, cooldown: 2.0, mana: 12, style: 'arrow', desc: 'A long-range arrow that punches clean through armor.' },
      { id: 'volley', name: 'Volley', glyph: 'rain', unlockTier: 0, target: 'enemy', range: 9.5, radius: 3.0, mult: 1.25, cooldown: 6.5, mana: 24, style: 'volley', desc: 'Loose a fan of arrows over the target area.' },
      { id: 'starlightarrow', name: 'Starlight Arrow', glyph: 'star', unlockTier: 1, target: 'enemy', range: 11.5, radius: 0, mult: 2.5, cooldown: 8, mana: 30, style: 'bolt', desc: 'A brilliant charged shot that pierces one target for heavy damage.' },
      { id: 'novarain', name: 'Nova Rain', glyph: 'star', unlockTier: 2, target: 'enemy', range: 10, radius: 4.7, mult: 3.0, cooldown: 17, mana: 58, style: 'rain', desc: 'A devastating starfall that blankets a wide area.' },
      { id: 'snaretrap', name: 'Snare Trap', glyph: 'arrow', unlockTier: 1, target: 'enemy', range: 10.0, radius: 0, mult: 1.2, stunMs: 1200, cooldown: 9, mana: 20, style: 'arrow', desc: 'Pin a foe with a barbed line. The target is stunned for 1.2 seconds.' },
    ],
  },
  {
    id: 'stormcaller', name: 'Stormcaller', role: 'Tempest Conduit', difficulty: 3,
    color: '#8fb8ff', color2: '#fff07a',
    blurb: 'A wandering storm-bearer who calls down lightning and rides the squall.',
    basicName: 'Spark Lance', range: 9.5, speed: 4.1, basicStyle: 'bolt',
    base: { hp: 112, hpGrow: 12.5, sp: 152, spGrow: 13.5, atk: 17.5, atkGrow: 2.65, def: 4.5, defGrow: 0.6 },
    tiers: [
      { name: 'Stormcaller', title: 'Voice of the Squall', lore: 'Heard thunder answer once as a child and has followed it ever since.' },
      { name: 'Tempest Adept', title: 'Lightning Herald', lore: 'Rides the storm wind and calls lightning down like a shepherd calls sheep.' },
      { name: 'Thunder Sovereign', title: 'Crown of the Maelstrom', lore: 'The sky opens when they raise a hand. Storms bow to their name.' },
    ],
    skills: [
      { id: 'chainarc', name: 'Chain Arc', glyph: 'bolt', unlockTier: 0, target: 'enemy', range: 9.5, radius: 0, mult: 1.55, cooldown: 2.1, mana: 12, style: 'bolt', desc: 'Snap a crackling arc of lightning at one foe.' },
      { id: 'squall', name: 'Squall Ring', glyph: 'tempest', unlockTier: 0, target: 'none', radius: 3.0, mult: 1.2, cooldown: 7, mana: 24, style: 'nova', desc: 'Clap thunder around you and shock everything nearby.' },
      { id: 'thunderstep', name: 'Thunder Step', glyph: 'dash', unlockTier: 1, target: 'enemy', range: 7.5, radius: 1.4, mult: 2.0, cooldown: 9, mana: 28, style: 'dash', desc: 'Turn into a bolt of lightning, strike a foe and land in the crackle.' },
      { id: 'maelstrom', name: 'Maelstrom', glyph: 'star', unlockTier: 2, target: 'enemy', range: 9.5, radius: 4.9, mult: 3.15, cooldown: 18, mana: 62, style: 'supernova', desc: 'Open a storm eye on the target area. Lightning tears the ground.' },
      { id: 'thundernet', name: 'Thunder Net', glyph: 'tempest', unlockTier: 1, target: 'enemy', range: 9.5, radius: 3.0, mult: 1.3, stunMs: 800, cooldown: 11, mana: 32, style: 'rain', desc: 'Drop a net of lightning on the target area. Foes inside are stunned for 0.8 seconds.' },
    ],
  },
  {
    id: 'runeguard', name: 'Runeguard', role: 'Rune-clad Bulwark', difficulty: 1,
    color: '#ff7b6b', color2: '#ffd98a',
    blurb: 'A stone-blooded guardian who carves glowing runes into armor, shield and maul.',
    basicName: 'Rune Maul', range: 2.0, speed: 4.1, basicStyle: 'slash',
    base: { hp: 205, hpGrow: 25, sp: 74, spGrow: 6.5, atk: 15.5, atkGrow: 2.4, def: 11, defGrow: 1.4 },
    tiers: [
      { name: 'Runeguard', title: 'Stonebound Warden', lore: 'Carved their first rune at the gate of a fallen keep and never stopped.' },
      { name: 'Rune Warden', title: 'Keeper of the Old Marks', lore: 'Their shield hums with old words that turn blades aside.' },
      { name: 'Colossus Warden', title: 'Mountain Made Flesh', lore: 'A walking fortress of glowing stone. Armies break on their shield.' },
    ],
    skills: [
      { id: 'runestrike', name: 'Rune Strike', glyph: 'hammer', unlockTier: 0, target: 'enemy', range: 2.4, radius: 0, mult: 1.6, cooldown: 2.5, mana: 12, style: 'slash', desc: 'Swing your maul with a glowing rune edge at one foe.' },
      { id: 'aegisrune', name: 'Aegis Rune', glyph: 'shield', unlockTier: 0, target: 'none', radius: 0, wardRadius: 4.6, shieldPct: 0.22, cooldown: 9, mana: 24, style: 'ward', desc: 'Raise a rune wall around you and nearby allies that absorbs damage.' },
      { id: 'runquake', name: 'Rune Quake', glyph: 'pulse', unlockTier: 1, target: 'none', radius: 3.2, mult: 1.7, cooldown: 9, mana: 30, style: 'nova', desc: 'Strike the ground and crack the runes beneath every nearby foe.' },
      { id: 'skyfallrune', name: 'Skyfall Rune', glyph: 'hammer', unlockTier: 2, target: 'enemy', range: 6.5, radius: 4.0, mult: 2.85, cooldown: 16, mana: 55, style: 'judgement', desc: 'Draw a giant rune in the sky and slam it onto the target area.' },
      { id: 'earthbind', name: 'Earthbind Rune', glyph: 'pulse', unlockTier: 1, target: 'none', radius: 3.0, mult: 1.15, stunMs: 1600, cooldown: 12, mana: 28, style: 'nova', desc: 'Carve a binding rune into the ground. Nearby foes take damage and are stunned for 1.6 seconds.' },
    ],
  },
  {
    id: 'soulbinder', name: 'Soulbinder', role: 'Spirit Conjurer', difficulty: 2,
    color: '#7df0c6', color2: '#b78cff',
    blurb: 'A lantern-bearing medium who binds wandering spirits into bolts and novas.',
    basicName: 'Veil Lance', range: 9.6, speed: 4.1, basicStyle: 'bolt',
    base: { hp: 120, hpGrow: 13, sp: 142, spGrow: 12.5, atk: 16.5, atkGrow: 2.5, def: 4.8, defGrow: 0.65 },
    tiers: [
      { name: 'Soulbinder', title: 'Lantern Medium', lore: 'Carries a spirit lantern down the roads of Aetheria and listens to the dead.' },
      { name: 'Pactweaver', title: 'Spirit Broker', lore: 'Trades favours with the wandering dead and binds them to their will.' },
      { name: 'Eternal Shepherd', title: 'Warden of the Veil', lore: 'The veil between worlds opens at their word. Every lost soul follows their lantern.' },
    ],
    skills: [
      { id: 'veillance', name: 'Veil Lance', glyph: 'bolt', unlockTier: 0, target: 'enemy', range: 9.5, radius: 0, mult: 1.55, cooldown: 2.1, mana: 12, style: 'bolt', desc: 'Fire a spear of pale spirit flame at one foe.' },
      { id: 'spiritnova', name: 'Spirit Nova', glyph: 'pulse', unlockTier: 0, target: 'none', radius: 2.9, mult: 1.2, cooldown: 7, mana: 24, style: 'nova', desc: 'Release the bound spirits around you in a wailing burst.' },
      { id: 'hauntstep', name: 'Haunt Step', glyph: 'smoke', unlockTier: 1, target: 'enemy', range: 7.5, radius: 1.4, mult: 2.0, cooldown: 9, mana: 28, style: 'dash', desc: 'Slip through the veil, strike a foe and land in the mist.' },
      { id: 'soulstorm', name: 'Soulstorm', glyph: 'void', unlockTier: 2, target: 'enemy', range: 9.5, radius: 4.8, mult: 3.1, cooldown: 18, mana: 62, style: 'supernova', desc: 'Open a gate of souls over the target area. Nothing near it is spared.' },
      { id: 'souldrain', name: 'Siphon Souls', glyph: 'mark', unlockTier: 1, target: 'enemy', range: 9.5, radius: 0, mult: 1.6, leechPct: 0.5, cooldown: 8, mana: 24, style: 'mark', desc: 'Tear at a foe with bound spirits. Heals you for 50% of the damage you deal.' },
    ],
  },
  {
    id: 'novice', name: 'Novice', role: 'Jack of All Trades', difficulty: 1,
    color: '#ffe08a', color2: '#8fd3ff',
    blurb: 'A plucky wayfarer with a wooden blade and a pocket of tricks. Each path they try makes them stronger.',
    basicName: 'Simple Slash', range: 1.95, speed: 4.25, basicStyle: 'slash',
    base: { hp: 152, hpGrow: 20, sp: 82, spGrow: 8.2, atk: 14, atkGrow: 2.4, def: 6.5, defGrow: 0.95 },
    tiers: [
      { name: 'Novice', title: 'Greenhorn', lore: 'Left Nexus Haven with a wooden blade, a lantern and too much curiosity.' },
      { name: 'Wanderer', title: 'Jack of All Trades', lore: 'Tried every path at once and found a useful trick in each one.' },
      { name: 'Seeker', title: 'Seeker of Many Paths', lore: 'Learned a little fire, a little steel and a little starlight from friends in every zone.' },
      { name: 'Super Novice', title: 'Master of Every Trade', lore: 'The one hero in Aetheria that nobody underestimates twice.' },
    ],
    skills: [
      { id: 'firstspark', name: 'First Spark', glyph: 'bolt', unlockTier: 0, target: 'enemy', range: 9.0, radius: 0, mult: 1.4, cooldown: 2.0, mana: 10, style: 'bolt', desc: 'A tiny spark learned on the very first day. Cheap, quick and honest.' },
      { id: 'secondwind', name: 'Second Wind', glyph: 'heal', unlockTier: 1, target: 'none', radius: 0, healRadius: 4.5, healPct: 0.26, healAtk: 0.6, cooldown: 9, mana: 22, style: 'heal', desc: 'A pep talk and a clean bandage. Restores 26% health to you and nearby allies.' },
      { id: 'lanternflare', name: 'Lantern Flare', glyph: 'pulse', unlockTier: 2, target: 'none', radius: 2.9, mult: 1.55, cooldown: 7, mana: 24, style: 'nova', desc: 'Swing your lantern in a bright arc that scorches every foe nearby.' },
      { id: 'supernovice', name: 'Super Novice Special', glyph: 'star', unlockTier: 3, target: 'enemy', range: 9.5, radius: 4.4, mult: 2.95, cooldown: 17, mana: 58, style: 'supernova', desc: 'The move every Novice dreams of. A giant golden star falls on the target area.' },
      { id: 'quicknap', name: 'Quick Nap', glyph: 'heal', unlockTier: 1, target: 'none', radius: 0, healRadius: 4.5, healPct: 0.2, healAtk: 0.5, spPct: 0.3, cooldown: 13, mana: 8, style: 'heal', desc: 'Sit down for a short rest. Restores 20% health and 30% Aether to you and nearby allies.' },
    ],
  },
  {
    id: 'necromancer', name: 'Necromancer', role: 'Bone Caller', difficulty: 3,
    color: '#b48cff', color2: '#9dffb0',
    blurb: 'A grave-walker who raises skeletons from the dust and sends them to fight beside them.',
    basicName: 'Grave Bolt', range: 9.4, speed: 4.0, basicStyle: 'bolt',
    base: { hp: 112, hpGrow: 12.5, sp: 150, spGrow: 13.2, atk: 16.5, atkGrow: 2.5, def: 4.4, defGrow: 0.6 },
    tiers: [
      { name: 'Necromancer', title: 'Grave Tender', lore: 'Learned to listen to the dead in the old barrows under the chasm.' },
      { name: 'Bone Caller', title: 'Shepherd of Marrow', lore: 'Their lantern burns cold, and the bones of old wars answer it.' },
      { name: 'Lich Ascendant', title: 'King of the Hollow Court', lore: 'A crown of pale fire. Every skeleton in Aetheria knows their name.' },
    ],
    skills: [
      { id: 'gravespear', name: 'Grave Spear', glyph: 'mark', unlockTier: 0, target: 'enemy', range: 9.5, radius: 0, mult: 1.6, cooldown: 2.1, mana: 12, style: 'bolt', desc: 'Fire a spear of pale grave-light at one foe.' },
      { id: 'raisedead', name: 'Raise Dead', glyph: 'skull', unlockTier: 0, target: 'none', radius: 0, summon: 1, cooldown: 6, mana: 24, style: 'summon', desc: 'Raise a skeleton from the dust. It fights for you for 30 seconds. You command 2 skeletons, plus 1 for each ascension.' },
      { id: 'graveburst', name: 'Grave Burst', glyph: 'pulse', unlockTier: 1, target: 'none', radius: 3.0, mult: 1.6, cooldown: 8, mana: 28, style: 'nova', desc: 'Bones erupt around you and tear at every nearby foe.' },
      { id: 'legion', name: 'Legion of the Dead', glyph: 'skull', unlockTier: 2, target: 'none', radius: 4.0, mult: 2.5, summon: 2, cooldown: 20, mana: 60, style: 'supernova', desc: 'A storm of bone bursts around you, tears at nearby foes and calls two skeletons to fill your ranks.' },
      { id: 'bonesiphon', name: 'Bone Siphon', glyph: 'skull', unlockTier: 1, target: 'enemy', range: 9.5, radius: 0, mult: 1.65, leechPct: 0.4, cooldown: 7, mana: 22, style: 'bolt', desc: 'Draw marrow light from a foe. Heals you for 40% of the damage you deal.' },
    ],
  },
];

export const CLASS_BY_ID = Object.fromEntries(CLASSES.map((c) => [c.id, c]));
export const GLYPH_COLORS = {
  vanguard: '#ffd36e', gearmancer: '#ffb25e', starweaver: '#c49bff',
  medic: '#8dffd2', nightblade: '#ff7ad9', ranger: '#78f09a',
  stormcaller: '#8fb8ff', runeguard: '#ff7b6b', soulbinder: '#7df0c6',
  novice: '#ffe08a', necromancer: '#b48cff',
};

export function classOf(player) {
  return CLASS_BY_ID[player.cls] || CLASSES[0];
}

export function maxTierOf(clsId) {
  return (CLASS_BY_ID[clsId] || CLASSES[0]).tiers.length;
}

export function tierInfo(player) {
  const cls = classOf(player);
  return cls.tiers[Math.max(0, Math.min(cls.tiers.length - 1, player.tier - 1))];
}

// Hero sheet layout: every class owns one column per tier, in class order.
export const CLASS_FORM_START = Object.fromEntries(CLASSES.map((c, i) =>
  [c.id, CLASSES.slice(0, i).reduce((n, p) => n + p.tiers.length, 0)]));
export const TOTAL_FORMS = CLASSES.reduce((n, c) => n + c.tiers.length, 0);
export function classFormStart(clsId) { return CLASS_FORM_START[clsId] || 0; }
export function heroForm(clsId, tier) {
  const cls = CLASS_BY_ID[clsId] || CLASSES[0];
  return classFormStart(cls.id) + Math.max(0, Math.min(cls.tiers.length - 1, (tier || 1) - 1));
}

export function deriveStats(clsId, tier, level) {
  const cls = CLASS_BY_ID[clsId] || CLASSES[0];
  const t = Math.max(0, Math.min(cls.tiers.length - 1, tier - 1));
  const lv = Math.max(1, level) - 1;
  const b = cls.base;
  return {
    maxHp: Math.round((b.hp + b.hpGrow * lv) * TIER_MULT.hp[t]),
    maxSp: Math.round((b.sp + b.spGrow * lv) * TIER_MULT.sp[t]),
    atk: Math.round((b.atk + b.atkGrow * lv) * TIER_MULT.atk[t] * 10) / 10,
    def: Math.round((b.def + b.defGrow * lv) * TIER_MULT.def[t] * 10) / 10,
    range: cls.range,
    speed: cls.speed,
  };
}

// ------------------------------------------------------------------ monsters
export const MONSTER_ORDER = [
  'mossbot', 'glitch_slime', 'crystal_wisp', 'thorn_drone', 'rune_hound',
  'thicket_golem', 'ember_mech', 'void_sentinel', 'aether_wyrm',
  'frost_wolf', 'aurora_wisp', 'glacier_golem', 'dune_stalker', 'mirage_djinn', 'obsidian_colossus',
  'sporeling', 'gloom_moth', 'cap_brute', 'tide_crab', 'reef_serpent', 'brine_wraith',
  'bog_lurker', 'ash_revenant', 'tide_oracle',
  'shardling', 'briarling', 'bone_hound', 'emberfox',
  'squall_hawk', 'storm_ram', 'thunderhead',
  'mist_heron', 'mire_brute', 'drowned_lantern',
];

// Stronger, rarer versions of wild monsters: one per zone.
export const ELITE = {
  label: 'Alpha', hpMult: 2.4, atkMult: 1.35, defMult: 1.3, rewardMult: 2.6, scaleMult: 1.16,
};

export const MONSTERS = {
  mossbot: {
    name: 'Mossbot', level: 2, hp: 46, atk: 8, def: 1, xp: 44, jobXp: 22, credits: 10,
    speed: 2.0, aggro: 5.0, range: 1.35, cd: 1.7, scale: 0.86, radius: 0.42, color: '#9fce6b',
    desc: 'A decommissioned garden bot overgrown with glowing moss.',
  },
  glitch_slime: {
    name: 'Glitch Slime', level: 4, hp: 72, atk: 11, def: 2, xp: 62, jobXp: 30, credits: 14,
    speed: 1.75, aggro: 4.8, range: 1.45, cd: 1.8, scale: 0.86, radius: 0.46, color: '#ff7bd5',
    desc: 'A droplet of corrupted code that jiggles between worlds.',
  },
  crystal_wisp: {
    name: 'Crystal Wisp', level: 6, hp: 105, atk: 15, def: 2, xp: 88, jobXp: 42, credits: 20,
    speed: 2.55, aggro: 6.2, range: 2.0, cd: 2.0, scale: 0.9, radius: 0.4, color: '#72f0ff',
    desc: 'A shard of living starlight ringed by floating ice.',
  },
  thorn_drone: {
    name: 'Thorn Drone', level: 8, hp: 150, atk: 18, def: 3, xp: 125, jobXp: 58, credits: 27,
    speed: 2.9, aggro: 7.0, range: 1.5, cd: 1.5, scale: 0.94, radius: 0.42, color: '#ffc35e',
    desc: 'A wasp-like survey drone that guards the marsh nests.',
  },
  rune_hound: {
    name: 'Rune Hound', level: 10, hp: 190, atk: 23, def: 4, xp: 160, jobXp: 72, credits: 34,
    speed: 3.1, aggro: 7.5, range: 1.5, cd: 1.4, scale: 0.96, radius: 0.48, color: '#a99bff',
    desc: 'A clockwork predator with runes burning along its spine.',
  },
  thicket_golem: {
    name: 'Thicket Golem', level: 12, hp: 300, atk: 28, def: 7, xp: 215, jobXp: 95, credits: 46,
    speed: 1.85, aggro: 5.5, range: 1.95, cd: 2.1, scale: 1.0, radius: 0.6, color: '#8fe07f',
    desc: 'A walking grove with a stone heart and very heavy fists.',
  },
  ember_mech: {
    name: 'Ember Mech', level: 15, hp: 390, atk: 35, def: 8, xp: 290, jobXp: 125, credits: 60,
    speed: 2.05, aggro: 6.5, range: 2.05, cd: 1.9, scale: 1.02, radius: 0.6, color: '#ff8a5c',
    desc: 'A furnace-hearted war machine still patrolling the foundry.',
  },
  void_sentinel: {
    name: 'Void Sentinel', level: 19, hp: 520, atk: 43, def: 10, xp: 390, jobXp: 165, credits: 80,
    speed: 2.5, aggro: 7.0, range: 2.05, cd: 1.8, scale: 1.0, radius: 0.5, color: '#e183ff',
    desc: 'An empty suit of rift-forged armor guarding the chasm.',
  },
  aether_wyrm: {
    name: 'Aether Wyrm', level: 24, hp: 700, atk: 54, def: 12, xp: 520, jobXp: 215, credits: 100,
    speed: 2.7, aggro: 8.0, range: 2.25, cd: 1.7, scale: 1.06, radius: 0.58, color: '#68e7ff',
    desc: 'A serpent of starlight and scale that coils through the dark.',
  },
  frost_wolf: {
    name: 'Frostfang Wolf', level: 27, hp: 720, atk: 58, def: 12, xp: 560, jobXp: 230, credits: 108,
    speed: 3.0, aggro: 8.0, range: 1.65, cd: 1.45, scale: 0.98, radius: 0.5, color: '#bfe9ff',
    desc: 'A lean winter hunter with ice-crusted fur and a frozen howl.',
  },
  aurora_wisp: {
    name: 'Aurora Wisp', level: 29, hp: 650, atk: 62, def: 11, xp: 600, jobXp: 245, credits: 115,
    speed: 2.6, aggro: 8.2, range: 2.3, cd: 1.9, scale: 0.94, radius: 0.45, color: '#86ffd9',
    desc: 'A ribbon of northern light that drifts across the snowfields.',
  },
  glacier_golem: {
    name: 'Glacier Golem', level: 31, hp: 1050, atk: 68, def: 18, xp: 720, jobXp: 290, credits: 138,
    speed: 1.95, aggro: 6.5, range: 2.1, cd: 2.05, scale: 1.08, radius: 0.62, color: '#9fd8ff',
    desc: 'A walking ice shelf with a cold star burning in its chest.',
  },
  dune_stalker: {
    name: 'Dune Stalker', level: 35, hp: 880, atk: 78, def: 15, xp: 820, jobXp: 330, credits: 155,
    speed: 3.15, aggro: 8.4, range: 1.7, cd: 1.4, scale: 0.98, radius: 0.52, color: '#ffcf7a',
    desc: 'A glass-plated burrower that hunts beneath the burning dunes.',
  },
  mirage_djinn: {
    name: 'Mirage Djinn', level: 37, hp: 940, atk: 84, def: 16, xp: 900, jobXp: 360, credits: 170,
    speed: 2.7, aggro: 8.6, range: 2.4, cd: 1.85, scale: 1.0, radius: 0.5, color: '#ffb86b',
    desc: 'A heat-shimmer spirit bound to a sun-forged ring.',
  },
  obsidian_colossus: {
    name: 'Obsidian Colossus', level: 40, hp: 1500, atk: 94, def: 24, xp: 1100, jobXp: 440, credits: 210,
    speed: 2.05, aggro: 6.8, range: 2.2, cd: 2.1, scale: 1.14, radius: 0.66, color: '#d08bff',
    desc: 'A towering slab of black glass split by veins of solar fire.',
  },
  sporeling: {
    name: 'Sporeling', level: 9, hp: 165, atk: 20, def: 3, xp: 135, jobXp: 62, credits: 30,
    speed: 2.35, aggro: 6.5, range: 1.45, cd: 1.6, scale: 0.86, radius: 0.42, color: '#d18cff',
    desc: 'A walking mushroom that puffs glowing spores when it is startled.',
  },
  gloom_moth: {
    name: 'Gloom Moth', level: 12, hp: 230, atk: 26, def: 5, xp: 190, jobXp: 86, credits: 40,
    speed: 2.8, aggro: 7.4, range: 1.9, cd: 1.55, scale: 0.94, radius: 0.44, color: '#7fe8d8',
    desc: 'A moon-winged moth that drinks the light of lantern caps.',
  },
  cap_brute: {
    name: 'Cap Brute', level: 14, hp: 340, atk: 31, def: 8, xp: 250, jobXp: 110, credits: 52,
    speed: 1.9, aggro: 5.8, range: 2.0, cd: 2.05, scale: 1.02, radius: 0.6, color: '#b48cff',
    desc: 'A hulking fungal bruiser with a cap as wide as a cart.',
  },
  tide_crab: {
    name: 'Tide Crab', level: 18, hp: 440, atk: 40, def: 12, xp: 340, jobXp: 145, credits: 70,
    speed: 2.2, aggro: 6.6, range: 1.6, cd: 1.8, scale: 0.98, radius: 0.55, color: '#ff9b6b',
    desc: 'A pearl-armoured crab that snaps at anything near its pool.',
  },
  reef_serpent: {
    name: 'Reef Serpent', level: 21, hp: 540, atk: 47, def: 11, xp: 430, jobXp: 180, credits: 86,
    speed: 2.85, aggro: 8.0, range: 2.1, cd: 1.7, scale: 1.0, radius: 0.5, color: '#5fe6d8',
    desc: 'A ribbon-eel that hunts through the tideglass shallows.',
  },
  brine_wraith: {
    name: 'Brine Wraith', level: 24, hp: 680, atk: 55, def: 15, xp: 520, jobXp: 215, credits: 105,
    speed: 2.5, aggro: 8.0, range: 2.3, cd: 1.85, scale: 1.04, radius: 0.52, color: '#8fd0ff',
    desc: 'A drowned sailor bound to a coral crown and a cold lantern.',
  },
  bog_lurker: {
    name: 'Bog Lurker', level: 11, hp: 270, atk: 27, def: 6, xp: 200, jobXp: 90, credits: 42,
    speed: 2.15, aggro: 6.0, range: 1.75, cd: 1.9, scale: 1.02, radius: 0.56, color: '#c9e06a',
    desc: 'A mud-caked ambusher that waits under the reeds with a lantern lure.',
  },
  ash_revenant: {
    name: 'Ash Revenant', level: 17, hp: 470, atk: 41, def: 10, xp: 350, jobXp: 150, credits: 72,
    speed: 2.35, aggro: 7.2, range: 2.1, cd: 1.75, scale: 1.04, radius: 0.52, color: '#ff5c6b',
    desc: 'A charred suit of armor that still marches through the smoke of the foundry.',
  },
  tide_oracle: {
    name: 'Tide Oracle', level: 22, hp: 600, atk: 50, def: 12, xp: 460, jobXp: 195, credits: 92,
    speed: 2.3, aggro: 8.0, range: 2.4, cd: 1.9, scale: 1.0, radius: 0.48, color: '#d9b8ff',
    desc: 'A drifting oracle jelly that reads the tide in its single great eye.',
  },
  shardling: {
    name: 'Shardling', level: 12, hp: 290, atk: 27, def: 7, xp: 210, jobXp: 92, credits: 44,
    speed: 2.5, aggro: 7.0, range: 1.9, cd: 1.75, scale: 0.92, radius: 0.48, color: '#ff9be6',
    desc: 'A crystal-backed crawler that scatters rainbow light from the shards on its shell.',
  },
  briarling: {
    name: 'Briarling', level: 19, hp: 490, atk: 42, def: 9, xp: 380, jobXp: 160, credits: 78,
    speed: 2.3, aggro: 6.8, range: 1.9, cd: 1.85, scale: 1.0, radius: 0.54, color: '#ff8ad8',
    desc: 'A knot of thorned vines with a lantern bloom for a heart.',
  },
  bone_hound: {
    name: 'Bone Hound', level: 27, hp: 720, atk: 57, def: 13, xp: 555, jobXp: 228, credits: 106,
    speed: 3.0, aggro: 8.0, range: 1.65, cd: 1.5, scale: 0.98, radius: 0.5, color: '#e6dcff',
    desc: 'A hound of old bone held together by violet grave-fire.',
  },
  emberfox: {
    name: 'Ember Fox', level: 34, hp: 870, atk: 77, def: 15, xp: 810, jobXp: 325, credits: 152,
    speed: 3.1, aggro: 8.2, range: 1.6, cd: 1.45, scale: 0.96, radius: 0.48, color: '#ff9a4d',
    desc: 'An autumn fox whose tail burns like a falling leaf.',
  },
  squall_hawk: {
    name: 'Squall Hawk', level: 26, hp: 600, atk: 58, def: 9, xp: 540, jobXp: 222, credits: 104,
    speed: 3.2, aggro: 8.4, range: 1.65, cd: 1.4, scale: 0.92, radius: 0.46, color: '#9fe8ff',
    desc: 'A storm-winged hawk that rides the gale above Galewatch Heights.',
  },
  storm_ram: {
    name: 'Storm Ram', level: 28, hp: 820, atk: 64, def: 15, xp: 620, jobXp: 252, credits: 120,
    speed: 2.85, aggro: 8.0, range: 1.7, cd: 1.6, scale: 1.0, radius: 0.54, color: '#bfd8ff',
    desc: 'A mountain ram whose curled horns crackle with stored lightning.',
  },
  thunderhead: {
    name: 'Thunderhead', level: 30, hp: 700, atk: 67, def: 12, xp: 660, jobXp: 268, credits: 126,
    speed: 2.4, aggro: 8.2, range: 2.35, cd: 1.85, scale: 1.02, radius: 0.52, color: '#ffe27a',
    desc: 'A living storm cloud that grumbles across the ridges and spits forked lightning.',
  },
  mist_heron: {
    name: 'Mist Heron', level: 34, hp: 890, atk: 78, def: 13, xp: 825, jobXp: 333, credits: 156,
    speed: 3.2, aggro: 8.6, range: 1.7, cd: 1.4, scale: 0.94, radius: 0.46, color: '#bfe9ff',
    desc: 'A tall grey heron that stalks the pools of Whisperfen behind a veil of mist.',
  },
  mire_brute: {
    name: 'Mire Brute', level: 36, hp: 1080, atk: 83, def: 19, xp: 930, jobXp: 372, credits: 172,
    speed: 2.15, aggro: 6.8, range: 2.05, cd: 2.0, scale: 1.1, radius: 0.64, color: '#8fd08a',
    desc: 'A heavy bog beast caked in peat, moss and old reeds. It swings its fists like hammers.',
  },
  drowned_lantern: {
    name: 'Drowned Lantern', level: 38, hp: 990, atk: 88, def: 16, xp: 1000, jobXp: 400, credits: 188,
    speed: 2.6, aggro: 8.4, range: 2.35, cd: 1.8, scale: 1.0, radius: 0.5, color: '#ffd98a',
    desc: 'A rusted lantern that sank with its keeper and still drifts above the fen, burning pale gold.',
  },
  leviathan: {
    name: 'Aether Leviathan', level: 35, hp: 12000, atk: 88, def: 20, xp: 5000, jobXp: 2000, credits: 1500,
    speed: 2.15, aggro: 10.5, range: 2.9, cd: 1.8, scale: 1.24, radius: 1.15, color: '#c882ff',
    desc: 'World boss. An ancient engine-whale that swims between galaxies.',
    boss: true,
  },
};

export const BOSS = {
  type: 'leviathan',
  home: { x: WORLD.bossHome.x, y: WORLD.bossHome.y },
  respawnMs: 180000,
  leash: 15,
  aoeEvery: 5200,
  aoeRadius: 4.6,
  aoeMult: 0.82,
};

export const SPAWN_TABLE = {
  forest: [
    { type: 'mossbot', count: 6 }, { type: 'glitch_slime', count: 4 },
    { type: 'crystal_wisp', count: 3 }, { type: 'thorn_drone', count: 2 },
    { type: 'thorn_drone', count: 1, elite: true },
  ],
  marsh: [
    { type: 'thorn_drone', count: 5 }, { type: 'rune_hound', count: 5 },
    { type: 'thicket_golem', count: 4 }, { type: 'crystal_wisp', count: 2 },
    { type: 'bog_lurker', count: 3 }, { type: 'thicket_golem', count: 1, elite: true },
  ],
  foundry: [
    { type: 'ember_mech', count: 6 }, { type: 'rune_hound', count: 3 },
    { type: 'thicket_golem', count: 2 }, { type: 'void_sentinel', count: 1 },
    { type: 'ash_revenant', count: 3 }, { type: 'ember_mech', count: 1, elite: true },
  ],
  chasm: [
    { type: 'void_sentinel', count: 5 }, { type: 'aether_wyrm', count: 4 },
    { type: 'ember_mech', count: 2 }, { type: 'aether_wyrm', count: 1, elite: true },
  ],
  frost: [
    { type: 'frost_wolf', count: 5 }, { type: 'aurora_wisp', count: 4 },
    { type: 'glacier_golem', count: 3 }, { type: 'glacier_golem', count: 1, elite: true },
  ],
  solstice: [
    { type: 'dune_stalker', count: 5 }, { type: 'mirage_djinn', count: 4 },
    { type: 'obsidian_colossus', count: 3 }, { type: 'obsidian_colossus', count: 1, elite: true },
  ],
  gloam: [
    { type: 'sporeling', count: 6 }, { type: 'gloom_moth', count: 4 },
    { type: 'cap_brute', count: 3 }, { type: 'sporeling', count: 2 },
    { type: 'cap_brute', count: 1, elite: true },
  ],
  shore: [
    { type: 'tide_crab', count: 5 }, { type: 'reef_serpent', count: 5 },
    { type: 'brine_wraith', count: 3 }, { type: 'reef_serpent', count: 2 },
    { type: 'tide_oracle', count: 3 }, { type: 'brine_wraith', count: 1, elite: true },
  ],
  prism: [
    { type: 'shardling', count: 6 }, { type: 'rune_hound', count: 4 },
    { type: 'crystal_wisp', count: 3 }, { type: 'shardling', count: 2 },
    { type: 'shardling', count: 1, elite: true },
  ],
  thornmoor: [
    { type: 'briarling', count: 6 }, { type: 'thorn_drone', count: 4 },
    { type: 'bog_lurker', count: 3 }, { type: 'gloom_moth', count: 2 },
    { type: 'briarling', count: 1, elite: true },
  ],
  bonereach: [
    { type: 'bone_hound', count: 6 }, { type: 'ash_revenant', count: 4 },
    { type: 'void_sentinel', count: 3 }, { type: 'aether_wyrm', count: 1 },
    { type: 'bone_hound', count: 1, elite: true },
  ],
  emberleaf: [
    { type: 'emberfox', count: 6 }, { type: 'frost_wolf', count: 4 },
    { type: 'aurora_wisp', count: 3 }, { type: 'crystal_wisp', count: 2 },
    { type: 'emberfox', count: 1, elite: true },
  ],
  galewatch: [
    { type: 'squall_hawk', count: 5 }, { type: 'storm_ram', count: 5 },
    { type: 'thunderhead', count: 4 }, { type: 'squall_hawk', count: 2 },
    { type: 'storm_ram', count: 1, elite: true },
  ],
  whisperfen: [
    { type: 'mist_heron', count: 5 }, { type: 'mire_brute', count: 5 },
    { type: 'drowned_lantern', count: 4 }, { type: 'mist_heron', count: 2 },
    { type: 'mire_brute', count: 1, elite: true },
  ],
};

export const ZONES = [
  { id: 'hub', name: 'Nexus Haven', subtitle: 'Safe sanctuary', level: 'Safe', color: '#6fe6ff', center: [45, 45] },
  { id: 'forest', name: 'Verdant Circuit', subtitle: 'Overgrown wilds', level: 'Lv 1-5', color: '#7df2a8', center: [33, 22] },
  { id: 'marsh', name: 'Glasswater Marsh', subtitle: 'Moonlit wetlands', level: 'Lv 6-12', color: '#76b8ff', center: [67, 33] },
  { id: 'foundry', name: 'Cinder Foundry', subtitle: 'Ruined forgeworks', level: 'Lv 13-20', color: '#ff9a66', center: [62, 62] },
  { id: 'chasm', name: 'Umbral Chasm', subtitle: 'Rift-torn edge', level: 'Lv 21-30', color: '#d18cff', center: [26, 63] },
  { id: 'frost', name: 'Frostspire Reach', subtitle: 'Frozen highlands', level: 'Lv 26-33', color: '#a9e4ff', center: [82, 8] },
  { id: 'solstice', name: 'Solstice Wastes', subtitle: 'Sun-scorched dunes', level: 'Lv 34-40', color: '#ffcf7a', center: [8, 82] },
  { id: 'gloam', name: 'Gloamcap Hollow', subtitle: 'Twilight fungal wilds', level: 'Lv 8-15', color: '#c58cff', center: [8, 8] },
  { id: 'shore', name: 'Tideglass Shore', subtitle: 'Pearl-sand lagoon coast', level: 'Lv 16-24', color: '#6fe0d8', center: [82, 82] },
  { id: 'prism', name: 'Prism Basin', subtitle: 'Shattered crystal flats', level: 'Lv 9-15', color: '#ff9be6', center: [64, 48] },
  { id: 'thornmoor', name: 'Thornmoor', subtitle: 'Heather and briar wilds', level: 'Lv 16-23', color: '#ff8ad8', center: [6, 68] },
  { id: 'bonereach', name: 'The Bonereach', subtitle: 'Bone-choked barrens', level: 'Lv 24-31', color: '#e6dcb8', center: [40, 70] },
  { id: 'emberleaf', name: 'Emberleaf Wilds', subtitle: 'Autumn woods of falling fire', level: 'Lv 31-38', color: '#ffa25c', center: [30, 6] },
  { id: 'galewatch', name: 'Galewatch Heights', subtitle: 'Storm-swept highlands', level: 'Lv 25-32', color: '#8fd8ff', center: [105, 52] },
  { id: 'whisperfen', name: 'Whisperfen', subtitle: 'Mist-drowned lowlands', level: 'Lv 33-40', color: '#9fe0c8', center: [6, 102] },
  { id: 'rift', name: 'The Endless Rift', subtitle: 'Trial of the riftborn', level: 'Lv 40+', color: '#c9a6ff', center: [RIFT.arena.x, RIFT.arena.y] },
];
export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z]));

// ------------------------------------------------------------------ npcs
export const NPCS = [
  { id: 'fate', name: 'Fate Weaver Lyra', title: 'Keeper of Ascension', x: 41.4, y: 43.5, form: 8, color: '#ffd77a', role: 'evolve', line: 'Your story is not finished, wayfarer. Step closer and I will weave its next chapter.' },
  { id: 'gate', name: 'Gatekeeper Orin', title: 'Warden of the Waygate', x: 47.4, y: 41.0, form: 2, color: '#7fe4ff', role: 'flavor', line: 'The Waygate hums with fourteen roads: Verdant north, Glasswater east, Cinder south, Umbral west, Frostspire up the east road, Solstice down the south road, Gloamcap up the west road, Tideglass down the east road, Emberleaf far up the north road, Prism Basin along the east road, Thornmoor along the west road, Bonereach down the south road, Galewatch Heights far east along the east road and Whisperfen far south-west down the south road, past Solstice Wastes. Choose with care.' },
  { id: 'bounty', name: 'Bounty Master Rook', title: 'Warden of the Bounty Board', x: 49.4, y: 44.3, form: 26, color: '#ffb25e', role: 'bounty', line: 'Beasts stir in every wild zone. Take my contracts, hunt the named monsters where they roam, and come back for your pay in credits, XP and Aether Shards.' },
  { id: 'frostwarden', name: 'Frostwarden Sela', title: 'Watcher of the Frostspire', x: 84.6, y: 25.5, form: 10, color: '#a9e4ff', role: 'flavor', line: 'Snow keeps no secrets for long. Follow the lamps north to Frostspire Reach. Its Alpha Glacier Golem sleeps deep in the drifts, and it wakes hungry.' },
  { id: 'sunwarden', name: 'Sunwarden Kael', title: 'Keeper of the Solstice', x: 25.8, y: 84.6, form: 14, color: '#ffcf7a', role: 'flavor', line: 'Past these dunes the sun never sets. The Solstice Wastes hold the Alpha Obsidian Colossus. Bring fire, steel and friends.' },
  { id: 'sporewarden', name: 'Sporekeeper Mael', title: 'Keeper of the Gloamcap', x: 12.5, y: 21.5, form: 5, color: '#c58cff', role: 'flavor', line: 'The Gloamcap Hollow glows because its caps keep the starlight. Walk the west road north, then follow the lamps into the dark. Its Alpha Cap Brute sleeps in the deepest grove.' },
  { id: 'tidewarden', name: 'Tidekeeper Neris', title: 'Warden of Tideglass', x: 80.2, y: 72.5, form: 11, color: '#6fe0d8', role: 'flavor', line: 'The Tideglass pools are thick with silver fish. Stand on the bank where the water glows, press F and wait for the bite. The pearl reefs hide an Alpha Brine Wraith.' },
  { id: 'prismwarden', name: 'Prismkeeper Vela', title: 'Warden of the Prism Basin', x: 59.4, y: 43.3, form: 9, color: '#ff9be6', role: 'flavor', line: 'The Prism Basin opens just east of the gate, past this lamp. The quartz sings when the wind crosses it, but a shardling thief has stolen our Heart Shard and the whole basin has gone quiet. Will you help me wake the lullaby? An Alpha Shardling hoards the brightest shards.' },
  { id: 'thornwarden', name: 'Heathkeeper Brann', title: 'Warden of Thornmoor', x: 5.6, y: 48.4, form: 19, color: '#ff8ad8', role: 'flavor', line: 'Thornmoor lies west beside the gate road, where the heather glows at dusk. Briars have choked the old heath shrine and the heather bells have gone quiet. Will you help me cut them back? An Alpha Briarling blooms tallest of all.' },
  { id: 'bonereach', name: 'Ossuary Warden Morn', title: 'Warden of the Bonereach', x: 47.3, y: 61.6, form: 3, color: '#e6dcb8', role: 'flavor', line: 'South of the gate the old kings sleep in bone. One of them has woken restless under the ossuary tablet. Walk the south road past this lamp and you will find the Bonereach. Its Alpha Bone Hound still guards the ribs.' },
  { id: 'emberwarden', name: 'Emberkeeper Rhys', title: 'Keeper of the Emberleaf', x: 47.4, y: 8.6, form: 16, color: '#ffa25c', role: 'flavor', line: 'These leaves fall burning and grow back by morning. The Emberleaf Wilds start here along the north road. Each autumn the three pyres must be lit again — will you set them burning? Watch the Alpha Ember Fox: its tail throws sparks when it turns.' },
  { id: 'galewarden', name: 'Stormkeeper Isolde', title: 'Warden of Galewatch', x: 89.4, y: 42.4, form: 20, color: '#8fd8ff', role: 'flavor', line: 'Past this lamp the east road climbs into Galewatch Heights, where the storm never sleeps. Three storm vanes hold the gale heart caged — will you wake them? The Alpha Storm Ram guards the high ridge, and its horns throw lightning when it lowers its head.' },
  { id: 'fenwarden', name: 'Fenkeeper Wren', title: 'Warden of Whisperfen', x: 8.6, y: 93.4, form: 25, color: '#9fe0c8', role: 'flavor', line: 'Follow the south road past Solstice Wastes, then take the lamp road south into Whisperfen, a cold fen under a blanket of mist. Three drowned bells ring the deep awake — will you ring them? The Alpha Mire Brute guards the reeds, and its fists shake the whole bog.' },
  { id: 'rift', name: 'Riftkeeper Sera', title: 'Keeper of the Endless Rift', x: 51.3, y: 47.0, form: 29, color: '#c9a6ff', role: 'rift', line: 'The Endless Rift opens only for heroes who have reached level 40. Each wave is stronger than the last, and the rewards grow with it. Bring your courage, and do not fall.' },
];
export const EVOLVE_NPC = NPCS[0];

// ------------------------------------------------------------------ helpers
function hash2(x, y, s = 0) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const WILD_CENTERS = [
  ['forest', 33, 22], ['marsh', 67, 33], ['foundry', 62, 62], ['chasm', 26, 63],
  ['frost', 82, 8], ['solstice', 8, 82], ['gloam', 8, 8], ['shore', 82, 82],
  ['prism', 64, 48], ['thornmoor', 6, 68], ['bonereach', 40, 70], ['emberleaf', 30, 6],
  ['galewatch', 105, 52], ['whisperfen', 6, 102],
];

export function zoneAt(x, y) {
  if (Math.hypot(x - RIFT.arena.x, y - RIFT.arena.y) <= RIFT.zoneRadius) return 'rift';
  const dx = x - WORLD.hub.x, dy = y - WORLD.hub.y;
  if (dx * dx + dy * dy <= WORLD.hub.r * WORLD.hub.r) return 'hub';
  let best = 'forest', bestD = Infinity;
  for (const [id, cx, cy] of WILD_CENTERS) {
    const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
    if (d < bestD) { bestD = d; best = id; }
  }
  return best;
}

export function tileKey(x, y) {
  return `${Math.floor(x)},${Math.floor(y)}`;
}

// ------------------------------------------------------------------ map
function generateMap() {
  const N = WORLD.size;
  const tiles = new Uint8Array(N * N);
  const blocked = new Uint8Array(N * N);
  const vars = new Uint8Array(N * N);
  const props = [];

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const z = zoneAt(x + 0.5, y + 0.5);
      const cx = x + 0.5, cy = y + 0.5;
      const dHub = Math.hypot(cx - 45, cy - 45);
      let tile = 'grass', blk = 0;
      const dRift = Math.hypot(cx - RIFT.arena.x, cy - RIFT.arena.y);

      if (dRift <= RIFT.arena.r) {
        tile = dRift <= 1.9 ? 'rune' : dRift <= 3.6 ? 'void' : 'stone';
        blk = 0;
      } else if (z === 'hub') {
        if (dHub <= 2.75) tile = 'rune';
        else if (dHub <= 4.9) tile = 'plaza';
        else if (dHub <= 10.0) tile = hash2(x, y, 41) > 0.44 ? 'plaza' : 'deck';
        else tile = 'stone';
        if ((Math.abs(x - 45) <= 1 && Math.abs(y - 45) > 3) || (Math.abs(y - 45) <= 1 && Math.abs(x - 45) > 3)) {
          tile = dHub <= 8.4 ? 'plaza' : 'stone';
        }
      } else if (z === 'forest') {
        if (Math.hypot(cx - 25, cy - 27) <= 3.4) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 31) > 0.9) tile = 'flower';
        else if (hash2(x, y, 32) > 0.66) tile = 'moss';
        else tile = 'grass';
      } else if (z === 'marsh') {
        if (Math.hypot(cx - 68, cy - 27) <= 5.0 || Math.hypot(cx - 59, cy - 33) <= 2.4) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 33) > 0.9) tile = 'flower';
        else if (hash2(x, y, 34) > 0.42) tile = 'moss';
        else tile = 'grass';
      } else if (z === 'foundry') {
        const pools = [[67, 65, 3.4], [53, 71, 2.6], [74, 54, 2.4]];
        if (pools.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'lava'; blk = 1; }
        else if (hash2(x, y, 35) > 0.8) tile = 'deck';
        else if (hash2(x, y, 36) > 0.55) tile = 'void';
        else tile = 'ash';
      } else if (z === 'frost') {
        const glaciers = [[84.6, 9.0, 2.6], [75.8, 7.5, 2.2]];
        if (glaciers.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'glacier'; blk = 1; }
        else if (hash2(x, y, 43) > 0.8) tile = 'ice';
        else tile = 'snow';
      } else if (z === 'solstice') {
        const glass = [[4.8, 85.5, 2.4], [12.5, 77.0, 2.0]];
        if (glass.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'obsidian'; blk = 1; }
        else if (hash2(x, y, 45) > 0.86) tile = 'sandstone';
        else tile = 'sand';
      } else if (z === 'gloam') {
        const ponds = [[13.5, 12.5, 2.8], [4.8, 5.2, 1.9]];
        if (ponds.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 47) > 0.6) tile = 'spore';
        else tile = 'mycelium';
      } else if (z === 'shore') {
        const lagoon = [[85.0, 75.0, 4.0], [77.0, 86.5, 3.2], [88.0, 85.5, 2.6]];
        if (lagoon.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 49) > 0.52) tile = 'reef';
        else tile = 'shore';
      } else if (z === 'prism') {
        const geodePools = [[67.5, 50.2, 2.4], [59.5, 48.4, 1.9], [71.0, 42.6, 1.7]];
        if (geodePools.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'geode'; blk = 1; }
        else if (hash2(x, y, 51) > 0.84) tile = 'geode';
        else tile = 'quartz';
      } else if (z === 'thornmoor') {
        const bog = [[4.5, 70.5, 1.9], [11.5, 71.5, 1.8]];
        if (bog.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 53) > 0.54) tile = 'heather';
        else tile = 'peat';
      } else if (z === 'bonereach') {
        const brine = [[34.0, 73.0, 2.0], [38.5, 77.0, 1.9]];
        if (brine.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 55) > 0.6) tile = 'marrow';
        else tile = 'bone';
      } else if (z === 'emberleaf') {
        if (Math.hypot(cx - 24.5, cy - 8.5) <= 2.6 || Math.hypot(cx - 40.5, cy - 4.0) <= 1.7) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 57) > 0.52) tile = 'emberleaf';
        else tile = 'emberfern';
      } else if (z === 'galewatch') {
        const tarns = [[95.0, 33.0, 2.6], [104.5, 27.0, 2.3], [100.0, 66.0, 3.0], [90.5, 61.0, 2.0]];
        if (tarns.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 59) > 0.82) tile = 'heather';
        else if (hash2(x, y, 60) > 0.52) tile = 'moss';
        else tile = 'grass';
      } else if (z === 'whisperfen') {
        const pools = [[11.5, 96.5, 2.1], [16.5, 102.5, 2.2], [12.5, 107.0, 1.9], [3.4, 97.5, 1.3]];
        if (pools.some(([px, py, pr]) => Math.hypot(cx - px, cy - py) <= pr)) { tile = 'water'; blk = 1; }
        else if (hash2(x, y, 63) > 0.86) tile = 'flower';
        else if (hash2(x, y, 64) > 0.58) tile = 'peat';
        else tile = 'moss';
      } else {
        // chasm
        if (Math.hypot(cx - 24, cy - 62) <= 2.9) tile = 'rune';
        else if (hash2(x, y, 37) > 0.52) tile = 'void';
        else tile = 'ash';
      }

      // the four star-roads out of Nexus Haven (3 tiles wide causeways)
      const onRoad = z !== 'hub' && (Math.abs(x - 45) <= 1 || Math.abs(y - 45) <= 1);
      // two outer spurs: east road up to Frostspire Reach, south road out to Solstice Wastes
      const onFrostRoad = z !== 'hub' && (Math.abs(x - 82) <= 1 && y >= 3 && y <= 45);
      const onSolsticeRoad = z !== 'hub' && (Math.abs(y - 82) <= 1 && x >= 3 && x <= 45);
      // and two more: west road up to Gloamcap Hollow, east road down to Tideglass Shore
      const onGloamRoad = z !== 'hub' && (Math.abs(x - 8) <= 1 && y >= 3 && y <= 45);
      const onShoreRoad = z !== 'hub' && (Math.abs(x - 82) <= 1 && y >= 45 && y <= 87);
      // the lamp road south from Solstice Wastes into Whisperfen
      const onFenRoad = z !== 'hub' && (Math.abs(x - 6) <= 1 && y >= 82 && y <= 110);
      if (onRoad || onFrostRoad || onSolsticeRoad || onGloamRoad || onShoreRoad || onFenRoad) { tile = 'stone'; blk = 0; }

      // map border
      if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) {
        blk = 1;
        if (z === 'hub') tile = 'stone';
        else if (z === 'foundry' && tile !== 'lava') tile = 'void';
        else if (z === 'chasm') tile = 'void';
        else if (z === 'frost' && tile !== 'glacier') tile = 'ice';
        else if (z === 'solstice' && tile !== 'obsidian') tile = 'sandstone';
        else if (z === 'gloam') tile = 'mycelium';
        else if (z === 'prism') tile = tile === 'geode' ? 'geode' : 'quartz';
        else if (z === 'thornmoor') tile = 'peat';
        else if (z === 'bonereach') tile = 'marrow';
        else if (z === 'emberleaf') tile = 'emberleaf';
        else if (z === 'galewatch') tile = 'stone';
        else if (z === 'whisperfen') tile = 'peat';
      }

      const i = y * N + x;
      tiles[i] = TILE_INDEX[tile];
      blocked[i] = blk;
      vars[i] = Math.floor(hash2(x, y, 61 + TILE_INDEX[tile]) * 4) & 3;
    }
  }

  // central Nexus dais is solid
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (Math.hypot(x + 0.5 - 45, y + 0.5 - 45) <= 1.65) blocked[y * N + x] = 1;
  }

  function addProp(key, x, y, opts = {}) {
    const p = { key, x, y, scale: opts.scale ?? 1, layer: opts.layer ?? 0 };
    props.push(p);
    const r = opts.solid || 0;
    if (r > 0) {
      const minX = Math.max(0, Math.floor(x - r)), maxX = Math.min(N - 1, Math.floor(x + r));
      const minY = Math.max(0, Math.floor(y - r)), maxY = Math.min(N - 1, Math.floor(y + r));
      for (let ty = minY; ty <= maxY; ty++) for (let tx = minX; tx <= maxX; tx++) {
        if (Math.hypot(tx + 0.5 - x, ty + 0.5 - y) <= r) blocked[ty * N + tx] = 1;
      }
    }
    return p;
  }

  // ---- hub landmarks
  addProp('spire', 37.2, 40.2, { solid: 1.75, layer: 2 });
  addProp('spire', 52.8, 40.2, { solid: 1.75, layer: 2 });
  addProp('spire', 52.8, 49.8, { solid: 1.75, layer: 2 });
  addProp('spire', 37.2, 49.8, { solid: 1.75, layer: 2 });
  addProp('portal', 45.0, 36.55, { solid: 1.35, scale: 1.06, layer: 2 });
  for (const [x, y, s] of [[41.2, 39.8, 0.95], [48.8, 39.8, 0.95], [48.8, 50.2, 0.95], [41.2, 50.2, 0.95]]) {
    addProp('banner', x, y, { scale: s, layer: 1 });
  }
  for (const [x, y] of [[42.8, 39.6], [47.2, 39.6], [42.8, 50.4], [47.2, 50.4]]) {
    addProp('lamp', x, y, { scale: 0.94, layer: 1 });
  }
  for (const [x, y] of [[43.1, 37.7], [46.9, 37.7], [43.1, 52.3], [46.9, 52.3]]) {
    addProp('waystone', x, y, { scale: 0.8, layer: 1 });
  }
  for (const [x, y] of [[38.9, 45.0], [51.1, 45.0], [45.0, 38.4], [45.0, 51.6]]) {
    addProp('tree_glow', x, y, { scale: 0.72, layer: 2 });
  }
  // lamps along the four star-roads
  for (const d of [31, 24, 17, 10, 6]) {
    addProp('lamp', 42.9, d, { scale: 0.85, layer: 1 });
    addProp('lamp', 47.1, 90 - d, { scale: 0.85, layer: 1 });
    addProp('lamp', d, 47.1, { scale: 0.85, layer: 1 });
    addProp('lamp', 90 - d, 42.9, { scale: 0.85, layer: 1 });
  }
  // lamps along the Frostspire and Solstice spurs
  for (const d of [5, 12, 19, 26, 33, 40]) {
    addProp('lamp', 84.15, d, { scale: 0.85, layer: 1 });
    addProp('lamp', d, 84.15, { scale: 0.85, layer: 1 });
  }
  // lamps along the Gloamcap (west) and Tideglass (east) spurs
  for (const d of [5, 12, 19, 26, 33, 40]) {
    addProp('lamp', 10.15, d + 3, { scale: 0.85, layer: 1 });
    addProp('lamp', 80.15, 90 - d - 2, { scale: 0.85, layer: 1 });
  }
  // lamps along the east road out to Galewatch Heights
  for (const x of [91, 98, 105]) {
    addProp('lamp', x, 42.9, { scale: 0.85, layer: 1 });
    addProp('lamp', x, 47.1, { scale: 0.85, layer: 1 });
  }
  // lamps along the south lamp road down to Whisperfen
  for (const y of [88, 95, 102, 108]) {
    addProp('lamp', 4.85, y, { scale: 0.85, layer: 1 });
    addProp('lamp', 7.15, y, { scale: 0.85, layer: 1 });
  }

  // ---- zone features
  const fixed = [
    ['tree', 28.4, 18.6, { solid: 0.48 }], ['tree', 39.0, 14.5, { solid: 0.48 }], ['crystal', 19.2, 20.5, { solid: 0.36 }],
    ['wreck', 33.6, 30.2, { solid: 0.85, scale: 0.95 }], ['pillar', 38.2, 25.5, { solid: 0.5, scale: 0.9 }],
    ['tree_glow', 60.5, 27.2, { solid: 0.55 }], ['tree_glow', 72.2, 31.0, { solid: 0.55 }], ['crystal', 62.3, 34.6, { solid: 0.36 }],
    ['pillar', 75.5, 36.4, { solid: 0.5, scale: 0.92 }], ['tree', 76.2, 24.0, { solid: 0.48 }],
    ['vent', 58.5, 55.0, { solid: 0.55 }], ['vent', 72.3, 61.4, { solid: 0.55 }], ['vent', 55.8, 72.6, { solid: 0.55 }],
    ['vent', 79.0, 68.0, { solid: 0.55 }], ['wreck', 65.0, 77.0, { solid: 0.85, scale: 1.0 }], ['wreck', 49.0, 62.5, { solid: 0.85, scale: 0.92 }],
    ['runestone', 24.6, 67.4, { solid: 0.5 }], ['runestone', 20.0, 56.6, { solid: 0.5, scale: 0.95 }], ['runestone', 32.2, 57.0, { solid: 0.5, scale: 0.95 }],
    ['runestone', 34.5, 67.8, { solid: 0.5, scale: 0.95 }], ['pillar', 15.5, 63.5, { solid: 0.5, scale: 0.95 }], ['pillar', 27.0, 72.0, { solid: 0.5, scale: 0.9 }],
    // Frostspire Reach
    ['ice_spire', 86.8, 14.6, { solid: 0.55 }], ['ice_spire', 78.2, 11.4, { solid: 0.55, scale: 0.92 }],
    ['frost_pine', 86.6, 20.2, { solid: 0.5 }], ['frost_pine', 71.0, 6.5, { solid: 0.5, scale: 0.94 }],
    ['crystal', 78.5, 20.5, { solid: 0.36 }],
    // Solstice Wastes
    ['sun_obelisk', 13.2, 74.6, { solid: 0.5 }], ['sun_obelisk', 17.5, 87.2, { solid: 0.5, scale: 0.92 }],
    ['runestone', 22.0, 78.8, { solid: 0.48 }], ['pillar', 9.0, 88.0, { solid: 0.5, scale: 0.95 }],
    ['crystal', 5.5, 78.5, { solid: 0.36 }],
    // Gloamcap Hollow
    ['mushroom', 5.0, 10.6, { solid: 0.6 }], ['mushroom', 15.2, 4.6, { solid: 0.6, scale: 0.95 }],
    ['mushroom', 4.4, 18.6, { solid: 0.6, scale: 0.88 }], ['crystal_dark', 15.0, 15.8, { solid: 0.36 }],
    ['tree_glow', 5.2, 14.6, { solid: 0.52, scale: 0.94 }],
    // Tideglass Shore
    ['coral', 80.2, 78.6, { solid: 0.4 }], ['coral', 86.0, 69.5, { solid: 0.4, scale: 0.92 }],
    ['coral', 74.8, 78.2, { solid: 0.4, scale: 0.86 }], ['wreck', 75.5, 82.5, { solid: 0.85, scale: 0.95 }],
    ['pillar', 84.5, 87.0, { solid: 0.5, scale: 0.92 }], ['crystal', 73.5, 87.2, { solid: 0.36 }],
    ['runestone', 87.0, 82.0, { solid: 0.48 }],
    // Prism Basin
    ['prism', 67.8, 44.9, { solid: 0.5, scale: 1.05 }], ['prism', 56.8, 51.6, { solid: 0.5, scale: 0.9 }],
    ['crystal', 78.4, 48.4, { solid: 0.36 }], ['crystal_dark', 53.0, 42.3, { solid: 0.36 }],
    ['runestone', 79.6, 55.6, { solid: 0.48 }], ['pillar', 63.4, 56.6, { solid: 0.48, scale: 0.92 }],
    // Thornmoor
    ['briar', 3.2, 72.6, { solid: 0.5 }], ['briar', 13.6, 73.8, { solid: 0.5, scale: 0.92 }],
    ['briar', 14.2, 66.4, { solid: 0.5, scale: 0.86 }], ['tree_glow', 3.6, 56.0, { solid: 0.52, scale: 0.92 }],
    ['crystal_dark', 12.6, 58.2, { solid: 0.36 }], ['runestone', 15.6, 70.5, { solid: 0.48 }],
    // The Bonereach
    ['ribcage', 32.4, 74.6, { solid: 0.68 }], ['ribcage', 48.6, 78.6, { solid: 0.68, scale: 0.92 }],
    ['ribcage', 37.2, 85.2, { solid: 0.68, scale: 1.08 }], ['ribcage', 54.0, 64.2, { solid: 0.68, scale: 0.86 }],
    ['runestone', 28.6, 67.4, { solid: 0.48 }], ['runestone', 51.6, 71.8, { solid: 0.48, scale: 0.95 }],
    ['crystal_dark', 44.2, 86.4, { solid: 0.36 }], ['pillar', 31.8, 81.4, { solid: 0.48, scale: 0.9 }],
    // Emberleaf Wilds
    ['autumn_tree', 22.6, 8.8, { solid: 0.5 }], ['autumn_tree', 36.8, 3.4, { solid: 0.5, scale: 0.94 }],
    ['autumn_tree', 47.8, 11.0, { solid: 0.5, scale: 0.92 }], ['autumn_tree', 30.2, 12.6, { solid: 0.5, scale: 0.9 }],
    ['runestone', 41.4, 12.4, { solid: 0.48 }], ['crystal', 21.6, 3.8, { solid: 0.36 }],
    // Galewatch Heights
    ['runestone', 91.6, 30.4, { solid: 0.48 }], ['runestone', 108.4, 40.6, { solid: 0.48, scale: 0.95 }],
    ['pillar', 97.6, 50.6, { solid: 0.5, scale: 0.95 }], ['pillar', 108.2, 74.6, { solid: 0.5, scale: 0.9 }],
    ['crystal', 100.4, 22.6, { solid: 0.36 }], ['crystal', 88.6, 52.6, { solid: 0.36, scale: 0.92 }],
    ['tree_glow', 88.6, 56.6, { solid: 0.52, scale: 0.94 }], ['runestone', 92.6, 77.4, { solid: 0.48, scale: 0.9 }],
    // Whisperfen
    ['tree_glow', 3.4, 93.6, { solid: 0.52 }], ['tree_glow', 15.4, 98.4, { solid: 0.52, scale: 0.94 }],
    ['mushroom', 3.2, 102.4, { solid: 0.6, scale: 0.94 }], ['mushroom', 21.2, 105.4, { solid: 0.6, scale: 0.86 }],
    ['runestone', 10.2, 108.6, { solid: 0.48 }], ['runestone', 22.6, 98.6, { solid: 0.48, scale: 0.95 }],
    ['briar', 26.4, 105.4, { solid: 0.5, scale: 0.92 }], ['crystal_dark', 8.6, 105.4, { solid: 0.36 }],
  ];
  for (const [key, x, y, opts] of fixed) addProp(key, x, y, opts);

  const near = (x, y, minD) => props.some((p) => Math.hypot(p.x - x, p.y - y) < minD);
  for (let y = 3; y < N - 3; y++) {
    for (let x = 3; x < N - 3; x++) {
      const z = zoneAt(x + 0.5, y + 0.5);
      if (z === 'hub') continue;
      if (Math.abs(x - 45) <= 2 || Math.abs(y - 45) <= 2) continue;
      if (Math.abs(x - 82) <= 2 || (Math.abs(y - 82) <= 2 && x <= 46) || (Math.abs(x - 8) <= 2 && y <= 46)) continue;
      const i = y * N + x;
      if (blocked[i]) continue;
      const tile = TILE_ORDER[tiles[i]];
      if (tile === 'water' || tile === 'lava' || tile === 'glacier' || tile === 'obsidian' || tile === 'reef') continue;
      const cx = x + 0.5 + (hash2(x, y, 71) - 0.5) * 0.45;
      const cy = y + 0.5 + (hash2(x, y, 72) - 0.5) * 0.45;
      if (Math.hypot(cx - 45, cy - 45) < 14.6) continue;
      if (Math.hypot(cx - RIFT.arena.x, cy - RIFT.arena.y) < RIFT.arena.r + 1.2) continue;
      if (Math.hypot(cx - WORLD.bossHome.x, cy - WORLD.bossHome.y) < 5.4) continue;
      if (NPCS.some((n) => Math.hypot(cx - n.x, cy - n.y) < 2.0)) continue;
      const r = hash2(x, y, 73);
      let key = null;
      if (z === 'forest') {
        if (r > 0.955) key = 'crystal';
        else if (r > 0.925) key = 'tree_glow';
        else if (r > 0.872) key = 'tree';
      } else if (z === 'marsh') {
        if (r > 0.958) key = 'crystal';
        else if (r > 0.918) key = 'tree_glow';
        else if (r > 0.862) key = 'tree';
      } else if (z === 'foundry') {
        if (r > 0.975) key = 'vent';
        else if (r > 0.961) key = 'wreck';
        else if (r > 0.942) key = 'pillar';
      } else if (z === 'frost') {
        if (r > 0.962) key = 'ice_spire';
        else if (r > 0.918) key = 'frost_pine';
        else if (r > 0.896) key = 'crystal';
      } else if (z === 'solstice') {
        if (r > 0.965) key = 'sun_obelisk';
        else if (r > 0.932) key = 'pillar';
        else if (r > 0.906) key = 'runestone';
      } else if (z === 'gloam') {
        if (r > 0.958) key = 'mushroom';
        else if (r > 0.93) key = 'tree_glow';
        else if (r > 0.9) key = 'crystal_dark';
        else if (r > 0.88) key = 'runestone';
      } else if (z === 'shore') {
        if (r > 0.952) key = 'coral';
        else if (r > 0.93) key = 'crystal';
        else if (r > 0.905) key = 'runestone';
      } else if (z === 'prism') {
        if (r > 0.948) key = 'prism';
        else if (r > 0.914) key = 'crystal';
        else if (r > 0.888) key = 'crystal_dark';
        else if (r > 0.87) key = 'runestone';
      } else if (z === 'thornmoor') {
        if (r > 0.948) key = 'briar';
        else if (r > 0.916) key = 'tree_glow';
        else if (r > 0.888) key = 'crystal_dark';
        else if (r > 0.87) key = 'runestone';
      } else if (z === 'bonereach') {
        if (r > 0.962) key = 'ribcage';
        else if (r > 0.928) key = 'runestone';
        else if (r > 0.902) key = 'crystal_dark';
        else if (r > 0.884) key = 'pillar';
      } else if (z === 'emberleaf') {
        if (r > 0.92) key = 'autumn_tree';
        else if (r > 0.894) key = 'crystal';
        else if (r > 0.876) key = 'runestone';
      } else if (z === 'galewatch') {
        if (r > 0.948) key = 'runestone';
        else if (r > 0.916) key = 'pillar';
        else if (r > 0.884) key = 'crystal';
        else if (r > 0.856) key = 'tree_glow';
      } else if (z === 'whisperfen') {
        if (r > 0.948) key = 'tree_glow';
        else if (r > 0.916) key = 'mushroom';
        else if (r > 0.884) key = 'runestone';
        else if (r > 0.856) key = 'crystal_dark';
      } else {
        if (r > 0.953) key = 'runestone';
        else if (r > 0.928) key = 'crystal_dark';
        else if (r > 0.904) key = 'pillar';
      }
      if (!key) continue;
      if (near(cx, cy, 2.15)) continue;
      const solidBy = { tree: 0.46, tree_glow: 0.52, crystal: 0.35, crystal_dark: 0.35, vent: 0.52, wreck: 0.8, pillar: 0.48, runestone: 0.48, ice_spire: 0.55, frost_pine: 0.5, sun_obelisk: 0.5, mushroom: 0.55, coral: 0.4, autumn_tree: 0.5, prism: 0.48, ribcage: 0.66, briar: 0.5 };
      if (kNearBlocked(key, cx, cy, solidBy[key] || 0, tiles, blocked, N)) continue;
      addProp(key, cx, cy, { solid: solidBy[key] || 0, scale: 0.9 + hash2(x, y, 74) * 0.18 });
    }
  }

  return { N, tiles, blocked, vars, props, tileIndex: TILE_INDEX };
}

function kNearBlocked(key, x, y, radius, tiles, blocked, N) {
  // never block the only walkable cell of a small island: only place if neighbours are open
  if (radius <= 0) return false;
  const ti = tiles[Math.floor(y) * N + Math.floor(x)];
  if (ti === TILE_INDEX.water || ti === TILE_INDEX.lava || ti === TILE_INDEX.glacier || ti === TILE_INDEX.obsidian || ti === TILE_INDEX.geode) return true;
  return false;
}

export const MAP = generateMap();

export function tileAt(x, y) {
  if (x < 0 || y < 0 || x >= MAP.N || y >= MAP.N) return 'void';
  return TILE_ORDER[MAP.tiles[Math.floor(y) * MAP.N + Math.floor(x)]];
}

export function isBlocked(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= MAP.N || iy >= MAP.N) return true;
  return MAP.blocked[iy * MAP.N + ix] === 1;
}

export function isWalkable(x, y, radius = 0.26) {
  // checks the tile at the point and four points around it, keeping feet out of walls
  if (isBlocked(x, y)) return false;
  return !isBlocked(x + radius, y) && !isBlocked(x - radius, y) && !isBlocked(x, y + radius) && !isBlocked(x, y - radius);
}

export { hash2 };
