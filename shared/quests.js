// AETHERFALL Online - quests and scripted events.
// Shared by the authoritative server and the browser client.
// A quest is a chain of scripted stages; none of them is a simple kill count.
import { FISH } from './activities.js';
import { NPCS } from './game-data.js';

export const QUESTS = [
  // ------------------------------------------------------------------ Q1: Verdant Circuit
  {
    id: 'song_of_stones', name: 'The Singing Stones', chapter: 'Verdant Circuit',
    giver: 'gate', minLevel: 1, requires: [], zone: 'forest', icon: '♪',
    summary: 'Wake the three singing stones in the carved order, then lead the Awakened Sprite to the old waystone.',
    intro: 'The Verdant stones are humming again. Something small and bright is lost out there. Wake the three singing stones in the carved order, then lead what answers to the old waystone. Come back and tell me what you saw.',
    progressLine: 'The three singing stones stand in a quiet glade at the southern edge of the Verdant Circuit, close to Nexus Haven. The old post reads: Leaf, then Sun, then Moon.',
    turnInLine: 'You woke the stones and walked the Sprite home? Then the old road remembers its song. Take this, wayfarer.',
    rewards: { xp: 90, jobXp: 45, credits: 40 },
    steps: [
      {
        type: 'sequence',
        text: 'Wake the three singing stones in the carved order.',
        clue: 'Leaf → Sun → Moon',
        order: ['leaf', 'sun', 'moon'],
        objects: [
          { role: 'leaf', short: 'Leaf', label: 'Stone of the Leaf', x: 25.5, y: 38.5, prop: 'runestone', color: '#8fe07f' },
          { role: 'sun', short: 'Sun', label: 'Stone of the Sun', x: 29.5, y: 39.5, prop: 'runestone', color: '#ffd36e' },
          { role: 'moon', short: 'Moon', label: 'Stone of the Moon', x: 33.5, y: 38.5, prop: 'runestone', color: '#9fb8ff' },
        ],
        wrongMsg: 'The stones fall silent. Touch them in the carved order: Leaf, Sun, Moon.',
        ambushAfter: { when: 2, monsters: [{ type: 'glitch_slime', n: 3, hpMult: 0.8 }], msg: 'The waking hum draws hungry slimes from the moss!' },
      },
      {
        type: 'escort',
        text: 'Lead the Awakened Sprite to the old waystone.',
        start: { x: 33.5, y: 38.5 },
        dest: { x: 26.5, y: 36.5, r: 2.3, label: 'Old Waystone' },
        sprite: { mon: 'crystal_wisp', name: 'Awakened Sprite', scale: 0.72, color: '#9fe8ff' },
        ambush: { at: 0.45, monsters: [{ type: 'glitch_slime', n: 3, hpMult: 0.8 }], msg: 'Slimes burst from the moss and block the path!' },
        startMsg: 'An Awakened Sprite rises from the stones and drifts to your side. Lead it to the old waystone!',
      },
      { type: 'talk', npc: 'gate', text: 'Return to Gatekeeper Orin in Nexus Haven.' },
    ],
  },

  // ------------------------------------------------------------------ Q2: Glasswater Marsh
  {
    id: 'drowned_bell', name: 'The Drowned Bell', chapter: 'Glasswater Marsh',
    giver: 'gate', minLevel: 6, requires: ['song_of_stones'], zone: 'marsh', icon: '🔔',
    summary: 'Ring the Drowned Bell, survive what answers, then decide what to do with the spirit that rises.',
    intro: 'The marsh folk hear a bell under Glasswater, yet nobody rang it. Find the Drowned Bell and ring it. If the deep answers, stand your ground. And choose well what to do with what rises.',
    progressLine: 'The Drowned Bell lies beside a pond in northern Glasswater Marsh, east of Nexus Haven. Ring it, then hold your ground.',
    turnInLine: 'The bell is quiet now. You made a choice down there — I hope it was the right one.',
    rewards: { xp: 220, jobXp: 110, credits: 90 },
    steps: [
      {
        type: 'interact',
        text: 'Find the Drowned Bell at the edge of Glasswater Marsh and ring it.',
        object: { role: 'bell', label: 'Drowned Bell', x: 55.5, y: 31.5, prop: 'waystone', color: '#76b8ff', scale: 1.05 },
        msg: 'You pull the rope. A deep note rolls across the water…',
      },
      {
        type: 'defend', autoStart: true,
        text: 'Survive while the bell tolls. Stay near the Drowned Bell.',
        anchor: { x: 55.5, y: 31.5, r: 9.5, label: 'Drowned Bell', prop: 'waystone', color: '#76b8ff', scale: 1.05 },
        duration: 24,
        startMsg: 'The bell tolls! Marsh creatures rise from the water!',
        doneMsg: 'The bell falls silent. The marsh holds its breath.',
        leaveMsg: 'You moved too far from the bell. The tolling fades.',
        waves: [
          { at: 0, monsters: [{ type: 'thorn_drone', n: 3, hpMult: 0.6, atkMult: 0.8 }] },
          { at: 7, monsters: [{ type: 'rune_hound', n: 1, hpMult: 0.6, atkMult: 0.75 }, { type: 'crystal_wisp', n: 2, hpMult: 0.6, atkMult: 0.8 }] },
          { at: 14, monsters: [{ type: 'rune_hound', n: 2, hpMult: 0.65, atkMult: 0.8 }] },
          { at: 19, monsters: [{ type: 'thicket_golem', n: 1, hpMult: 0.4, atkMult: 0.6 }] },
        ],
      },
      {
        type: 'choice',
        text: 'Decide what to do with the Drowned Spirit.',
        prompt: 'A pale spirit rises from the water, wrapped in weed and bell-metal. It waits for your word.',
        choices: [
          { id: 'banish', label: 'Ring the bell again and lay the spirit to rest', result: 'The bell rings once, soft as a lullaby. The spirit whispers thanks and fades into the mist.', bonus: { jobXp: 40 } },
          { id: 'take', label: "Take the bell's clapper as a trophy", result: 'The spirit wails and dissolves. The clapper is cold and heavy in your pack.', bonus: { credits: 60 } },
        ],
      },
      { type: 'talk', npc: 'gate', text: 'Tell Gatekeeper Orin what happened at the marsh.' },
    ],
  },

  // ------------------------------------------------------------------ Q3: Cinder Foundry
  {
    id: 'cinder_heart', name: 'The Cinder Heart', chapter: 'Cinder Foundry',
    giver: 'fate', minLevel: 13, requires: ['drowned_bell'], zone: 'foundry', icon: '✦',
    summary: 'Wake the cold forge core, break the Anvil Wards, defeat the Forge Warden, then decide what becomes of the last spark.',
    intro: 'The Cinder Foundry still holds one warm heart, and its warden will not let it rest. Touch the cold forge core. Break the Anvil Wards that shield the Forge Warden and put it down. Then decide what becomes of the last spark.',
    progressLine: 'Seek the cold forge core on the eastern rim of the Cinder Foundry, south-east of Nexus Haven.',
    turnInLine: 'The Cinder Heart is settled. I saw its light cross the sky — or felt it vanish. Both are endings.',
    rewards: { xp: 520, jobXp: 240, credits: 170 },
    steps: [
      {
        type: 'interact',
        text: 'Touch the cold forge core in the Cinder Foundry.',
        object: { role: 'core', label: 'Cold Forge Core', x: 78.5, y: 60.5, prop: 'vent', color: '#ff9a66', scale: 1.0 },
        msg: 'Heat floods back into the forge. Something huge stirs among the anvils…',
      },
      {
        type: 'boss',
        text: 'Break the Anvil Wards, then defeat the Forge Warden.',
        anchor: { x: 78.5, y: 60.5, r: 12 },
        spawns: [
          { role: 'boss', type: 'ember_mech', name: 'Forge Warden', x: 78.5, y: 58.6, hpMult: 1.35, atkMult: 0.95, scaleMult: 1.32, speedMult: 0.9, elite: true, warded: true, color: '#ff9a66', aggro: 11 },
          { role: 'ward', type: 'ember_mech', name: 'Anvil Ward', x: 75.2, y: 61.4, hpMult: 0.42, atkMult: 0.5, scaleMult: 0.7, speedMult: 0.55, color: '#ffcf7a', aggro: 7 },
          { role: 'ward', type: 'ember_mech', name: 'Anvil Ward', x: 82.1, y: 61.2, hpMult: 0.42, atkMult: 0.5, scaleMult: 0.7, speedMult: 0.55, color: '#ffcf7a', aggro: 7 },
        ],
        startMsg: 'The forge wakes! The Forge Warden rises behind its Anvil Wards — break the wards first!',
        wardsBrokenMsg: 'The Anvil Wards shatter — the Forge Warden is exposed!',
        textWarded: 'Anvil Wards left: ',
      },
      {
        type: 'choice',
        text: 'Decide what becomes of the last spark of the Cinder Heart.',
        prompt: 'The Cinder Heart cools in your hand. Its last spark rises and waits, bright as a falling star.',
        choices: [
          { id: 'free', label: 'Let the spark drift free', result: 'The ember rises like a firefly and fades among the stars. The foundry grows quiet and warm.', bonus: { jobXp: 90 } },
          { id: 'keep', label: 'Take the ember for yourself', result: 'The ember sinks warm into your palm. Lyra will have questions — and the foundry grows cold.', bonus: { credits: 130 } },
        ],
      },
      { type: 'talk', npc: 'fate', text: 'Return to Fate Weaver Lyra in Nexus Haven.' },
    ],
  },

  // ------------------------------------------------------------------ Q4: Umbral Chasm
  {
    id: 'echoes_of_rift', name: 'Echoes of the Rift', chapter: 'Umbral Chasm',
    giver: 'fate', minLevel: 21, requires: ['cinder_heart'], zone: 'chasm', icon: '◈',
    summary: 'Seal the four rift anchors in the order they pulse, chase down the Rift Echo, then decide what its bargain is worth.',
    intro: 'Four anchors stitch the Umbral Chasm shut, and something echoes between them. Seal the anchors in the order they pulse: Sun, Moon, Star, Void. Catch the echo that slips through while you work, and decide what its bargain is worth.',
    progressLine: 'The anchors stand along the northern rim of the Umbral Chasm, west of Nexus Haven. The pulse order is Sun, Moon, Star, Void.',
    turnInLine: 'The echo is quiet and the rift sleeps a little deeper. You chose its fate — I will weave it into your thread.',
    rewards: { xp: 980, jobXp: 430, credits: 300 },
    steps: [
      {
        type: 'sequence',
        text: 'Seal the four rift anchors in the order they pulse.',
        clue: 'Sun → Moon → Star → Void',
        order: ['sun', 'moon', 'star', 'void'],
        objects: [
          { role: 'sun', short: 'Sun', label: 'Rift Anchor of the Sun', x: 22.5, y: 41.5, prop: 'runestone', color: '#ffd36e' },
          { role: 'moon', short: 'Moon', label: 'Rift Anchor of the Moon', x: 18.5, y: 41.5, prop: 'runestone', color: '#9fb8ff' },
          { role: 'star', short: 'Star', label: 'Rift Anchor of the Star', x: 14.5, y: 41.5, prop: 'runestone', color: '#c49bff' },
          { role: 'void', short: 'Void', label: 'Rift Anchor of the Void', x: 12.5, y: 48.5, prop: 'runestone', color: '#ff7ad9' },
        ],
        wrongMsg: 'The anchors flare and go dark. Read the pulse order again: Sun, Moon, Star, Void.',
        ambushAfter: { when: 2, monsters: [{ type: 'void_sentinel', n: 2, hpMult: 0.65, atkMult: 0.8 }], msg: 'The rift spits out Void Sentinels to stop the sealing!' },
      },
      {
        type: 'chase',
        text: 'Chase the Rift Echo and catch it!',
        anchor: { x: 16.5, y: 48.5 },
        arena: 7.5,
        mon: 'crystal_wisp', name: 'Rift Echo', scale: 0.95, color: '#c49bff',
        startMsg: 'A Rift Echo slips out of the last anchor! Run it down and catch it!',
        caughtMsg: 'You catch the Rift Echo in your hands. It hums like a struck bell.',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the Rift Echo.',
        prompt: 'The Rift Echo kneels in a fold of space. It offers a bargain: close the rift, or bind its echo to your name.',
        choices: [
          { id: 'close', label: 'Close the rift for good', result: 'You press the echo into the tear. The rift folds shut with a sound like a held breath released.', bonus: { jobXp: 140 } },
          { id: 'bind', label: 'Bind the echo to your name', result: 'The echo sinks into your shadow. When you move, a second step answers — half a heartbeat late.', bonus: { credits: 180 } },
        ],
      },
      { type: 'talk', npc: 'fate', text: "Bring the echo's story to Fate Weaver Lyra." },
    ],
  },

  // ------------------------------------------------------------------ Q5: Frostspire Reach
  {
    id: 'frozen_chorus', name: 'The Frozen Chorus', chapter: 'Frostspire Reach',
    giver: 'frostwarden', minLevel: 26, requires: [], zone: 'frost', icon: '❄',
    summary: 'Thaw the three ice tombs, then lead the Frost Sprite to the Glacier Shrine while a whiteout closes in.',
    intro: 'Three ice tombs sing under the snow. Thaw them, wake the Frost Sprite, and lead it home to the Glacier Shrine before the blizzard buries you both.',
    progressLine: 'The ice tombs lie in the quiet western snowfields of Frostspire Reach, beside the Glacier Shrine. Loop around the ridge from the trailhead.',
    turnInLine: 'The Chorus is whole again! Listen — the mountain sings softer now. You have the thanks of the Frostspire.',
    rewards: { xp: 1200, jobXp: 520, credits: 380 },
    steps: [
      {
        type: 'gather',
        text: 'Thaw the three ice tombs in Frostspire Reach.',
        objects: [
          { role: 'tomb1', short: 'North Tomb', label: 'Ice Tomb', x: 59.5, y: 3.5, prop: 'ice_spire', color: '#a9e4ff', scale: 0.85 },
          { role: 'tomb2', short: 'West Tomb', label: 'Ice Tomb', x: 56.5, y: 7.5, prop: 'ice_spire', color: '#a9e4ff', scale: 0.85 },
          { role: 'tomb3', short: 'Low Tomb', label: 'Ice Tomb', x: 59.5, y: 9.5, prop: 'ice_spire', color: '#a9e4ff', scale: 0.85 },
        ],
        ambush: { monsters: [{ type: 'frost_wolf', n: 2, hpMult: 0.65, atkMult: 0.75 }], msg: 'Frostfang Wolves were sleeping inside the ice!' },
        msg: 'The ice splits with a clear ringing note. One more voice joins the Chorus.',
      },
      {
        type: 'escort',
        text: 'Lead the Frost Sprite to the Glacier Shrine.',
        start: { x: 59.5, y: 9.5 },
        dest: { x: 57.5, y: 2.5, r: 2.4, label: 'Glacier Shrine' },
        sprite: { mon: 'aurora_wisp', name: 'Frost Sprite', scale: 0.85, color: '#a9e4ff' },
        ambush: { at: 0.5, monsters: [{ type: 'frost_wolf', n: 2, hpMult: 0.7 }, { type: 'aurora_wisp', n: 1, hpMult: 0.7 }], msg: 'The blizzard howls — wolves close in on the Sprite!' },
        whiteout: 18000,
        startMsg: 'The last tomb opens and a Frost Sprite drifts out. Lead it to the Glacier Shrine!',
        doneMsg: 'The Frost Sprite joins the Chorus. The snow settles into a soft, bright hush.',
      },
      { type: 'talk', npc: 'frostwarden', text: 'Return to Frostwarden Sela at the Frostspire trailhead.' },
    ],
  },

  // ------------------------------------------------------------------ Q6: Solstice Wastes
  {
    id: 'sun_eater', name: 'The Sun Eater', chapter: 'Solstice Wastes',
    giver: 'sunwarden', minLevel: 34, requires: ['frozen_chorus'], zone: 'solstice', icon: '☀',
    summary: 'Wake the Sun Obelisk, shatter the Sun Mirrors to expose the Eclipse Herald, hold the obelisk while the eclipse breaks, then decide the fate of the dark core.',
    intro: 'An Eclipse Herald walks the wastes, swallowing the light of our obelisk. Wake the Sun Obelisk, break its Sun Mirrors, and put the Herald down. Then hold the line while the eclipse breaks, and decide what to do with the dark core it leaves.',
    progressLine: 'The Sun Obelisk stands at the heart of Solstice Wastes, west along the south road. Hold fast.',
    turnInLine: 'The sun is whole again, wayfarer. The wastes will remember your name when the sand cools.',
    rewards: { xp: 1900, jobXp: 820, credits: 600 },
    steps: [
      {
        type: 'interact',
        text: 'Wake the Sun Obelisk at the heart of the wastes.',
        object: { role: 'obelisk', label: 'Sun Obelisk', x: 17.5, y: 87.2, prop: 'sun_obelisk', color: '#ffcf7a', existing: true },
        msg: 'Light surges up the obelisk. A shadow peels away from the dunes and takes shape…',
      },
      {
        type: 'boss',
        text: 'Destroy the two Sun Mirrors, then defeat the Eclipse Herald.',
        anchor: { x: 17.5, y: 87.2, r: 13 },
        spawns: [
          { role: 'boss', type: 'mirage_djinn', name: 'Eclipse Herald', x: 15.2, y: 84.8, hpMult: 1.5, atkMult: 1.0, scaleMult: 1.34, speedMult: 0.95, elite: true, warded: true, color: '#b58cff', aggro: 12 },
          { role: 'ward', type: 'crystal_wisp', name: 'Sun Mirror', x: 12.5, y: 87.5, hpMult: 1.5, atkMult: 0.4, scaleMult: 1.15, speedMult: 0.2, color: '#ffcf7a', aggro: 6 },
          { role: 'ward', type: 'crystal_wisp', name: 'Sun Mirror', x: 20.5, y: 84.5, hpMult: 1.5, atkMult: 0.4, scaleMult: 1.15, speedMult: 0.2, color: '#ffcf7a', aggro: 6 },
        ],
        startMsg: 'The Eclipse Herald unfolds from the shadow! Shatter its Sun Mirrors to drop its shield!',
        wardsBrokenMsg: 'The Sun Mirrors shatter — the Eclipse Herald is exposed!',
      },
      {
        type: 'defend', autoStart: true,
        text: 'Hold the Sun Obelisk while the eclipse breaks.',
        anchor: { x: 17.5, y: 87.2, r: 11.5, label: 'Sun Obelisk' },
        duration: 20,
        startMsg: 'The eclipse breaks over the dunes! Shadows swarm the obelisk — hold it!',
        doneMsg: 'The last shadow burns away. Sunlight floods the wastes again.',
        leaveMsg: 'You moved too far from the obelisk. The light wavers.',
        waves: [
          { at: 0, monsters: [{ type: 'dune_stalker', n: 2, hpMult: 0.55, atkMult: 0.8 }] },
          { at: 6, monsters: [{ type: 'mirage_djinn', n: 1, hpMult: 0.5, atkMult: 0.8 }, { type: 'dune_stalker', n: 1, hpMult: 0.6, atkMult: 0.8 }] },
          { at: 13, monsters: [{ type: 'dune_stalker', n: 2, hpMult: 0.6, atkMult: 0.8 }] },
        ],
      },
      {
        type: 'choice',
        text: 'Decide what to do with the Eclipse Core.',
        prompt: 'The Eclipse Core hangs above the obelisk, dark and waiting. It hums with swallowed sunlight.',
        choices: [
          { id: 'shatter', label: 'Shatter the Eclipse Core and free the light', result: 'The core bursts like black glass. A thousand stolen sunbeams rush back into the sky.', bonus: { jobXp: 180 } },
          { id: 'bind', label: 'Bind the core to the obelisk as a ward', result: 'The core sinks into the obelisk and glows dull gold. It will guard the wastes for a thousand years.', bonus: { credits: 240 } },
        ],
      },
      { type: 'talk', npc: 'sunwarden', text: 'Return to Sunwarden Kael in the Solstice Wastes.' },
    ],
  },

  // ------------------------------------------------------------------ Q7: Gloamcap Hollow
  {
    id: 'lantern_cap', name: 'The Lantern Cap', chapter: 'Gloamcap Hollow',
    giver: 'sporewarden', minLevel: 8, requires: [], zone: 'gloam', icon: '🍄',
    summary: 'Wake the three lantern caps, lead the Lantern Sprite to the Grove Heart, then decide what to do with its seed.',
    intro: 'The lantern caps of Gloamcap Hollow have gone dark, and a little light is lost among the spores. Wake the three caps, guide what wakes to the Grove Heart, and decide what becomes of its seed.',
    progressLine: 'The lantern caps stand in the southern groves of Gloamcap Hollow, up the west road from Nexus Haven. Wake all three, then lead the Sprite home.',
    turnInLine: 'The hollow glows brighter tonight. You have its thanks, wayfarer.',
    rewards: { xp: 360, jobXp: 180, credits: 130 },
    steps: [
      {
        type: 'gather',
        text: 'Wake the three lantern caps in Gloamcap Hollow.',
        objects: [
          { role: 'cap1', short: 'East Cap', label: 'Lantern Cap', x: 11.5, y: 7.5, prop: 'mushroom', color: '#c58cff', scale: 0.85 },
          { role: 'cap2', short: 'West Cap', label: 'Lantern Cap', x: 4.5, y: 11.5, prop: 'mushroom', color: '#c58cff', scale: 0.85 },
          { role: 'cap3', short: 'Low Cap', label: 'Lantern Cap', x: 10.5, y: 17.5, prop: 'mushroom', color: '#c58cff', scale: 0.85 },
        ],
        ambush: { monsters: [{ type: 'sporeling', n: 2, hpMult: 0.6, atkMult: 0.75 }], msg: 'Sporelings burst out of the cap at the noise!' },
        msg: 'The lantern cap opens and spills soft violet light across the grove.',
      },
      {
        type: 'escort',
        text: 'Lead the Lantern Sprite to the Grove Heart.',
        start: { x: 10.5, y: 17.5 },
        dest: { x: 4.5, y: 13.5, r: 2.4, label: 'Grove Heart' },
        sprite: { mon: 'gloom_moth', name: 'Lantern Sprite', scale: 0.8, color: '#c58cff' },
        ambush: { at: 0.5, monsters: [{ type: 'gloom_moth', n: 1, hpMult: 0.7 }, { type: 'sporeling', n: 2, hpMult: 0.7 }], msg: 'Gloom moths dive out of the caps and swarm the path!' },
        startMsg: 'A Lantern Sprite drifts out of the last cap. Lead it to the Grove Heart!',
        doneMsg: 'The Lantern Sprite settles into the Grove Heart. The whole hollow sighs with light.',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the lantern seed.',
        prompt: 'The Grove Heart opens like a slow eye. One bright seed rests inside, warm as a coal.',
        choices: [
          { id: 'plant', label: 'Plant the seed in the grove', result: 'You press the seed into the loam. A new cap pushes up at once, glowing faintly toward the stars.', bonus: { jobXp: 70 } },
          { id: 'keep', label: 'Keep the lantern seed for yourself', result: 'The seed cools in your pocket, still glowing. The grove grows a little darker.', bonus: { credits: 90 } },
        ],
      },
      { type: 'talk', npc: 'sporewarden', text: 'Tell Sporekeeper Mael what the grove gave you.' },
    ],
  },

  // ------------------------------------------------------------------ Q8: Tideglass Shore
  {
    id: 'moonfin_debt', name: "The Moonfin's Debt", chapter: 'Tideglass Shore',
    giver: 'tidewarden', minLevel: 16, requires: [], zone: 'shore', icon: '🌙',
    summary: 'Catch the Silver Moonfin in a Tideglass pool, hold the tide pool against the reef, then decide what to do with the fish.',
    intro: 'A Silver Moonfin sings in the Tideglass pools, and the whole reef listens. Catch one at a shimmering spot on the water. When it sings, hold your ground and keep the ring. Then decide what to do with the fish.',
    progressLine: 'Walk down the east road to Tideglass Shore. Step to the bank of any glowing pool and press F to cast. The Moonfin bites more often while this tune is in your ears.',
    turnInLine: 'I heard the song ring all the way up the coast. Good work, fisher.',
    rewards: { xp: 720, jobXp: 330, credits: 230 },
    steps: [
      {
        type: 'fish',
        fish: 'moonfin', zone: 'shore',
        anchor: { x: 82.5, y: 80.5, r: 8 },
        text: 'Catch the Silver Moonfin in Tideglass Shore.',
        startMsg: 'Find a shimmering pool in Tideglass Shore. Cast your line with F, then press F or Space the moment the bite comes!',
        catchMsg: 'The Silver Moonfin blazes in your hands and sings a long clear note. The tide answers!',
      },
      {
        type: 'defend', autoStart: true,
        text: 'Hold the tide pool while the reef answers the song.',
        anchor: { x: 82.5, y: 80.5, r: 10.5, label: 'Tideglass Lagoon' },
        duration: 22,
        startMsg: 'The tide surges! Reef creatures crawl out of the pools — hold the ring!',
        doneMsg: 'The song fades and the tide falls quiet. The pool glitters like new glass.',
        leaveMsg: 'You moved too far from the lagoon. The song breaks.',
        waves: [
          { at: 0, monsters: [{ type: 'tide_crab', n: 2, hpMult: 0.55, atkMult: 0.8 }] },
          { at: 7, monsters: [{ type: 'reef_serpent', n: 1, hpMult: 0.55, atkMult: 0.8 }, { type: 'tide_crab', n: 1, hpMult: 0.55, atkMult: 0.8 }] },
          { at: 14, monsters: [{ type: 'reef_serpent', n: 2, hpMult: 0.6, atkMult: 0.8 }] },
          { at: 18, monsters: [{ type: 'brine_wraith', n: 1, hpMult: 0.35, atkMult: 0.6 }] },
        ],
      },
      {
        type: 'choice',
        text: 'Decide what to do with the Silver Moonfin.',
        prompt: 'The Moonfin rests in your hands, still humming. The tide waits for your word.',
        choices: [
          { id: 'release', label: 'Return the Moonfin to the pool', result: 'The Moonfin slips back into the glassy water and sings once. Its song follows you down the coast.', bonus: { jobXp: 90 } },
          { id: 'keep', label: 'Keep the Moonfin for your catch log', result: 'The Moonfin goes quiet in your creel. It is the finest fish you have ever landed.', bonus: { credits: 110 } },
        ],
      },
      { type: 'talk', npc: 'tidewarden', text: 'Tell Tidekeeper Neris how the song ended.' },
    ],
  },

  // ------------------------------------------------------------------ Q9: Gloamcap Hollow (second chapter)
  {
    id: 'dreaming_grove', name: 'The Dreaming Grove', chapter: 'Gloamcap Hollow',
    giver: 'sporewarden', minLevel: 12, requires: ['lantern_cap'], zone: 'gloam', icon: '✦',
    summary: 'Ring the four dream bells in order, break the Spore Lanterns, defeat the Elder Cap Brute, then decide what to do with its dream light.',
    intro: 'Deep under the hollow, four dream bells ring out of turn, and the grove will not sleep. Ring the bells in the order of the old song: Dawn, Dusk, Star, Deep. Break the Spore Lanterns that shield the Elder Cap Brute and put it to rest. Then decide what becomes of its dream light.',
    progressLine: 'The dream bells stand in the quiet northern groves of Gloamcap Hollow. The carved song reads: Dawn, then Dusk, then Star, then Deep.',
    turnInLine: 'The grove sleeps at last. Its dream light walks with you now — or stays here, where it belongs.',
    rewards: { xp: 640, jobXp: 290, credits: 210 },
    steps: [
      {
        type: 'sequence',
        text: 'Ring the four dream bells in the carved order.',
        clue: 'Dawn → Dusk → Star → Deep',
        order: ['sun', 'moon', 'star', 'void'],
        objects: [
          { role: 'sun', short: 'Dawn', label: 'Dream Bell of Dawn', x: 16.5, y: 10.5, prop: 'crystal_dark', color: '#ffd36e' },
          { role: 'moon', short: 'Dusk', label: 'Dream Bell of Dusk', x: 5.5, y: 15.5, prop: 'crystal_dark', color: '#9fb8ff' },
          { role: 'star', short: 'Star', label: 'Dream Bell of Stars', x: 16.5, y: 18.0, prop: 'crystal_dark', color: '#c49bff' },
          { role: 'void', short: 'Deep', label: 'Dream Bell of the Deep', x: 11.5, y: 3.6, prop: 'crystal_dark', color: '#ff7ad9' },
        ],
        wrongMsg: 'The bells clash and fall silent. Ring them in the carved order: Dawn, Dusk, Star, Deep.',
        ambushAfter: { when: 2, monsters: [{ type: 'gloom_moth', n: 2, hpMult: 0.65, atkMult: 0.8 }], msg: 'The wrong notes wake the grove — gloom moths swarm in!' },
      },
      {
        type: 'boss',
        text: 'Break the Spore Lanterns, then defeat the Elder Cap Brute.',
        anchor: { x: 9.5, y: 12.5, r: 11 },
        spawns: [
          { role: 'boss', type: 'cap_brute', name: 'Elder Cap Brute', x: 8.5, y: 11.5, hpMult: 1.45, atkMult: 0.95, scaleMult: 1.32, speedMult: 0.9, elite: true, warded: true, color: '#c58cff', aggro: 11 },
          { role: 'ward', type: 'gloom_moth', name: 'Spore Lantern', x: 11.2, y: 10.2, hpMult: 0.9, atkMult: 0.4, scaleMult: 0.85, speedMult: 0.3, color: '#7fe8d8', aggro: 6 },
          { role: 'ward', type: 'gloom_moth', name: 'Spore Lantern', x: 5.2, y: 13.4, hpMult: 0.9, atkMult: 0.4, scaleMult: 0.85, speedMult: 0.3, color: '#7fe8d8', aggro: 6 },
        ],
        startMsg: 'The grove trembles! The Elder Cap Brute rises behind its Spore Lanterns — break the lanterns first!',
        wardsBrokenMsg: 'The Spore Lanterns burst — the Elder Cap Brute is exposed!',
        textWarded: 'Spore Lanterns left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the dream light.',
        prompt: 'The Elder Cap Brute sinks into the loam. Its dream light drifts up, pale and waiting.',
        choices: [
          { id: 'scatter', label: 'Scatter the dream light over the hollow', result: 'You lift the light and let it go. It drifts across the caps like a slow fall of stars, and the grove sleeps.', bonus: { jobXp: 120 } },
          { id: 'bottle', label: 'Bottle the dream light for the road', result: 'You seal the light in a glass vial. It glows against your hip, warm as a small sun.', bonus: { credits: 150 } },
        ],
      },
      { type: 'talk', npc: 'sporewarden', text: 'Return to Sporekeeper Mael at the edge of the hollow.' },
    ],
  },

  // ------------------------------------------------------------------ Q10: Glasswater Marsh (second chapter)
  {
    id: 'lantern_thief', name: 'The Lantern Thief', chapter: 'Glasswater Marsh',
    giver: 'gate', minLevel: 8, requires: ['drowned_bell'], zone: 'marsh', icon: '🏮',
    summary: 'Chase down the light-fingered slime that stole the Glasswater Beacon, relight the beacon and hold it while the mist rises, then decide what to do with the stolen flame.',
    intro: 'A light-fingered slime has stolen the flame of the Glasswater Beacon, and now the fisherfolk row home blind. Catch the Lantern Thief in the marsh, relight the beacon and hold it while the mist rises. Then decide what to do with the stolen flame.',
    progressLine: 'The Lantern Thief hops through the mossy south of Glasswater Marsh, east of Nexus Haven. Get close to it, then press F or click it.',
    turnInLine: 'A light on the water again. That is what the beacon means. Well done, wayfarer.',
    rewards: { xp: 300, jobXp: 150, credits: 120 },
    steps: [
      {
        type: 'chase',
        text: 'Chase down the Lantern Thief and catch it!',
        anchor: { x: 63.0, y: 36.0 },
        arena: 6.5,
        mon: 'glitch_slime', name: 'Lantern Thief', scale: 1.05, color: '#ffd36e',
        startMsg: 'A fat golden slime bounces away with the beacon flame in its belly! Run it down!',
        caughtMsg: 'The Lantern Thief squelches and gives up the flame. It still feels warm.',
      },
      {
        type: 'defend', autoStart: true,
        text: 'Relight the Glasswater Beacon and hold it while the mist rises.',
        anchor: { x: 71.5, y: 36.5, r: 9.5, label: 'Glasswater Beacon', prop: 'crystal', color: '#ffd36e', scale: 1.05 },
        duration: 22,
        startMsg: 'The beacon flares! Marsh creatures crawl out of the reeds — hold the light!',
        doneMsg: 'The mist thins and the beacon burns steady. Boats will find the shore tonight.',
        leaveMsg: 'You moved too far from the beacon. The flame gutters.',
        waves: [
          { at: 0, monsters: [{ type: 'thorn_drone', n: 3, hpMult: 0.55, atkMult: 0.8 }] },
          { at: 7, monsters: [{ type: 'rune_hound', n: 1, hpMult: 0.55, atkMult: 0.75 }, { type: 'crystal_wisp', n: 2, hpMult: 0.55, atkMult: 0.8 }] },
          { at: 14, monsters: [{ type: 'thorn_drone', n: 2, hpMult: 0.6, atkMult: 0.8 }, { type: 'rune_hound', n: 1, hpMult: 0.6, atkMult: 0.8 }] },
          { at: 18, monsters: [{ type: 'thicket_golem', n: 1, hpMult: 0.4, atkMult: 0.6 }] },
        ],
      },
      {
        type: 'choice',
        text: 'Decide what to do with the stolen flame.',
        prompt: 'The stolen flame floats above the beacon, bright and weightless. It waits for your word.',
        choices: [
          { id: 'share', label: 'Set the flame on the beacon for every boat', result: 'You lift the flame into the beacon cup. It takes hold at once and throws gold light across the whole marsh.', bonus: { jobXp: 70 } },
          { id: 'keep', label: 'Take a spark of the flame for your lantern', result: 'You coax a small spark into your lantern. The beacon still burns, a little paler than before.', bonus: { credits: 100 } },
        ],
      },
      { type: 'talk', npc: 'gate', text: 'Tell Gatekeeper Orin that the beacon burns again.' },
    ],
  },

  // ------------------------------------------------------------------ Q11: Cinder Foundry (second chapter)
  {
    id: 'ashen_accord', name: 'The Ashen Accord', chapter: 'Cinder Foundry',
    giver: 'fate', minLevel: 15, requires: ['cinder_heart'], zone: 'foundry', icon: '🔥',
    summary: 'Stamp the three foundry seals in the order on the brass plate, wake the Ash King, break its Coal Heralds, then decide what becomes of the Ash Crown.',
    intro: 'The old smiths of the Cinder Foundry signed a pact with fire and sealed it in an Ash Crown. Stamp the three foundry seals in the order on the brass plate: Bellows, then Anvil, then Kiln. The Ash King will wake to defend its crown. Break its Coal Heralds and put it down. Then decide what becomes of the crown.',
    progressLine: 'The foundry seals stand in the middle of the Cinder Foundry, south-east of Nexus Haven. The brass plate reads: Bellows, then Anvil, then Kiln.',
    turnInLine: 'The accord is closed, one way or another. The foundry will burn a little quieter now.',
    rewards: { xp: 760, jobXp: 350, credits: 240 },
    steps: [
      {
        type: 'sequence',
        text: 'Stamp the three foundry seals in the order on the brass plate.',
        clue: 'Bellows → Anvil → Kiln',
        order: ['bellows', 'anvil', 'kiln'],
        objects: [
          { role: 'bellows', short: 'Bellows', label: 'Seal of the Bellows', x: 55.5, y: 59.5, prop: 'vent', color: '#ff9a66' },
          { role: 'anvil', short: 'Anvil', label: 'Seal of the Anvil', x: 61.5, y: 70.5, prop: 'pillar', color: '#ffd36e' },
          { role: 'kiln', short: 'Kiln', label: 'Seal of the Kiln', x: 69.5, y: 58.5, prop: 'vent', color: '#ff6b5c' },
        ],
        wrongMsg: 'The seals hiss and go cold. Read the brass plate again: Bellows, Anvil, Kiln.',
        ambushAfter: { when: 2, monsters: [{ type: 'ember_mech', n: 2, hpMult: 0.65, atkMult: 0.8 }], msg: 'The half-stamped seals wake two Ember Mechs!' },
      },
      {
        type: 'boss',
        text: 'Break the Coal Heralds, then defeat the Ash King.',
        anchor: { x: 61.0, y: 63.0, r: 12 },
        spawns: [
          { role: 'boss', type: 'ember_mech', name: 'Ash King', x: 61.5, y: 62.5, hpMult: 1.45, atkMult: 0.95, scaleMult: 1.34, speedMult: 0.9, elite: true, warded: true, color: '#ff7b5c', aggro: 11 },
          { role: 'ward', type: 'rune_hound', name: 'Coal Herald', x: 58.5, y: 63.5, hpMult: 0.7, atkMult: 0.5, scaleMult: 0.85, speedMult: 0.5, color: '#ffd36e', aggro: 6 },
          { role: 'ward', type: 'rune_hound', name: 'Coal Herald', x: 63.5, y: 60.5, hpMult: 0.7, atkMult: 0.5, scaleMult: 0.85, speedMult: 0.5, color: '#ffd36e', aggro: 6 },
        ],
        startMsg: 'The forge floor cracks! The Ash King rises behind its Coal Heralds — break the heralds first!',
        wardsBrokenMsg: 'The Coal Heralds crumble — the Ash King is exposed!',
        textWarded: 'Coal Heralds left: ',
      },
      {
        type: 'choice',
        text: 'Decide what becomes of the Ash Crown.',
        prompt: 'The Ash Crown rolls to your feet, still glowing along its cracks. It hums a promise of fire.',
        choices: [
          { id: 'quench', label: 'Quench the crown in the cooling trough', result: 'You sink the crown into cold water. Steam roars up, and the promise of fire dies with it.', bonus: { jobXp: 100 } },
          { id: 'wear', label: 'Take the crown for yourself', result: 'You wrap the crown in cloth and stow it away. It stays warm against your back.', bonus: { credits: 150 } },
        ],
      },
      { type: 'talk', npc: 'fate', text: 'Return to Fate Weaver Lyra in Nexus Haven.' },
    ],
  },

  // ------------------------------------------------------------------ Q12: Frostspire Reach (second chapter)
  {
    id: 'icebound_oath', name: 'The Icebound Oath', chapter: 'Frostspire Reach',
    giver: 'frostwarden', minLevel: 28, requires: ['frozen_chorus'], zone: 'frost', icon: '⚔',
    summary: 'Thaw the three oath stones of the western snowfields, break the Ice Mirrors, defeat the Winter Regent, then decide what to do with its oathbrand.',
    intro: 'A winter knight sleeps under the snow of the western drifts, bound by an oath that has frozen solid. Thaw the three oath stones. The Winter Regent will wake to keep its vow. Break its Ice Mirrors and put it to rest at last. Then decide what to do with its oathbrand.',
    progressLine: 'The three oath stones stand in the western snowfields of Frostspire Reach, between the north road and the trailhead.',
    turnInLine: 'The knight sleeps free at last. The Frostspire owes you a quiet night, wayfarer.',
    rewards: { xp: 1500, jobXp: 650, credits: 450 },
    steps: [
      {
        type: 'gather',
        text: 'Thaw the three oath stones in Frostspire Reach.',
        objects: [
          { role: 'stone1', short: 'Ridge Stone', label: 'Oath Stone of the Ridge', x: 76.0, y: 16.5, prop: 'runestone', color: '#bfe9ff', scale: 0.9 },
          { role: 'stone2', short: 'Drift Stone', label: 'Oath Stone of the Drift', x: 70.0, y: 12.5, prop: 'runestone', color: '#bfe9ff', scale: 0.9 },
          { role: 'stone3', short: 'Snow Stone', label: 'Oath Stone of the Snow', x: 67.5, y: 9.5, prop: 'runestone', color: '#bfe9ff', scale: 0.9 },
        ],
        ambush: { monsters: [{ type: 'frost_wolf', n: 2, hpMult: 0.65, atkMult: 0.75 }], msg: 'Frostfang Wolves were sleeping in the drifts beside the stone!' },
        msg: 'The last oath stone cracks open with a low, mournful chime. Something armored moves under the snow.',
      },
      {
        type: 'boss',
        text: 'Break the two Ice Mirrors, then defeat the Winter Regent.',
        anchor: { x: 72.0, y: 11.0, r: 12 },
        spawns: [
          { role: 'boss', type: 'glacier_golem', name: 'Winter Regent', x: 71.0, y: 11.5, hpMult: 1.15, atkMult: 0.8, scaleMult: 1.2, speedMult: 0.9, elite: true, warded: true, color: '#bfe9ff', aggro: 11 },
          { role: 'ward', type: 'aurora_wisp', name: 'Ice Mirror', x: 74.5, y: 13.5, hpMult: 1.1, atkMult: 0.4, scaleMult: 1.15, speedMult: 0.25, color: '#bfe9ff', aggro: 6 },
          { role: 'ward', type: 'aurora_wisp', name: 'Ice Mirror', x: 68.0, y: 8.5, hpMult: 1.1, atkMult: 0.4, scaleMult: 1.15, speedMult: 0.25, color: '#bfe9ff', aggro: 6 },
        ],
        startMsg: 'The snow bursts open! The Winter Regent rises behind its Ice Mirrors — break the mirrors first!',
        wardsBrokenMsg: 'The Ice Mirrors shatter — the Winter Regent is exposed!',
        textWarded: 'Ice Mirrors left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the oathbrand.',
        prompt: 'The Winter Regent kneels in the snow and holds out its oathbrand, cold and pale.',
        choices: [
          { id: 'break', label: 'Break the oathbrand and release the knight', result: 'You snap the oathbrand over your knee. The knight sighs once, and the snow settles where it stood.', bonus: { jobXp: 150 } },
          { id: 'take', label: 'Take the oathbrand with you', result: 'You hang the oathbrand at your belt. Your breath fogs a little colder than before.', bonus: { credits: 220 } },
        ],
      },
      { type: 'talk', npc: 'frostwarden', text: 'Return to Frostwarden Sela at the Frostspire trailhead.' },
    ],
  },

  // ------------------------------------------------------------------ Q13: Tideglass Shore (second chapter)
  {
    id: 'tide_prophecy', name: 'The Tide Oracle', chapter: 'Tideglass Shore',
    giver: 'tidewarden', minLevel: 22, requires: ['moonfin_debt'], zone: 'shore', icon: '🔮',
    summary: 'Gather the three sunken pearls from the north reef, break the Echo Pearls and defeat the Tide Oracle, then decide what to do with its last prophecy.',
    intro: 'A Tide Oracle has drifted into the north reef, and the water goes still wherever it looks. Gather the three sunken pearls, break the Echo Pearls that guard it and bring the oracle down. Then decide what to do with its last prophecy.',
    progressLine: 'The sunken pearls lie along the north reef of Tideglass Shore, above the lagoon. Follow the east road south, then walk north along the shore.',
    turnInLine: 'The tide moves again. You did well, wayfarer — the reef will sing about this for a season.',
    rewards: { xp: 900, jobXp: 420, credits: 280 },
    steps: [
      {
        type: 'gather',
        text: 'Gather the three sunken pearls from the north reef.',
        objects: [
          { role: 'pearl1', short: 'Shore Pearl', label: 'Sunken Pearl', x: 76.5, y: 68.5, prop: 'coral', color: '#d9b8ff', scale: 0.85 },
          { role: 'pearl2', short: 'Reef Pearl', label: 'Sunken Pearl', x: 83.5, y: 64.5, prop: 'coral', color: '#d9b8ff', scale: 0.85 },
          { role: 'pearl3', short: 'Tide Pearl', label: 'Sunken Pearl', x: 86.5, y: 69.5, prop: 'coral', color: '#d9b8ff', scale: 0.85 },
        ],
        ambush: { monsters: [{ type: 'tide_oracle', n: 2, hpMult: 0.6, atkMult: 0.75 }], msg: 'Tide Oracles rise out of the reef to guard the pearls!' },
        msg: 'The pearl hums against your palm. One more voice joins the tide.',
      },
      {
        type: 'boss',
        text: 'Break the Echo Pearls, then defeat the Tide Oracle.',
        anchor: { x: 82.5, y: 67.5, r: 12 },
        spawns: [
          { role: 'boss', type: 'tide_oracle', name: 'The Tide Oracle', x: 82.2, y: 67.0, hpMult: 1.3, atkMult: 0.85, scaleMult: 1.28, speedMult: 0.7, elite: true, warded: true, color: '#d9b8ff', aggro: 11 },
          { role: 'ward', type: 'crystal_wisp', name: 'Echo Pearl', x: 85.0, y: 64.0, hpMult: 4.2, atkMult: 0.8, scaleMult: 1.15, speedMult: 0.25, color: '#d9b8ff', aggro: 6 },
          { role: 'ward', type: 'crystal_wisp', name: 'Echo Pearl', x: 79.2, y: 69.0, hpMult: 4.2, atkMult: 0.8, scaleMult: 1.15, speedMult: 0.25, color: '#d9b8ff', aggro: 6 },
        ],
        startMsg: 'The water boils! The Tide Oracle unfolds above the reef behind its Echo Pearls — break the pearls first!',
        wardsBrokenMsg: 'The Echo Pearls shatter — the Tide Oracle is exposed!',
        textWarded: 'Echo Pearls left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the last prophecy.',
        prompt: 'The Tide Oracle sinks to the shallows, its great eye dimming. One last prophecy ripples across the water.',
        choices: [
          { id: 'listen', label: 'Let the tide carry the prophecy away', result: 'You let the words fade with the tide. Some things are better left unheard.', bonus: { jobXp: 130 } },
          { id: 'keep', label: 'Keep the pearl of the oracle', result: 'You lift the dimming pearl from the tide. It stays cool, and whispers of rain when you sleep.', bonus: { credits: 180 } },
        ],
      },
      { type: 'talk', npc: 'tidewarden', text: 'Tell Tidekeeper Neris that the tide moves again.' },
    ],
  },

  // ------------------------------------------------------------------ Q14: Cinder Foundry (third chapter)
  {
    id: 'ember_choir', name: 'The Ember Choir', chapter: 'Cinder Foundry',
    giver: 'fate', minLevel: 17, requires: ['ashen_accord'], zone: 'foundry', icon: '🕯',
    summary: 'Catch the Ash Revenant that marches out of the smoke, silence its Ember Voices and defeat the Choir Master, then decide what to do with the ember it carries.',
    intro: 'With the Ash Crown quiet, the foundry smoke has begun to sing. Something charred and armored marches through it, gathering the voices of old fires. Catch the Ash Revenant, silence its Ember Voices and bring the Choir Master to rest. Then decide what to do with the ember it carries.',
    progressLine: 'The Ash Revenant marches across the smoky south of the Cinder Foundry, west of the slag pits. Get close, then press F or click it.',
    turnInLine: 'The foundry is quieter now, in the good way. You have done the smiths proud, wayfarer.',
    rewards: { xp: 850, jobXp: 400, credits: 260 },
    steps: [
      {
        type: 'chase',
        text: 'Chase down the Ash Revenant and catch it!',
        anchor: { x: 62.0, y: 75.0 },
        arena: 6.5,
        mon: 'ash_revenant', name: 'Ash Revenant', scale: 1.05, color: '#ff5c6b',
        startMsg: 'A soot-black knight marches out of the smoke with an ember core! Run it down!',
        caughtMsg: 'The Ash Revenant slows and kneels. Its ember core still pulses, warm as a coal.',
      },
      {
        type: 'boss',
        text: 'Silence the two Ember Voices, then defeat the Choir Master.',
        anchor: { x: 60.5, y: 81.5, r: 11 },
        spawns: [
          { role: 'boss', type: 'ash_revenant', name: 'Choir Master', x: 60.0, y: 81.0, hpMult: 1.35, atkMult: 0.9, scaleMult: 1.3, speedMult: 0.85, elite: true, warded: true, color: '#ff5c6b', aggro: 11 },
          { role: 'ward', type: 'ash_revenant', name: 'Ember Voice', x: 57.5, y: 83.5, hpMult: 0.75, atkMult: 0.5, scaleMult: 0.85, speedMult: 0.75, color: '#ffd36e', aggro: 6 },
          { role: 'ward', type: 'ash_revenant', name: 'Ember Voice', x: 62.5, y: 78.5, hpMult: 0.75, atkMult: 0.5, scaleMult: 0.85, speedMult: 0.75, color: '#ffd36e', aggro: 6 },
        ],
        startMsg: 'The ash swirls into a ring of singers! The Choir Master rises behind its Ember Voices — silence them first!',
        wardsBrokenMsg: 'The Ember Voices fall silent — the Choir Master is exposed!',
        textWarded: 'Ember Voices left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the ember the Choir carries.',
        prompt: 'The Choir Master crumbles into warm ash. One ember stays lit in the middle of it, waiting.',
        choices: [
          { id: 'release', label: 'Let the ember choir go dark at last', result: 'You scatter the ash over the cold anvils. The singing stops, and the smoke smells of rain.', bonus: { jobXp: 110 } },
          { id: 'keep', label: 'Take the ember for your own lantern', result: 'You tuck the ember into a brass cage. It hums a low chord whenever the forge wind blows.', bonus: { credits: 160 } },
        ],
      },
      { type: 'talk', npc: 'fate', text: 'Bring the story of the Ember Choir to Fate Weaver Lyra.' },
    ],
  },

  // ------------------------------------------------------------------ Q15: Glasswater Marsh (third chapter)
  {
    id: 'reed_nest', name: 'The Reed Nest', chapter: 'Glasswater Marsh',
    giver: 'gate', minLevel: 10, requires: ['lantern_thief'], zone: 'marsh', icon: '🥚',
    summary: 'Wake the glowing Reed Nest in the south-east marsh, lead the Lurker Hatchling to the Reed Shallows while Bog Lurkers ambush, then choose what to do with the hatchling.',
    intro: 'A glowing Reed Nest has appeared in the south-east of Glasswater Marsh, and the Bog Lurkers around it have stopped hiding. Wake the nest, lead the hatchling to the Reed Shallows, and decide what to do with it.',
    progressLine: 'The Reed Nest glows in the south-east corner of Glasswater Marsh, past the beacon. Press F or click it to wake the hatchling.',
    turnInLine: 'One more lurker in the shallows and one fewer in the reeds. Good trade, wayfarer.',
    rewards: { xp: 520, jobXp: 240, credits: 170 },
    steps: [
      {
        type: 'interact',
        text: 'Wake the glowing Reed Nest in the south-east marsh.',
        object: { role: 'nest', label: 'Reed Nest', x: 81.5, y: 42.5, prop: 'tree_glow', color: '#9fe07f', scale: 0.85 },
        msg: 'The reeds part. A chubby Bog Lurker hatchling blinks up at you and follows at once.',
      },
      {
        type: 'escort',
        text: 'Lead the Lurker Hatchling to the Reed Shallows.',
        start: { x: 81.5, y: 42.5 },
        dest: { x: 85.5, y: 43.5, r: 2.4, label: 'Reed Shallows' },
        sprite: { mon: 'bog_lurker', name: 'Lurker Hatchling', scale: 0.6, color: '#c9e06a' },
        ambush: { at: 0.2, monsters: [{ type: 'bog_lurker', n: 2, hpMult: 0.6, atkMult: 0.75 }, { type: 'thorn_drone', n: 1, hpMult: 0.6, atkMult: 0.8 }], msg: 'The reeds hiss — Bog Lurkers and a Thorn Drone close in on the hatchling!' },
        startMsg: 'The hatchling paddles after you. Lead it to the Reed Shallows!',
        doneMsg: 'The hatchling dives into the Reed Shallows and bubbles happily. The marsh is safe for one more brood.',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the Lurker Hatchling.',
        prompt: 'The hatchling sits in the shallows with its lantern lure blinking, waiting for your word.',
        choices: [
          { id: 'free', label: 'Let the hatchling go free in the shallows', result: 'The hatchling paddles off into the reeds. Its little lantern glows once, like a wave goodbye.', bonus: { jobXp: 90 } },
          { id: 'keep', label: 'Take the hatchling to Orin as proof', result: 'The hatchling rides on your pack all the way home, croaking at every lantern on the road.', bonus: { credits: 130 } },
        ],
      },
      { type: 'talk', npc: 'gate', text: 'Tell Gatekeeper Orin about the Reed Nest.' },
    ],
  },

  // ------------------------------------------------------------------ Q16: Prism Basin
  {
    id: 'crystal_lullaby', name: 'The Crystal Lullaby', chapter: 'Prism Basin',
    giver: 'prismwarden', minLevel: 10, requires: [], zone: 'prism', icon: '💎',
    summary: 'Gather three tuning shards in Prism Basin, catch the Shard Thief, then decide what to do with the Heart Shard.',
    intro: 'The quartz of Prism Basin rings like glass when the wind crosses it, but today the whole basin is quiet. A shardling thief has stolen our Heart Shard. Gather the three tuning shards from the flats so they ring again, catch the thief, and decide what to do with what it dropped.',
    progressLine: 'The tuning shards lie scattered across the Prism Basin, east of Nexus Haven. I will wait for you here by the east road.',
    turnInLine: 'Listen! The flats are singing again. That is a sweet sound to end the day on. Thank you, wayfarer.',
    rewards: { xp: 440, jobXp: 210, credits: 150 },
    steps: [
      {
        type: 'gather', doneWord: 'gathered', floatText: 'Gathered!',
        text: 'Gather the three tuning shards in Prism Basin.',
        objects: [
          { role: 'shard1', short: 'North Shard', label: 'Tuning Shard', x: 63.5, y: 41.5, prop: 'prism', color: '#ff9be6', scale: 0.85 },
          { role: 'shard2', short: 'West Shard', label: 'Tuning Shard', x: 60.5, y: 53.5, prop: 'prism', color: '#8fe6ff', scale: 0.85 },
          { role: 'shard3', short: 'East Shard', label: 'Tuning Shard', x: 75.0, y: 52.0, prop: 'prism', color: '#c49bff', scale: 0.85 },
        ],
        ambush: { monsters: [{ type: 'shardling', n: 2, hpMult: 0.4, atkMult: 0.65 }], msg: 'Shardlings burst out of the quartz at the ringing note!' },
        msg: 'The tuning shard rings once, sweet and clear. One more note joins the lullaby.',
      },
      {
        type: 'chase',
        text: 'Chase the Shard Thief and catch it!',
        anchor: { x: 64.5, y: 53.0 },
        arena: 6.5,
        mon: 'shardling', name: 'Shard Thief', scale: 1.05, color: '#ff9be6',
        startMsg: 'A glittering shardling darts out of the geode with the Heart Shard in its jaws! Run it down!',
        caughtMsg: 'The Shard Thief drops the Heart Shard and scuttles away, chattering.',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the Heart Shard.',
        prompt: 'The Heart Shard hums in your hands, bright as a struck bell. The whole basin seems to hold its breath.',
        choices: [
          { id: 'return', label: 'Set the Heart Shard back in the Prism Heart', result: 'You press the shard into the geode. Light runs across the flats, and the quartz sings again.', bonus: { jobXp: 70 } },
          { id: 'keep', label: 'Keep the Heart Shard for yourself', result: 'You wrap the shard in cloth. It still hums against your pack, a note only you can hear.', bonus: { credits: 95 } },
        ],
      },
      { type: 'talk', npc: 'prismwarden', text: 'Return to Prismkeeper Vela at the edge of the Prism Basin.' },
    ],
  },

  // ------------------------------------------------------------------ Q17: Thornmoor
  {
    id: 'heather_crown', name: 'The Heather Crown', chapter: 'Thornmoor',
    giver: 'thornwarden', minLevel: 17, requires: [], zone: 'thornmoor', icon: '🌿',
    summary: 'Cut the three briar knots, hold the heath shrine against the swarm, then decide what to do with the heather crown.',
    intro: 'Briars have choked the old heath shrine in Thornmoor, and the heather bells have gone quiet. Cut the three briar knots that bind the shrine, then hold the shrine while the moor creatures answer. When it is done, decide what to do with the heather crown.',
    progressLine: 'The briar knots lie across the heather of Thornmoor, west of Nexus Haven. I will wait for you here by the west road.',
    turnInLine: 'The heather bells are ringing over Thornmoor again. You have the thanks of the moor, wayfarer.',
    rewards: { xp: 800, jobXp: 380, credits: 250 },
    steps: [
      {
        type: 'gather', doneWord: 'cut', floatText: 'Cut!',
        text: 'Cut the three briar knots around the heath shrine.',
        objects: [
          { role: 'knot1', short: 'West Knot', label: 'Briar Knot', x: 4.5, y: 51.0, prop: 'briar', color: '#ff8ad8', scale: 0.85 },
          { role: 'knot2', short: 'Mid Knot', label: 'Briar Knot', x: 12.5, y: 56.0, prop: 'briar', color: '#ff8ad8', scale: 0.85 },
          { role: 'knot3', short: 'South Knot', label: 'Briar Knot', x: 13.5, y: 64.0, prop: 'briar', color: '#ff8ad8', scale: 0.85 },
        ],
        ambush: { monsters: [{ type: 'briarling', n: 2, hpMult: 0.45, atkMult: 0.65 }], msg: 'Briarlings burst out of the thorns to guard their knot!' },
        msg: 'You cut the knot. The heather bells shiver and ring.',
      },
      {
        type: 'defend', autoStart: true,
        text: 'Hold the Heath Shrine while the heather bells ring.',
        anchor: { x: 11.5, y: 62.5, r: 9.5, label: 'Heath Shrine', prop: 'runestone', color: '#ff8ad8', scale: 1.05 },
        duration: 24,
        startMsg: 'The heather bells ring across the moor! The briar swarm is coming — hold the shrine!',
        doneMsg: 'The briars fall back into the heather. The shrine stands quiet and whole.',
        leaveMsg: 'You strayed too far from the shrine. The heather bells fade.',
        waves: [
          { at: 0, monsters: [{ type: 'briarling', n: 2, hpMult: 0.45, atkMult: 0.65 }] },
          { at: 7, monsters: [{ type: 'thorn_drone', n: 2, hpMult: 0.6, atkMult: 0.8 }, { type: 'gloom_moth', n: 1, hpMult: 0.5, atkMult: 0.75 }] },
          { at: 14, monsters: [{ type: 'briarling', n: 2, hpMult: 0.5, atkMult: 0.7 }, { type: 'bog_lurker', n: 1, hpMult: 0.5, atkMult: 0.7 }] },
          { at: 19, monsters: [{ type: 'briarling', n: 1, hpMult: 0.35, atkMult: 0.55 }, { type: 'bog_lurker', n: 1, hpMult: 0.4, atkMult: 0.6 }] },
        ],
      },
      {
        type: 'choice',
        text: 'Decide what to do with the heather crown.',
        prompt: 'A crown of heather bells hangs in the doorway of the shrine, still ringing softly in the wind.',
        choices: [
          { id: 'hang', label: 'Hang the heather crown on the shrine for every traveller', result: 'You hang the crown above the shrine door. Its bells ring once, clear and bright, and the heather glows.', bonus: { jobXp: 100 } },
          { id: 'keep', label: 'Take the heather crown with you', result: 'You tuck the crown into your pack. Its bells chime softly with every step you take.', bonus: { credits: 150 } },
        ],
      },
      { type: 'talk', npc: 'thornwarden', text: 'Return to Heathkeeper Brann at the edge of Thornmoor.' },
    ],
  },

  // ------------------------------------------------------------------ Q18: The Bonereach
  {
    id: 'bone_regent', name: 'The Bone Regent', chapter: 'The Bonereach',
    giver: 'bonereach', minLevel: 25, requires: [], zone: 'bonereach', icon: '💀',
    summary: 'Wake the ossuary tablet, break the Rib Wardens to expose the Bone Regent, then decide what to do with the bone crown.',
    intro: 'One of the old kings has woken restless in the Bonereach. His ossuary tablet lies under the ribs, and his hound pack guards it. Wake the tablet, break the Rib Wardens that shield the Bone Regent and put him to rest. Then decide what to do with his bone crown.',
    progressLine: 'The ossuary tablet lies under the ribs in the middle of the Bonereach, south of Nexus Haven. I will wait for you here by the south road.',
    turnInLine: 'The old king rests quiet now. That is all any of them want, in the end. Thank you, wayfarer.',
    rewards: { xp: 1150, jobXp: 520, credits: 350 },
    steps: [
      {
        type: 'interact',
        text: 'Wake the Ossuary Tablet in The Bonereach.',
        object: { role: 'tablet', label: 'Ossuary Tablet', x: 38.5, y: 66.5, prop: 'ribcage', color: '#e6dcb8', scale: 0.95 },
        msg: 'You brush the bone dust from the tablet. Somewhere below, a heavy collar of bone rattles…',
      },
      {
        type: 'boss',
        text: 'Break the Rib Wardens, then defeat the Bone Regent.',
        anchor: { x: 38.5, y: 66.5, r: 12 },
        spawns: [
          { role: 'boss', type: 'bone_hound', name: 'The Bone Regent', x: 37.4, y: 65.2, hpMult: 1.1, atkMult: 0.85, scaleMult: 1.5, speedMult: 0.9, elite: true, warded: true, color: '#e6dcb8', aggro: 11 },
          { role: 'ward', type: 'ash_revenant', name: 'Rib Warden', x: 41.5, y: 68.3, hpMult: 0.6, atkMult: 0.5, scaleMult: 0.85, speedMult: 0.8, color: '#cdb8ff', aggro: 6 },
          { role: 'ward', type: 'ash_revenant', name: 'Rib Warden', x: 35.5, y: 68.5, hpMult: 0.6, atkMult: 0.5, scaleMult: 0.85, speedMult: 0.8, color: '#cdb8ff', aggro: 6 },
        ],
        startMsg: 'The ossuary floor splits! The Bone Regent rises behind its Rib Wardens — break the wardens first!',
        wardsBrokenMsg: 'The Rib Wardens crumble — the Bone Regent is exposed!',
        textWarded: 'Rib Wardens left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the bone crown.',
        prompt: 'The Bone Regent sinks into the dust. A small crown of bone rolls free from its collar and waits at your feet.',
        choices: [
          { id: 'bury', label: 'Lay the bone crown in the ossuary dust', result: 'You dig a shallow hollow in the bone dust and lay the crown inside. The wind covers it without a sound.', bonus: { jobXp: 130 } },
          { id: 'take', label: 'Take the bone crown with you', result: 'You tie the crown to your belt. It knocks against your flask with every step, like a soft reminder.', bonus: { credits: 190 } },
        ],
      },
      { type: 'talk', npc: 'bonereach', text: 'Return to Ossuary Warden Morn at the edge of the Bonereach.' },
    ],
  },

  // ------------------------------------------------------------------ Q19: Emberleaf Wilds
  {
    id: 'ember_monarch', name: 'The Ember Monarch', chapter: 'Emberleaf Wilds',
    giver: 'emberwarden', minLevel: 32, requires: [], zone: 'emberleaf', icon: '🍁',
    summary: 'Light the three autumn pyres in order, break the Cinder Wisps to expose the Ember Monarch, then decide what to do with the ember fire.',
    intro: 'Every autumn the Emberleaf trees burn without turning to ash, and every autumn the three pyres must be lit again. Light them in the order of the falling leaves: Gold, then Red, then Ash. The Ember Monarch will wake to test you. Break its Cinder Wisps and bring it down, then decide what to do with the ember fire.',
    progressLine: 'The three autumn pyres stand in the Emberleaf Wilds, far up the north road. The old rhyme reads: Gold, then Red, then Ash.',
    turnInLine: 'The leaves are falling bright again. The wilds will sleep warm this winter. Thank you, wayfarer.',
    rewards: { xp: 1750, jobXp: 760, credits: 540 },
    steps: [
      {
        type: 'sequence',
        text: 'Light the three autumn pyres in the order of the falling leaves.',
        clue: 'Gold → Red → Ash',
        order: ['gold', 'red', 'ash'],
        objects: [
          { role: 'gold', short: 'Gold', label: 'Pyre of Gold', x: 41.5, y: 7.5, prop: 'vent', color: '#ffcf6a' },
          { role: 'red', short: 'Red', label: 'Pyre of Red', x: 36.5, y: 9.5, prop: 'vent', color: '#ff6b5c' },
          { role: 'ash', short: 'Ash', label: 'Pyre of Ash', x: 27.0, y: 3.5, prop: 'vent', color: '#cdb8ff' },
        ],
        wrongMsg: 'The flames gutter and die. Light them in the order of the falling leaves: Gold, Red, Ash.',
        ambushAfter: { when: 2, monsters: [{ type: 'emberfox', n: 2, hpMult: 0.5, atkMult: 0.75 }], msg: 'The sparks call Emberfoxes out of the undergrowth!' },
      },
      {
        type: 'boss',
        text: 'Break the Cinder Wisps, then defeat the Ember Monarch.',
        anchor: { x: 32.5, y: 6.5, r: 12 },
        spawns: [
          { role: 'boss', type: 'emberfox', name: 'Ember Monarch', x: 33.3, y: 5.5, hpMult: 1.15, atkMult: 0.85, scaleMult: 1.55, speedMult: 0.9, elite: true, warded: true, color: '#ffa25c', aggro: 11 },
          { role: 'ward', type: 'crystal_wisp', name: 'Cinder Wisp', x: 29.5, y: 8.5, hpMult: 5.5, atkMult: 0.7, scaleMult: 1.15, speedMult: 0.25, color: '#ffa25c', aggro: 6 },
          { role: 'ward', type: 'crystal_wisp', name: 'Cinder Wisp', x: 36.0, y: 5.8, hpMult: 5.5, atkMult: 0.7, scaleMult: 1.15, speedMult: 0.25, color: '#ffa25c', aggro: 6 },
        ],
        startMsg: 'The pyres flare! The Ember Monarch rises behind its Cinder Wisps — break the wisps first!',
        wardsBrokenMsg: 'The Cinder Wisps go dark — the Ember Monarch is exposed!',
        textWarded: 'Cinder Wisps left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the ember fire.',
        prompt: 'The Ember Monarch settles into the leaves, burning low. A single ember seed glows in the ash where it lay.',
        choices: [
          { id: 'release', label: 'Let the ember fire fall as new leaves', result: 'You lift the ember seed and let it break apart. Sparks drift down over the wilds like new leaves, and the trees glow warm.', bonus: { jobXp: 180 } },
          { id: 'keep', label: 'Keep the ember seed for your lantern', result: 'You tuck the ember seed into a brass cage. It stays warm and ticks softly, like a tiny heartbeat of fire.', bonus: { credits: 250 } },
        ],
      },
      { type: 'talk', npc: 'emberwarden', text: 'Return to Emberkeeper Rhys at the edge of the Emberleaf Wilds.' },
    ],
  },

  // ------------------------------------------------------------------ Q20: Galewatch Heights
  {
    id: 'gale_heart', name: 'The Gale Heart', chapter: 'Galewatch Heights',
    giver: 'galewarden', minLevel: 25, requires: [], zone: 'galewatch', icon: '🌩',
    summary: 'Set the three storm vanes on the heights, break the Storm Anchors, defeat the Gale Sovereign, then decide what to do with the gale heart.',
    intro: 'The storm over Galewatch Heights has a heart, and it beats inside a cage of wind above the old vane circle. Set the three storm vanes to wake the circle. A Gale Sovereign will rise to defend it. Break its Storm Anchors and bring it down, then decide what to do with the gale heart.',
    progressLine: 'The storm vanes stand across Galewatch Heights, far east along the east road past Prism Basin. Follow the lamps to the high tarns and set all three.',
    turnInLine: 'The sky is quieter over the ridge now. The heights will remember you, wayfarer.',
    rewards: { xp: 1200, jobXp: 520, credits: 370 },
    steps: [
      {
        type: 'gather', doneWord: 'set', floatText: 'Set!',
        text: 'Set the three storm vanes on the heights.',
        objects: [
          { role: 'vane1', short: 'West Vane', label: 'Storm Vane of the West', x: 90.6, y: 49.6, prop: 'runestone', color: '#8fd8ff', scale: 0.85 },
          { role: 'vane2', short: 'Ridge Vane', label: 'Storm Vane of the Ridge', x: 95.6, y: 36.6, prop: 'runestone', color: '#8fd8ff', scale: 0.85 },
          { role: 'vane3', short: 'Peak Vane', label: 'Storm Vane of the Peak', x: 104.6, y: 68.6, prop: 'runestone', color: '#8fd8ff', scale: 0.85 },
        ],
        ambush: { monsters: [{ type: 'squall_hawk', n: 2, hpMult: 0.55, atkMult: 0.75 }], msg: 'Squall Hawks dive out of the clouds to guard the vane!' },
        msg: 'The vane turns with a low hum. The wind starts to circle overhead.',
      },
      {
        type: 'boss',
        text: 'Break the Storm Anchors, then defeat the Gale Sovereign.',
        anchor: { x: 99.5, y: 55.5, r: 12 },
        spawns: [
          { role: 'boss', type: 'thunderhead', name: 'Gale Sovereign', x: 100.2, y: 55.8, hpMult: 1.2, atkMult: 0.85, scaleMult: 1.5, speedMult: 0.9, elite: true, warded: true, color: '#8fd8ff', aggro: 11 },
          { role: 'ward', type: 'crystal_wisp', name: 'Storm Anchor', x: 102.4, y: 53.4, hpMult: 5.0, atkMult: 0.65, scaleMult: 1.15, speedMult: 0.25, color: '#8fd8ff', aggro: 6 },
          { role: 'ward', type: 'crystal_wisp', name: 'Storm Anchor', x: 96.4, y: 52.4, hpMult: 5.0, atkMult: 0.65, scaleMult: 1.15, speedMult: 0.25, color: '#8fd8ff', aggro: 6 },
        ],
        startMsg: 'Thunder cracks over the circle! The Gale Sovereign unfolds behind its Storm Anchors — break the anchors first!',
        wardsBrokenMsg: 'The Storm Anchors shatter — the Gale Sovereign is exposed!',
        textWarded: 'Storm Anchors left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the gale heart.',
        prompt: 'The Gale Sovereign dissolves into rain. Its gale heart hangs in the air, bright and humming, and the storm waits on your word.',
        choices: [
          { id: 'free', label: 'Let the gale heart break and the storm blow out to sea', result: 'You open your hands. The gale heart bursts into a thousand drops of light, and a clean wind sweeps the ridge.', bonus: { jobXp: 140 } },
          { id: 'bind', label: 'Bind the gale heart to the vanes', result: 'You press the gale heart into the vane circle. It sinks into the stone, and a steady breeze turns the vanes for ever.', bonus: { credits: 190 } },
        ],
      },
      { type: 'talk', npc: 'galewarden', text: 'Return to Stormkeeper Isolde at the edge of Galewatch Heights.' },
    ],
  },

  // ------------------------------------------------------------------ Q21: Whisperfen
  {
    id: 'drowned_bells', name: 'The Drowned Bells', chapter: 'Whisperfen',
    giver: 'fenwarden', minLevel: 33, requires: [], zone: 'whisperfen', icon: '🔔',
    summary: 'Ring the three drowned bells in Whisperfen, break the Fog Wards, defeat the Drowned Sovereign, then decide what to do with the drowned bell.',
    intro: 'The fen keeps three drowned bells under its mist, and they remember the keeper who sank with them. Ring all three to wake the deep. A Drowned Sovereign will rise to stop you. Break its Fog Wards and bring it down, then decide what to do with the drowned bell.',
    progressLine: 'The three drowned bells stand across Whisperfen, far south-west down the south road past Solstice Wastes. Take the lamp road south into the mist and ring all three.',
    turnInLine: 'The mist is thinning over the fen now. Whisperfen will remember you, wayfarer.',
    rewards: { xp: 1850, jobXp: 800, credits: 580 },
    steps: [
      {
        type: 'gather', doneWord: 'rung', floatText: 'Ring!',
        text: 'Ring the three drowned bells in Whisperfen.',
        objects: [
          { role: 'bell1', short: 'Reed Bell', label: 'Drowned Bell of the Reeds', x: 10.5, y: 100.5, prop: 'runestone', color: '#9fe0c8', scale: 0.85 },
          { role: 'bell2', short: 'Mist Bell', label: 'Drowned Bell of the Mist', x: 27.5, y: 100.5, prop: 'runestone', color: '#9fe0c8', scale: 0.85 },
          { role: 'bell3', short: 'Deep Bell', label: 'Drowned Bell of the Deep', x: 16.5, y: 106.5, prop: 'runestone', color: '#9fe0c8', scale: 0.85 },
        ],
        ambush: { monsters: [{ type: 'mist_heron', n: 2, hpMult: 0.55, atkMult: 0.75 }], msg: 'Mist Herons burst from the reeds to guard the bell!' },
        msg: 'The bell tolls under the water. The mist thickens and the fen answers.',
      },
      {
        type: 'boss',
        text: 'Break the Fog Wards, then defeat the Drowned Sovereign.',
        anchor: { x: 24.5, y: 103.5, r: 12 },
        spawns: [
          { role: 'boss', type: 'drowned_lantern', name: 'Drowned Sovereign', x: 24.5, y: 103.5, hpMult: 1.2, atkMult: 0.85, scaleMult: 1.5, speedMult: 0.9, elite: true, warded: true, color: '#9fe0c8', aggro: 11 },
          { role: 'ward', type: 'crystal_wisp', name: 'Fog Ward', x: 26.5, y: 102.5, hpMult: 5.0, atkMult: 0.65, scaleMult: 1.15, speedMult: 0.25, color: '#9fe0c8', aggro: 6 },
          { role: 'ward', type: 'crystal_wisp', name: 'Fog Ward', x: 22.5, y: 104.5, hpMult: 5.0, atkMult: 0.65, scaleMult: 1.15, speedMult: 0.25, color: '#9fe0c8', aggro: 6 },
        ],
        startMsg: 'The bells ring together! The Drowned Sovereign rises behind its Fog Wards — break the wards first!',
        wardsBrokenMsg: 'The Fog Wards burn away — the Drowned Sovereign is exposed!',
        textWarded: 'Fog Wards left: ',
      },
      {
        type: 'choice',
        text: 'Decide what to do with the drowned bell.',
        prompt: 'The Drowned Sovereign sinks back into the mire. A single small bell floats on the black water where it fell, and the fen waits on your word.',
        choices: [
          { id: 'sink', label: 'Let the drowned bell sink back into the fen', result: 'You ease the bell under the black water. It sinks without a sound, and the mist grows quiet and light.', bonus: { jobXp: 150 } },
          { id: 'carry', label: 'Carry the drowned bell back to the fen gate', result: 'You wrap the bell in your cloak. It hangs cold at your side and rings once when the wind blows.', bonus: { credits: 220 } },
        ],
      },
      { type: 'talk', npc: 'fenwarden', text: 'Return to Fenkeeper Wren at the edge of Whisperfen.' },
    ],
  },
];

