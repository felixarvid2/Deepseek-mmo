// AETHERFALL Online - endgame rules: the Endless Rift, Heroic Mode and party limits.
// Pure data and helpers, shared by the Node server and the browser client.

export const RIFT_NPC = 'rift';

export const RIFT = {
  unlockLevel: 40,
  // A pocket arena in the far south-east corner of the world map.
  arena: { x: 104.5, y: 104.5, r: 4.8 },
  zoneRadius: 5.35,
  spawnRadius: 3.1,
  firstDelayMs: 2400,
  waveDelayMs: 3200,
  maxCount: 6,
  echoEvery: 5,
  devourerEvery: 10,
  hpPerWave: 0.22,
  atkPerWave: 0.10,
  defPerWave: 0.10,
  rewardPerWave: 0.12,
  cacheCost: 20,
  types: ['void_sentinel', 'aether_wyrm', 'obsidian_colossus', 'thunderhead', 'drowned_lantern', 'mire_brute', 'squall_hawk', 'emberfox'],
  echoTypes: ['thunderhead', 'storm_ram', 'mire_brute', 'obsidian_colossus', 'drowned_lantern', 'glacier_golem'],
};

export const RIFT_CACHE = { shards: 2, credits: 150, ilvl: 40 };

export const HEROIC = {
  unlockLevel: 40,
  dmgDealtMult: 0.75,
  dmgTakenMult: 1.35,
  rewardMult: 1.8,
  shardBonusElite: 2,
  shardBonusBoss: 4,
  essenceAlpha: 2,
  essenceBoss: 5,
};

export const PARTY = {
  max: 6,
  shareRange: 16,
  shareXp: 0.5,
  shareCredits: 0.3,
  inviteMs: 60000,
};

// One wave of the Endless Rift: how many creatures, which kinds, and how hard they hit.
export function riftWaveSpec(wave) {
  const count = Math.min(RIFT.maxCount, 2 + Math.floor((wave - 1) / 2));
  const types = [];
  for (let i = 0; i < count; i++) types.push(RIFT.types[(wave * 3 + i * 5) % RIFT.types.length]);
  const devourer = wave % RIFT.devourerEvery === 0;
  const echo = wave % RIFT.echoEvery === 0 && !devourer;
  const echoIdx = Math.max(0, Math.floor(wave / RIFT.echoEvery) - 1);
  const echoType = RIFT.echoTypes[echoIdx % RIFT.echoTypes.length];
  return {
    wave, types, echo, echoType, devourer,
    level: 42 + Math.floor(wave / 3),
    hpMult: 1 + RIFT.hpPerWave * wave,
    atkMult: 1 + RIFT.atkPerWave * wave,
    defMult: 1 + RIFT.defPerWave * wave,
    rewardMult: 1 + RIFT.rewardPerWave * wave,
  };
}

// Rewards paid when every creature of a wave falls.
export function riftWaveReward(wave) {
  const milestone = wave % 5 === 0;
  return {
    xp: 180 + wave * 40,
    jobXp: 60 + wave * 12,
    credits: 90 + wave * 25,
    essence: milestone ? (wave % 10 === 0 ? 10 : 5) : 1,
    shards: milestone ? 2 : 0,
  };
}