export const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));
export const NPC_BY_ID = {
  gate: 'Gatekeeper Orin', fate: 'Fate Weaver Lyra', frostwarden: 'Frostwarden Sela', sunwarden: 'Sunwarden Kael',
  sporewarden: 'Sporekeeper Mael', tidewarden: 'Tidekeeper Neris',
  prismwarden: 'Prismkeeper Vela', thornwarden: 'Heathkeeper Brann', bonereach: 'Ossuary Warden Morn', emberwarden: 'Emberkeeper Rhys',
  galewarden: 'Stormkeeper Isolde', fenwarden: 'Fenkeeper Wren',
};

// Every point a quest cares about: givers, objects, anchors and spawn spots.
// Side activities (relic mounds, shrines) keep clear of these places.
export function questKeepClear() {
  const out = [];
  const add = (o) => { if (o && typeof o.x === 'number' && typeof o.y === 'number' && Number.isFinite(o.x) && Number.isFinite(o.y)) out.push({ x: o.x, y: o.y }); };
  for (const q of QUESTS) {
    const g = NPCS.find((n) => n.id === q.giver); if (g) add(g);
    const walk = (o, depth) => {
      if (!o || typeof o !== 'object' || depth > 6) return;
      add(o);
      for (const [k, v] of Object.entries(o)) { if (k === 'x' || k === 'y') continue; if (v && typeof v === 'object') walk(v, depth + 1); }
    };
    walk(q.steps, 0);
  }
  return out;
}

export function emptyQuestLog() { return { active: {}, done: [] }; }

export function ensureQuestLog(me) {
  if (!me) return;
  if (!me.quests || typeof me.quests !== 'object') me.quests = emptyQuestLog();
  if (!me.quests.active || typeof me.quests.active !== 'object') me.quests.active = {};
  if (!Array.isArray(me.quests.done)) me.quests.done = [];
}

export function questStatus(q, me) {
  if (!me) return 'locked';
  const log = me.quests || emptyQuestLog();
  if (log.done.includes(q.id)) return 'done';
  if (log.active[q.id]) return 'active';
  if ((me.level || 1) < q.minLevel) return 'locked-level';
  if (q.requires.some((r) => !log.done.includes(r))) return 'locked-quest';
  return 'available';
}

export function availableQuests(me) {
  if (!me) return [];
  return QUESTS.filter((q) => questStatus(q, me) === 'available').sort((a, b) => a.minLevel - b.minLevel);
}

export function activeQuests(me) {
  if (!me) return [];
  const log = me.quests || emptyQuestLog();
  return QUESTS.filter((q) => log.active[q.id]).map((q) => ({ quest: q, run: log.active[q.id] })).sort((a, b) => a.quest.minLevel - b.quest.minLevel);
}

// Best quest action available at an NPC: 'turnin' | 'available' | 'active' | null
export function npcQuestState(npcId, me) {
  if (!me) return null;
  const active = activeQuests(me);
  for (const { quest, run } of active) {
    const step = quest.steps[run.step];
    if (step && step.type === 'talk' && step.npc === npcId) return { kind: 'turnin', quest };
  }
  const avail = availableQuests(me).filter((q) => q.giver === npcId);
  if (avail.length) return { kind: 'available', quest: avail[0] };
  for (const { quest } of active) {
    if (quest.giver === npcId) return { kind: 'active', quest };
  }
  return null;
}

export function npcNearestQuestGiver(me) {
  // used by markers: returns npcId -> 'turnin' | 'available' | 'active'
  const out = {};
  for (const n of ['gate', 'fate', 'frostwarden', 'sunwarden', 'sporewarden', 'tidewarden', 'prismwarden', 'thornwarden', 'bonereach', 'emberwarden', 'galewarden']) {
    const st = npcQuestState(n, me);
    if (st) out[n] = st.kind;
  }
  return out;
}

export function currentStep(quest, run) {
  if (!quest || !run) return null;
  return quest.steps[run.step] || null;
}

// Live objective line + progress for the HUD tracker and quest journal.
export function stepStatus(step, run) {
  if (!step) return { text: '', sub: '', progress: null };
  const lit = (run && run.lit) || [];
  switch (step.type) {
    case 'sequence': {
      const left = step.order.filter((r) => !lit.includes(r));
      const next = step.objects.find((o) => o.role === left[0]);
      return {
        text: step.text,
        sub: `Order: ${step.clue} ${next ? '· Next: ' + next.short : ''}`,
        progress: step.order.length ? lit.length / step.order.length : null,
      };
    }
    case 'gather':
      return {
        text: step.text,
        sub: `${lit.length} / ${step.objects.length} ${step.doneWord || 'thawed'} · ${step.objects.filter((o) => !lit.includes(o.role)).map((o) => o.short).join(', ')}`,
        progress: step.objects.length ? lit.length / step.objects.length : null,
      };
    case 'interact':
      return { text: step.text, sub: `Find: ${step.object.label}`, progress: null };
    case 'defend': {
      const total = Math.round((step.duration || 0) * 1000);
      const timer = Math.max(0, Math.min(total, (run && run.timer) || 0));
      return {
        text: step.text,
        sub: timer > 0 ? `Hold the ring: ${Math.max(0, Math.ceil((total - timer) / 1000))}s left` : 'Find the marked ring to begin',
        progress: total ? timer / total : null,
      };
    }
    case 'escort':
      return { text: step.text, sub: `Lead to: ${step.dest.label}`, progress: null };
    case 'boss':
      return {
        text: step.text,
        sub: run && run.wards > 0 ? `${run.wards} ward${run.wards > 1 ? 's' : ''} still shield it` : 'Shield broken — strike now!',
        progress: null,
      };
    case 'chase':
      return { text: step.text, sub: 'Get close, then press F or click the echo', progress: null };
    case 'fish': {
      const f = FISH[step.fish];
      return {
        text: step.text,
        sub: `Catch: ${f ? f.name : step.fish} · press F at a shimmering pool, then F or Space on the bite`,
        progress: null,
      };
    }
    case 'choice':
      return { text: step.text, sub: 'Open the Journal (J) or the dialog to decide', progress: null };
    case 'talk': {
      const npcName = NPC_BY_ID[step.npc] || step.npc;
      return { text: step.text, sub: `Speak with ${npcName} (click or press F)`, progress: null };
    }
    default:
      return { text: step.text || '', sub: '', progress: null };
  }
}

// Marker position for a given step. Returns {x,y} or {npc} or null.
export function stepTarget(step, run) {
  if (!step) return null;
  const lit = (run && run.lit) || [];
  switch (step.type) {
    case 'talk': return { npc: step.npc };
    case 'sequence': {
      const nextRole = step.order.find((r) => !lit.includes(r));
      const o = step.objects.find((x) => x.role === nextRole) || step.objects[0];
      return o ? { x: o.x, y: o.y } : null;
    }
    case 'gather': {
      const o = step.objects.find((x) => !lit.includes(x.role));
      return o ? { x: o.x, y: o.y } : null;
    }
    case 'interact': return step.object ? { x: step.object.x, y: step.object.y } : null;
    case 'escort': return step.dest ? { x: step.dest.x, y: step.dest.y } : null;
    case 'defend': case 'boss': case 'chase': case 'fish': return step.anchor ? { x: step.anchor.x, y: step.anchor.y } : null;
    default: return null;
  }
}

// ------------------------------------------------------------------ runtime persistence helpers
export function makeQuestRun(q, saved, now) {
  const step = Math.max(0, Math.min(q.steps.length - 1, (saved && Number(saved.step)) | 0));
  return {
    step, startedAt: (saved && saved.startedAt) || now,
    lit: Array.isArray(saved && saved.lit) ? saved.lit.slice() : [],
    choice: (saved && saved.choice) || null,
    needsResume: false, active: false, timer: 0, wavesDone: 0, wards: 0, monsters: [], leaveT: 0, ambushDone: false,
    sx: 0, sy: 0, whiteoutUntil: 0, echo: null, echoT: 0, echoDir: 1, echoFlipAt: 0, caught: false, lastSelfAt: 0, cleared: false,
  };
}

export function loadQuestLog(saved, now) {
  const log = { active: {}, done: [] };
  if (saved && Array.isArray(saved.done)) log.done = saved.done.filter((id) => QUEST_BY_ID[id]);
  const src = (saved && saved.active) || {};
  for (const [qid, sv] of Object.entries(src)) {
    const q = QUEST_BY_ID[qid]; if (!q || log.done.includes(qid)) continue;
    const run = makeQuestRun(q, sv, now); run.needsResume = true; log.active[qid] = run;
  }
  return log;
}

export function storeQuestLog(log) {
  const active = {};
  for (const [qid, run] of Object.entries((log && log.active) || {})) {
    active[qid] = { step: run.step, startedAt: run.startedAt, lit: (run.lit || []).slice(), choice: run.choice || null };
  }
  return { active, done: ((log && log.done) || []).slice() };
}

// Compact live view sent to the browser in selfView.
export function questsView(log, level) {
  const active = {};
  for (const [qid, run] of Object.entries((log && log.active) || {})) {
    const q = QUEST_BY_ID[qid]; if (!q) continue;
    const st = q.steps[run.step] || {};
    let timer = 0, duration = 0;
    if (st.type === 'defend') { duration = Math.round((st.duration || 0) * 1000); timer = Math.max(0, Math.min(duration, Math.round(run.timer || 0))); }
    active[qid] = {
      step: run.step, startedAt: run.startedAt, lit: (run.lit || []).slice(), active: run.active ? 1 : 0,
      timer, duration, wave: run.wavesDone || 0, waves: st.waves ? st.waves.length : 0,
      wards: st.type === 'boss' ? (run.wards || 0) : 0, choice: run.choice || null,
    };
  }
  return { active, done: ((log && log.done) || []).slice() };
}

export function resolveTargetPos(target, npcs) {
  if (!target) return null;
  if (target.npc) {
    const n = (npcs || []).find((x) => x.id === target.npc);
    return n ? { x: n.x, y: n.y } : null;
  }
  return Number.isFinite(target.x) && Number.isFinite(target.y) ? target : null;
}
