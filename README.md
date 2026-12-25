# Aetherfall Online

**A starlit techno-fantasy MMORPG for the browser.** Eleven classes, up to three ascensions each, one shared world. Click to move, fight monsters in fourteen wild biomes, collect weapons and armor with unique spell effects, raise skeletons as a Necromancer, climb the four forms of the Novice up to Super Novice, hunt Alpha elites, play twenty-one scripted event quests, fish and gather for your field notes, forge new gear with Aether Shards, take hunting contracts from the Bounty Board, evolve your hero at Fate Weaver Lyra, face the Aether Leviathan with other players, and enter the Endless Rift at level 40 in a party of up to six, with touch controls on any phone or tablet.

All pixel art is generated with [Pixelforge](https://github.com/saldestechnology/pixelforge). The adaptive soundtrack is built with [Tone.js](https://tonejs.github.io/), and wild monster movement uses [Yuka](https://github.com/Mugen87/yuka).

| Class selection | Ascended preview |
| --- | --- |
| ![Class selection screen](docs/screenshots/class-select.jpg) | ![Cosmic Archon ascended preview](docs/screenshots/ascended-preview.jpg) |
| **World boss: Aether Leviathan** | **Co-op play with a Field Medic** |
| ![World boss fight](docs/screenshots/world-boss.jpg) | ![Two players and a heal ring](docs/screenshots/co-op.jpg) |
| **Ascension complete: Astral Mage** | **Comet Rain in the Cinder Foundry** |
| ![Ascension to Astral Mage](docs/screenshots/ascension.jpg) | ![Comet Rain skill effect](docs/screenshots/comet-rain.jpg) |
| **Frostspire Reach** | **Solstice Wastes and an Alpha elite** |
| ![Snowfields of Frostspire Reach](docs/screenshots/frostspire.jpg) | ![Dunes of Solstice Wastes and an Alpha Obsidian Colossus](docs/screenshots/solstice.jpg) |
| **The Aether Leviathan falls** | **Field guide (H)** |
| ![Boss defeated](docs/screenshots/boss-defeated.jpg) | ![How to play field guide](docs/screenshots/field-guide.jpg) |

<p align="center">
  <img src="docs/screenshots/mobile.jpg" alt="Aetherfall Online at 390 x 844" width="260">
  <br><em>Trimmed HUD at 390 × 844. Touch controls are one tap away with the phone button.</em>
</p>

## Features

- **Eleven classes with five skills each, 34 hero forms.** Every class evolves twice, for three forms each. Every class now knows a **fifth skill**, unlocked with the second form: Shield Bash, Arc Snare, Gravity Well, Aether Font, Crimson Veil, Snare Trap, Thunder Net, Earthbind Rune, Siphon Souls, Quick Nap and Bone Siphon. The new skills bring new mechanics: **stun** (a stunned monster cannot move or attack for 0.8–1.6 seconds), **leech** (heal for part of the damage dealt) and **Aether restore**. The **Novice** is the exception: it is a plain, plucky starter like a Super Novice, and it evolves **three times** — Novice → Wanderer → Seeker → **Super Novice** — with new skills at each tier: First Spark, Second Wind, Quick Nap, Lantern Flare and Super Novice Special.
- **Necromancer and its skeletons.** **Raise Dead** pulls a skeleton out of the dust. Skeletons follow you, pick the nearest wild monster and fight it on their own for 30 seconds, with your attack power and your kill credit. You command 2 skeletons, plus 1 for each ascension. **Legion of the Dead** bursts around you and calls two more to fill the ranks. Skeletons vanish when you fall or log out.
- **220 weapons and armor with unique effects.** Every piece carries its own spell: a weapon can cast **Fireball I** on attack, **Ice Lance V**, **Inferno Burst**, **Cinder Chain** or **Searing Drain**, and armor can answer a hit with thorns, a nova, a ward or a heal. 110 weapons and 110 armor pieces cover 12 schools (fire, frost, storm, void, light, nature, tide, star, forge, rune, venom, arcane) and spell levels I–V in four rarities (Common, Rare, Epic, Legendary). Wild monsters drop gear; Alphas always drop and the Aether Leviathan drops a legendary. **Trinkets** add a third slot: 23 hand-made charms with passives instead of a proc, such as **Comet Fragment** (+10% Attack, -8% skill cooldowns) or **Tideguard Shell** (+8% Defense, +5% Health). Dig a Relic Mound to find one. Press `G` to open your armory and equip, unequip or salvage gear for credits. See [Weapons & armor](#weapons--armor).
- **Runeforge and Aether Shards.** Wild monsters, Alphas, the world boss, Tide Chests, Relic Mounds and finished bounties give **Aether Shards**. Press `K` to open the Runeforge and spend shards and credits on a new weapon, armor piece or trinket near your level. Forged weapons and armor are Rare, Epic or Legendary, never Common; a forged trinket is always one you do not own yet. See [Runeforge](#runeforge).
- **Bounty Board.** Bounty Master Rook in Nexus Haven keeps three repeatable hunting contracts for you. Each contract names a monster and its zone. Kills in the right zone fill the bar; claim a finished contract at Rook for XP, Job XP, credits and Aether Shards, and a fresh contract takes its place. See [Bounty board](#bounty-board).
- **Endgame at level 40+: the Endless Rift, Heroic Mode and the Rift Cache.** **Riftkeeper Sera** in Nexus Haven opens **The Endless Rift**, a pocket arena south-east of the world map. Waves rise without end and grow harder: every fifth wave adds a **Hardened** echo elite and every tenth wave sends the **Rift Devourer** instead. Clear a wave for XP, Job XP, credits and **Rift Essence**; every fifth wave pays bonus Essence and Aether Shards. Spend 20 Rift Essence at Sera on a **Rift Cache**: 150 credits, 2 Aether Shards and one Rare-or-better weapon or armor piece near level 40. Turn on **Heroic Mode** at Sera to make Alphas and the Aether Leviathan hit 35% harder and take 25% less damage, for 80% more rewards, bonus Aether Shards and Rift Essence. See [Endgame](#endgame-lv-40).
- **Parties of up to 6 heroes.** Press `P` to invite any online hero by name. Party members within 16 tiles share 50% XP and Job XP and 30% credits from each other's kills, even without a hit, and show a green ring on the minimap. See [Party](#party).
- **Touch controls.** On phones and tablets an on-screen joystick and **Use**, **Target** and **Attack** buttons switch on by themselves. The phone button beside the minimap toggles them on any screen, and the game remembers your choice.
- **Shared real-time world.** A Node.js server runs the simulation and streams snapshots to every connected browser over WebSocket. Other players appear, move and fight beside you.
- **Sixteen zones.** A safe hub, fourteen wild biomes with level bands, level-banded monster spawns, and a world boss, plus **The Endless Rift**, a pocket arena for level 40+ heroes. Four biomes arrived with the graphics pass: **Prism Basin** (pink quartz flats and violet geode pools), **Thornmoor** (purple heather, peat and briar thickets), **The Bonereach** (pale bone barrens with golden ribcages) and **Emberleaf Wilds** (autumn woods with orange leaf litter and ponds). **Galewatch Heights** opens far east along the east road: storm-swept highlands with mountain tarns, storm hawks, storm rams and thunderheads. **Whisperfen** lies far south-west, down the south road past Solstice Wastes and then south along a lamp road: a mist-drowned fen with black pools, reeds and pale fog.
- **Thirty-four wild monster types.** Each zone has its own mix, from Mossbots to Bog Lurkers, Ash Revenants, Tide Oracles and Obsidian Colossi. The newer biomes add the Shardling, Briarling, Bone Hound, Emberfox, Squall Hawk, Storm Ram, Thunderhead, Mist Heron, Mire Brute and Drowned Lantern.
- **Alpha elites.** Every wild zone hides one Alpha monster with a golden aura: 2.4× health, 1.35× attack, 1.3× defense and 2.6× rewards. Alphas have a gold HP bar and a gold dot on the minimap.
- **Twenty-one scripted event quests.** Not kill-count tasks: wake singing stones in the right order, hold a ring against waves, break boss wards, chase a Rift Echo, escort a sprite through a whiteout, and decide each story's ending. The newer biomes each have their own keeper and quest: **The Crystal Lullaby** (Prism Basin), **The Heather Crown** (Thornmoor), **The Bone Regent** (The Bonereach), **The Ember Monarch** (Emberleaf Wilds), **The Gale Heart** (Galewatch Heights) and **The Drowned Bells** (Whisperfen). See [Event quests](#event-quests).
- **Fishing, gathering, Tide Chests, Relic Mounds and shrines.** Cast a line at shimmering pools in **ten** zones (40 fish species, including the geode pools of Prism Basin, the brine pools of The Bonereach, the high tarns of Galewatch Heights and the black pools of Whisperfen), pick glowing herb patches, and open one hidden Tide Chest in every wild zone. Dig the Relic Mound in any wild zone for credits and a trinket you do not own yet. Leave an offering at a zone shrine for a 5-minute blessing. New fish species and new size records pay a bonus. Your journal keeps a catch log, satchel and counts. See [Field activities](#field-activities).
- **Richer world graphics.** Pre-painted ground detail, soft prop light pools, layered shadows, bobbing characters, and a bevelled edge between tile families so zones read as layered ground. Bright biomes get slow cloud shadows that drift across the ground; dark biomes (Umbral Chasm, Gloamcap Hollow, The Bonereach) get a soft light pool around the hero. Animated event props, rings and activity spots, and quest markers on NPCs and the minimap.
- **Effekseer particle effects.** A transparent WebGL layer draws Effekseer effects over the world: golden ground rings for pings, quest completions, level-ups, respawns and elite kills; a dome ward for heals, wards, flasks and shields; rising firework sparks for level-ups, evolutions, quest completions, big skills and boss spawns; spark trails for hits and deaths; and a rising vortex for novas, boss slams, evolutions and boss spawns.
- **Living weather.** Snow falls in Frostspire Reach; warm sun dust drifts through Solstice Wastes; ember leaves tumble through Emberleaf Wilds; bone dust rises over The Bonereach; crystal glints and drifting petals fill Prism Basin and Thornmoor; driving rain, long wind streaks and sudden lightning flashes sweep Galewatch Heights; pale green haze, slow fog banks, light drizzle and drifting bog lights fill Whisperfen.
- **Adaptive soundtrack (Tone.js).** Every zone has its own theme with its own tempo, key, chords, melody and instruments: a calm hub chime, a plucked forest tune, a bell-led marsh, a driving foundry, a deep chasm drone, icy Frostspire bells, warm Solstice strings, a dark Gloamcap bell tune, a bright Tideglass pluck, a lydian Prism Basin bell, a dorian Thornmoor pluck, a slow phrygian Bonereach bell, a warm mixolydian Emberleaf pluck, a driving dorian Galewatch bell storm and a slow aeolian Whisperfen pluck. The music reacts to play: exploring is pad, bass and melody; a fight adds drums; a scripted event or the world boss adds a snare and a saw lead. Zone changes wait for the next bar line, so they never click.
- **Smarter wild monsters (Yuka).** Wild monsters steer with a seek force toward their target and a separation force from close neighbours. Packs curve toward you and spread around you instead of stacking on one line. Quest monsters and the boss keep their scripted movement.
- **RO-inspired play.** Click-to-move, click or `Space` to auto-attack, target-based skills, a hotbar, a flask, job levels, and a job-change style ascension at an NPC.
- **Co-op tools.** World chat, shared XP for players who damage the same monster, ally heals and wards, and boss announcements.
- **Pixelforge art pipeline.** Heroes, monsters, the boss, tiles and props are forged by reproducible Python scripts.

## Quick start

Requirements: Node.js 18 or newer.

```bash
npm install
npm start
```

Open <http://localhost:3000>. No build step is needed: the browser loads ES modules directly, and the server serves `public/` and `shared/`.

- Pick a class, name your hero and enter the world.
- Your hero token is saved in `localStorage`. Saved heroes live in `data/characters.json` (git-ignored, created at runtime).
- `npm run dev` restarts the server on file changes.
- `npm run check` syntax-checks the server, shared rules and client scripts.

## Controls

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` / arrow keys | Move |
| Left click ground | Walk there (the server finds the path) |
| Left click monster / `Space` | Select and auto-attack; you walk into range by yourself |
| `Tab` | Cycle to the next nearest monster |
| `1` – `5` | Class skills. If the target is out of range, the slot pulses and you walk closer, then cast |
| `R` | Drink an Aether Flask (+40% HP and +15% SP; refills for 30 credits when empty) |
| `F` | Interact with the nearest event object, quest NPC, Riftkeeper Sera, quest monster, fishing spot, herb patch, Tide Chest, Relic Mound or shrine (you walk there by yourself if it is far). While a line is in the water: cast, reel in on **Bite!**, or `Esc` to stop |
| `J` | Open the quest journal: active quests, objectives, stage details, available and locked quests |
| `G` | Open the armory: equipped weapon, armor and trinket, pack, equip / unequip / salvage |
| `K` | Open the Runeforge: spend Aether Shards and credits on a new weapon, armor piece or trinket |
| `P` | Open the party window: invite an online hero, view members, leave the party or remove a member |
| `E` | Open the Path of Ascension; use **Walk to Lyra** inside it if she is far away |
| `Enter` | Open world chat; `Enter` sends, `Esc` cancels |
| `Left click minimap` | Travel to a point on the map |
| `H` / `M` | Field guide / mute sound and music |
| `Esc` | Clear target or close the open window |

**Touch controls.** On a touch screen or a small screen with a coarse pointer, touch controls switch on at once: drag the round joystick at bottom left to move, and use the **Use** (interact, cast or reel in), **Target** and **Attack** buttons at bottom right. The phone button in the icon row beside the minimap toggles them on any screen, and the choice is saved in your browser. Tapping the world to walk, tapping a monster to attack and tapping hotbar slots still work.

## Event quests

Quest givers show a marker over their heads and on the minimap: `!` new quest, `…` quest in progress, `?` ready to turn in. The tracker on the left shows the current objective. Click a quest object, a quest monster or an NPC, or press `F` to interact. Every decision step opens a choice window.

| Quest | Giver | Level | Requires | Scripted events |
| --- | --- | --- | --- | --- |
| The Singing Stones | Gatekeeper Orin | 1 | — | Wake three stones in the carved order (Leaf, Sun, Moon); a wrong stone resets the sequence. Slimes ambush mid-puzzle. Escort the Awakened Sprite to the old waystone. |
| The Drowned Bell | Gatekeeper Orin | 6 | The Singing Stones | Ring the Drowned Bell beside a marsh pond, then hold the ring for 24 seconds against four waves. Choose: lay the spirit to rest, or take the bell's echo. |
| The Cinder Heart | Fate Weaver Lyra | 13 | The Drowned Bell | Wake the cold forge core. The Forge Warden rises behind two Anvil Wards: break both wards to drop its shield, then defeat the warden. Choose: free the spark, or keep it. |
| Echoes of the Rift | Fate Weaver Lyra | 21 | The Cinder Heart | Seal four rift anchors in pulse order (Sun, Moon, Star, Void). Void Sentinels ambush after the second seal. Catch the Rift Echo on its ring. Choose: close the rift, or bind the echo. |
| The Frozen Chorus | Frostwarden Sela | 26 | — | Thaw three ice tombs; wolves ambush from the ice. Escort the Frost Sprite to the Glacier Shrine while a whiteout sweeps the snowfields and ambushers close in. |
| The Sun Eater | Sunwarden Kael | 34 | The Frozen Chorus | Wake the Sun Obelisk. Shatter two Sun Mirrors to expose the Eclipse Herald, defeat it, then hold the obelisk for 20 seconds against three waves. Choose: shatter the Eclipse Core, or bind it to the obelisk. |
| The Lantern Cap | Sporekeeper Mael | 8 | — | Wake three lantern caps; sporelings ambush each one. Escort the Lantern Sprite to the Grove Heart while gloom moths dive in. Choose: plant the lantern seed, or keep it. |
| The Moonfin's Debt | Tidekeeper Neris | 16 | — | Catch the Silver Moonfin at a Tideglass fishing spot (its bite chance rises while the quest is active). Its song wakes the reef: hold the lagoon for 22 seconds against four waves. Choose: release the Moonfin, or keep it. |
| The Dreaming Grove | Sporekeeper Mael | 12 | The Lantern Cap | Ring four dream bells in the carved order (Dawn, Dusk, Star, Deep); a wrong bell resets the sequence and gloom moths ambush after the second. Break two Spore Lanterns to expose the Elder Cap Brute, defeat it, then choose: scatter the dream light, or bottle it. |
| The Lantern Thief | Gatekeeper Orin | 8 | The Drowned Bell | Catch the Lantern Thief as it darts around the Glasswater marsh. Relight the Glasswater Beacon and hold it for 22 seconds against four waves. Choose: share the beacon flame, or keep it. |
| The Ashen Accord | Fate Weaver Lyra | 15 | The Cinder Heart | Stamp the three foundry seals in the order on the brass plate (Bellows, Anvil, Kiln); a wrong seal resets the sequence and two Ember Mechs ambush after the second. Break two Coal Heralds to expose the Ash King, defeat it, then choose: quench the Ash Crown, or wear it. |
| The Icebound Oath | Frostwarden Sela | 28 | The Frozen Chorus | Thaw three oath stones across the Frostspire snowfields; frost wolves ambush from the snow at each of the first two. Break two Ice Mirrors to expose the Winter Regent, defeat it, then choose: break the oathbrand, or take it. |
| The Tide Oracle | Tidekeeper Neris | 22 | The Moonfin's Debt | Gather three sunken pearls on the north reef; Tide Oracles rise at each one. Break two Echo Pearls to expose the Tide Oracle, defeat it, then choose: let the prophecy fade with the tide, or keep its pearl. |
| The Ember Choir | Fate Weaver Lyra | 17 | The Ashen Accord | Catch the Ash Revenant on its ring. Silence two Ember Voices to expose the Choir Master, defeat it, then choose: let the ember choir go dark, or take its ember for your lantern. |
| The Reed Nest | Gatekeeper Orin | 10 | The Lantern Thief | Wake the glowing Reed Nest in the south-east marsh. Lead the Lurker Hatchling to the Reed Shallows while Bog Lurkers and a Thorn Drone ambush; choose: let the hatchling go free, or take it to Orin. |
| The Crystal Lullaby | Prismkeeper Vela | 10 | — | Gather the three tuning shards in Prism Basin; shardlings ambush at each shard. Chase the Shard Thief down in its ring. Choose: set the Heart Shard back in the Prism Heart, or keep it. |
| The Heather Crown | Heathkeeper Brann | 17 | — | Cut the three briar knots around the heath shrine; briarlings ambush at each knot. Hold the Heath Shrine for 24 seconds against four waves. Choose: hang the heather crown on the shrine, or take it. |
| The Bone Regent | Ossuary Warden Morn | 25 | — | Wake the ossuary tablet under the ribs of The Bonereach. Break the two Rib Wardens to expose the Bone Regent and defeat it. Choose: lay the bone crown in the dust, or take it. |
| The Ember Monarch | Emberkeeper Rhys | 32 | — | Light the three autumn pyres in order (Gold, Red, Ash); Emberfoxes ambush after the second. Break the two Cinder Wisps to expose the Ember Monarch and defeat it. Choose: let the ember fire fall as new leaves, or keep an ember seed. |
| The Gale Heart | Stormkeeper Isolde | 25 | — | Gather the three storm vanes across the Galewatch highlands; squall hawks ambush after the first two. Break the two Storm Anchors to expose the Gale Sovereign and defeat it. Choose: let the gale heart break and the storm blow out to sea, or bind the gale heart to the vanes. |
| The Drowned Bells | Fenkeeper Wren | 33 | — | Ring the three drowned bells across Whisperfen; mist herons ambush after the first two. Break the two Fog Wards to expose the Drowned Sovereign and defeat it. Choose: let the drowned bell sink back into the fen, or carry it back to the fen gate. |

Event rules:

- Quest objects, rings, sprites and markers are streamed from the server and draw above the world with their own glow, labels and minimap dots.
- Quest monsters belong to the player who summoned them and only that player can damage them. They give quest credit, not normal loot or XP.
- Warded bosses take only 12% damage until their wards break.
- Progress is saved per step. After a death, an escort stage resets to its start, while defend, boss and chase stages restart. A disconnect pauses the stage.
- While a player is in a boss, defend, chase or escort stage, wandering zone monsters ignore that player so event adds cannot ruin the scene.

## Field activities

These side activities work in every state of the game and save with your hero.

- **Fishing.** Shimmering ripples on a water edge mark a fishing spot. Stand on the bank and press `F` to cast. After a few seconds the fish bites: a gold **Bite!** bar shows and a ping sounds. Press `F` or `Space` within the window to reel it in. Reeling too early, moving, taking damage or pressing `Esc` loses the fish. Fishing spots sit in the Verdant Circuit pond, Glasswater Marsh, Gloamcap Hollow, Tideglass Shore, Thornmoor, Emberleaf Wilds, the **geode pools of Prism Basin**, the **brine pools of The Bonereach**, the **high tarns of Galewatch Heights** and the **black pools of Whisperfen**.
- **Fish pools (40 species).** Forest: Pond Minnow, Glass Perch, Glimmer Koi, Emerald Koi. Marsh: Pond Minnow, Glass Perch, Marsh Pike, Bog Sturgeon, Mire Gar. Gloamcap Hollow: Pond Minnow, Glass Perch, Lantern Eel, Sporefin, Dreamspore Ray. Tideglass Shore: Tide Sardine, Pearl Bream, Reef Angel, Coral Seahorse, Silver Moonfin, Storm Marlin. Thornmoor: Heather Carp, Moor Pike, Peat Burbot, Briar Gar. Emberleaf Wilds: Cinder Carp, Emberfin, Leaf Goldfish, Phoenix Koi. Prism Basin: Prism Tetra, Opal Koi, Geode Catfish, Spectrum Arowana. The Bonereach: Bone Minnow, Marrow Eel, Pale Sturgeon, Wraithfin. Galewatch Heights: Gale Dace, Peak Smelt, Cloudfin Ray, Thunder Eel. Whisperfen: Mist Minnow, Fen Bream, Reed Pike, Lantern Carp. Rarer fish pay more credits and XP. The first catch of each species pays 4× credits and 3× XP. Each species also keeps your **best size record**; a new record pays 25% extra credits. `Angler's Lure`, `Prism Heart Shard` and the Shrine of Reeds raise your luck for rare and epic fish.
- **Foraging.** A glowing patch stands in every wild zone (two to three per zone: Dewcap Herb, Glowreed Stalk, Gloamcap Spore, Tideglass Bloom, Prism Bud, Heather Bell, Gravebloom, Embercap, Stormbell, Mistbloom). Press `F` beside it to gather. The patch hides while it regrows (45–55 seconds).
- **Tide Chests.** One golden chest hides in each of the fourteen wild zones. Open it for credits, XP, job XP, 1–2 Aether Shards and a 50% chance of an Aether Flask. It washes back in after 4 minutes.
- **Relic Mounds.** One fresh earth mound hides in each of the fourteen wild zones. Press `F` to dig: you get credits, XP, job XP, 1–2 Aether Shards, plus a **trinket you do not own yet** (it equips if your trinket slot is empty, otherwise it goes to your pack). When you own all 23 trinkets, a mound pays bonus credits instead. A mound takes about 2.5 minutes to rise again. Relic mounds and shrines keep clear of quest areas. All field spots (fishing spots, forage patches, Tide Chests, relic mounds and shrines) stay at least 1.6 tiles from trees, crystals and other props, and at least 3 tiles from lamp posts.
- **Shrines.** Every wild zone has one named shrine (Shrine of Roots, Reeds, Spores, Tides, Sparks, Rifts, Snows, Noon, Prisms, Heather, Bones, Embers, Gales and Mists). Press `F` to make an offering of **25 + 2 × your level credits** and receive a **5-minute blessing**, for example +10% XP, +35% rare fish luck, +3 Aether per second, -12% skill cooldowns or +10% Attack. A blessing is saved with your hero. The offering is refused if you do not have enough credits.
- **Field notes.** The journal (`J`) lists your catch log (with best sizes), satchel, chest, relic, offering and bounty counts, and your active blessing.

## Bounty board

**Bounty Master Rook** stands beside the Waygate plaza in Nexus Haven. Every hero holds **three contracts** (press `F` or click him to open the board).

- A contract names **one wild monster and its zone**, for example `Slay 7 Shardling in Prism Basin`. Contracts come from zones near your level, and the monsters are never more than a little above you.
- Kills of that monster in that zone count toward the contract. **Alphas count as their base monster.** Kills in another zone do not count. Your journal (`J`) shows the same three contracts with progress bars.
- When a contract is full, go back to Rook and press **Claim bounty**. It pays **XP, Job XP, credits and Aether Shards** (1–4 shards, more for higher zones). A fresh contract fills the empty slot.
- Contracts and progress are saved with your hero. The board refills to three contracts when you log in.

## Runeforge

Press `K` (or use the hammer button in the HUD) to open the Runeforge.

- **Aether Shards** come from wild monsters (28% chance of 1), Alphas (1–2), the Aether Leviathan (10), Tide Chests (1–2), Relic Mounds (1–2) and claimed bounties (1–4). The HUD shows your shard total next to credits.
- Three recipes: **Forge a Weapon**, **Forge Armor** and **Forge a Trinket**. The cost in shards and credits rises with your level (at Lv 30: 8 shards and 340 credits for a weapon or armor piece, 11 shards and 550 credits for a trinket).
- Forged weapons and armor are within five item levels of your level and are **Rare, Epic or Legendary, never Common**.
- A forged trinket is always one you do not own yet. If every trinket is already owned, the forge refuses and charges nothing.
- A forged piece equips at once if its slot is empty; otherwise it goes to your pack (or is salvaged for credits if the pack is full).

## Endgame (Lv 40+)

**Riftkeeper Sera**, Keeper of the Endless Rift, stands beside the Waygate plaza in Nexus Haven at (51.3, 47.0). Press `F` beside her or click her to open the Endless Rift window. Both the Rift and Heroic Mode need **level 40**; a lower hero is refused with a message.

- **The Endless Rift.** Sera sends you to a pocket arena found far south-east on the world map. The first wave rises after a short delay and each cleared wave brings the next. A wave has 2 creatures, plus 1 more every two waves, up to 6; they are level 42 and higher, with more health, attack and defense each wave. Rift creatures belong to you alone: other players cannot hit them or take their rewards. Common rift creatures are Void Sentinels, Aether Wyrms, Obsidian Colossi, Thunderheads, Drowned Lanterns, Mire Brutes, Squall Hawks and Emberfoxes. **Every fifth wave adds a Hardened echo elite**; **every tenth wave sends the Rift Devourer** (an Aether Wyrm) in place of the echo.
- **Wave rewards.** Clearing a wave pays XP (180 + 40 × wave), Job XP (60 + 12 × wave), credits (90 + 25 × wave) and **1 Rift Essence**, plus 2 Aether Shards on every fifth wave and bonus Essence on milestones: **5 Essence on waves that are a multiple of 5** and **10 Essence on waves that are a multiple of 10**. Each kill also pays its own XP, credits and drops, scaled up with the wave.
- **Ending a run.** The run ends when you fall, leave the arena or log out. Your best wave, run count, Rift Essence and Heroic setting save with your hero. You return to Nexus Haven when you leave or fall.
- **Heroic Mode.** Toggle it at Sera. Alphas and the Aether Leviathan hit you 35% harder and take 25% less damage from you. In return they pay 80% more XP, Job XP and credits, give 2 extra Aether Shards and 2 Rift Essence for an Alpha (4 shards and 5 Essence for the Leviathan). A gold `Heroic` chip shows in the HUD while the mode is on, and the boss bar adds `· Heroic`.
- **Rift Cache.** Spend 20 Rift Essence at Sera for 150 credits, 2 Aether Shards and one Rare-or-better weapon or armor piece near level 40. It equips at once if the slot is empty, otherwise it goes to your pack.
- The arena floor is rune, void and stone tiles. It has no wild spawns, field spots or props, and no monsters can reach it from outside.

## Party

Press `P` or use the people button in the icon row beside the minimap to open the party window.

- Type the exact name of an online hero and press **Invite**. The hero has 60 seconds to accept or decline; an invite prompt appears at the top of their screen and in their party window.
- A party holds up to **6 heroes**. The hero who starts it is the leader. If the leader leaves, leadership passes to another member; the last member leaving closes the party. The leader can remove any other member with **Remove**.
- **Party share.** Members within 16 tiles of a kill share it even without hitting the monster: 50% of its XP and Job XP and 30% of its credits, with a `Party share` toast. Heroes who damage the same monster still share its full reward with a 20% bonus.
- The party panel at top left lists the members and their health. Party members show a green ring on the minimap. Logging out leaves the party, and a leader who logs out passes leadership on.

## Classes

| Base class | Role | First ascension | Second ascension | Skills (five per class; the last one unlocks at Tier II) |
| --- | --- | --- | --- | --- |
| Vanguard | Blade & Bulwark | Riftblade | Astral Paladin | Rend Slash, Guard Pulse, Rift Charge, Judgement Star, **Shield Bash** (stun) |
| Gearmancer | Arcane Engineer | Cybermancer | Machine Oracle | Arc Bolt, Overclock Nova, Drone Barrage, Singularity Engine, **Arc Snare** (stun) |
| Starweaver | Astral Mage | Astral Mage | Cosmic Archon | Star Shard, Comet Rain, Nebula Prison, Supernova, **Gravity Well** (area stun) |
| Field Medic | Nano Cleric | Chrono Cleric | Seraph Engineer | Pulse Bolt, Nano Mend, Chrono Ward, Seraph Protocol, **Aether Font** (heal + Aether restore) |
| Nightblade | Void Assassin | Void Stalker | Phantom Sovereign | Twin Fangs, Smoke Step, Void Mark, Thousand Cuts, **Crimson Veil** (leech) |
| Aether Scout | Primal Marksman | Aether Ranger | Nova Huntress | Piercing Shot, Volley, Starlight Arrow, Nova Rain, **Snare Trap** (stun) |
| Stormcaller | Tempest Conduit | Tempest Adept | Thunder Sovereign | Chain Arc, Squall Ring, Thunder Step, Maelstrom, **Thunder Net** (area stun) |
| Runeguard | Rune-clad Bulwark | Rune Warden | Colossus Warden | Rune Strike, Aegis Rune, Rune Quake, Skyfall Rune, **Earthbind Rune** (area stun) |
| Soulbinder | Spirit Conjurer | Pactweaver | Eternal Shepherd | Veil Lance, Spirit Nova, Haunt Step, Soulstorm, **Siphon Souls** (leech) |
| Novice | Jack of All Trades | Wanderer / Seeker | Super Novice | First Spark, Second Wind, Quick Nap (heal + Aether restore), Lantern Flare, Super Novice Special |
| Necromancer | Bone Caller | Bone Caller | Lich Ascendant | Grave Spear, Raise Dead, Grave Burst, Legion of the Dead, **Bone Siphon** (leech) |

Each class knows five skills: two unlock at Tier I, two at Tier II and one at Tier III. The new Tier II skill brings a new mechanic: **stun** (the target cannot move or attack for 0.8–1.6 seconds; bosses ignore stuns), **leech** (heal for 40–50% of the damage dealt) or an **Aether restore**. The **Novice** unlocks First Spark at Tier I, Second Wind and Quick Nap at Tier II, Lantern Flare at Tier III and Super Novice Special at Tier IV; it is the only class with a third ascension. Ascension needs all three requirements and must happen beside **Fate Weaver Lyra** in Nexus Haven:

| Ascension | Level | Job level | Credits |
| --- | --- | --- | --- |
| Tier I → Tier II | 8 | 5 | 150 |
| Tier II → Tier III | 20 | 10 | 500 |
| Tier III → Tier IV (Novice only) | 30 | 14 | 800 |

## Weapons & armor

Monsters drop weapons and armor. Alphas always drop a piece and the Aether Leviathan drops a legendary. A drop goes to your pack; if the slot is empty it equips at once. The pack holds 30 pieces; a drop that does not fit is salvaged for credits.

- **Weapons** add Attack. On an attack, a weapon may cast its spell:
  - **bolt** — hits your target (for example `Fireball I`).
  - **blast** — hits your target and every foe within 2.7 tiles.
  - **nova** — hits every foe within 2.9 tiles of you.
  - **chain** — hits your target and arcs to up to 3 foes within 4.5 tiles.
  - **drain** — hits your target and heals you for 40% of the damage.
- **Armor** adds Defense and Health. When a monster hits you, armor may cast its spell:
  - **thorns** — reflects damage at the attacker.
  - **burst** — hits every foe within 2.8 tiles of you.
  - **ward** — grants an absorb shield.
  - **mend** — restores health.

Each spell has a level from I to V and a chance and cooldown shown on the item. Common, Rare, Epic and Legendary pieces scale the stats and the spell chance. The catalog is built in `shared/gear.js`: 12 schools × proc shapes × 5 levels, 220 items in total, each with a unique name and a unique spell.

### Trinkets (third slot)

Trinkets are hand-made items with a **passive** instead of a proc spell. Relic Mounds in the wild zones give you a trinket you do not own yet; the first one equips at once. They add flat stats or a passive bonus, and their bonuses stack with a shrine blessing:

| Trinket | Rarity | Lv | Passive |
| --- | --- | --- | --- |
| Lucky Pebble | Common | 4 | +12 Health |
| Mossy Idol | Common | 8 | +3 Defense, +1.2 Aether per second |
| Angler's Lure | Uncommon | 10 | +30% rare fish luck |
| Golden Clover Coin | Uncommon | 12 | +15% credits |
| Sunstone Core | Uncommon | 13 | +3 Attack, +8 Aether, +5% XP |
| Heatherwind Feather | Uncommon | 14 | +10% move speed |
| Stormglass Pendant | Rare | 16 | +4 Attack, +15% gear proc chance |
| Tidal Compass | Rare | 17 | +8% credits, +12% rare fish luck, +4% move speed |
| Scholar's Lantern | Rare | 18 | +18 Aether, +8% XP |
| Tideguard Shell | Rare | 20 | +8% Defense, +5% Health |
| Stormbound Bolt | Epic | 21 | +5 Attack, +12 Aether, +3% Attack |
| Prism Heart Shard | Epic | 22 | +6% XP, +20% rare fish luck |
| Emberheart Charm | Epic | 24 | +6 Attack, +30 Health, +4% Attack, heal 3% Health on a kill |
| Rootbound Knot | Epic | 25 | +8% Health, +2 Aether per second |
| Clockwork Gear | Epic | 26 | -10% skill cooldowns |
| Vampire Fang | Epic | 28 | heal 5% Health on a kill |
| Little Bone Crown | Epic | 30 | +9 Attack, +6 Defense, +40 Health |
| Starlight Lens | Epic | 31 | +8% XP, -6% skill cooldowns |
| Emberleaf Pin | Epic | 32 | +6% move speed, -6% skill cooldowns |
| Aetherforged Core | Legendary | 34 | +8 Attack, +6 Defense, +6% Attack, +6% Defense |
| Endless Flask | Legendary | 36 | flasks restore 25% more HP and SP |
| Comet Fragment | Legendary | 38 | +10% Attack, -8% skill cooldowns |
| Leviathan Scale | Legendary | 40 | +12% Health, +10% Defense, +10% gear proc chance |

## World

| Zone | Level | Notes |
| --- | --- | --- |
| Nexus Haven | Safe | Hub with Fate Weaver Lyra, Gatekeeper Orin, Bounty Master Rook and Riftkeeper Sera. Monsters cannot enter or attack inside it. |
| Verdant Circuit (north) | 1–5 | Mossbot, Glitch Slime, Crystal Wisp, Thorn Drone |
| Glasswater Marsh (east) | 6–12 | Thorn Drone, Rune Hound, Thicket Golem, Crystal Wisp, Bog Lurker |
| Cinder Foundry (south) | 13–20 | Ember Mech, Rune Hound, Thicket Golem, Void Sentinel, Ash Revenant |
| Umbral Chasm (west) | 21–30 | Void Sentinel, Aether Wyrm, Ember Mech, and the world boss |
| Frostspire Reach (north along the east road) | 26–33 | Frostfang Wolf, Aurora Wisp, Glacier Golem; snow, ice and glacier tiles |
| Solstice Wastes (west along the south road) | 34–40 | Dune Stalker, Mirage Djinn, Obsidian Colossus; sand, sandstone and obsidian tiles |
| Gloamcap Hollow (north along the west road) | 8–15 | Sporeling, Gloom Moth, Cap Brute; glowing mycelium, spore pools and giant mushrooms |
| Tideglass Shore (south along the east road) | 16–24 | Tide Crab, Reef Serpent, Brine Wraith, Tide Oracle; pearl-sand shore, reef shallows and a fishing lagoon |
| Prism Basin (east, beside the hub) | 9–15 | Shardling, Rune Hound, Crystal Wisp; pink and lilac quartz, violet geode pools and crystal spires |
| Thornmoor (west) | 16–23 | Briarling, Thorn Drone, Bog Lurker, Gloom Moth; purple heather, peat, briar thickets and bog pools |
| The Bonereach (south) | 24–31 | Bone Hound, Ash Revenant, Void Sentinel, Aether Wyrm; pale bone ground, marrow soil and ribcage arches |
| Emberleaf Wilds (far north) | 31–38 | Emberfox, Frostfang Wolf, Aurora Wisp, Crystal Wisp; orange leaf litter, golden fern, autumn trees and ponds |
| Galewatch Heights (far east along the east road) | 25–32 | Squall Hawk, Storm Ram, Thunderhead; heather and moss highlands, mountain tarns, runestones and crystal outcrops |
| Whisperfen (far south-west, south of Solstice Wastes along the lamp road) | 33–40 | Mist Heron, Mire Brute, Drowned Lantern; moss and peat fen, black pools, reeds, mushrooms and glow-trees |
| The Endless Rift (pocket arena, far south-east) | 40+ | Riftkeeper Sera's arena for the Endless Rift. Rune, void and stone floor; no wild monsters, field spots or props |

Ten NPCs mark the wild zones: **Frostwarden Sela** at the Frostspire trailhead, **Sunwarden Kael** at the Solstice trailhead, **Sporekeeper Mael** in Gloamcap Hollow, **Tidekeeper Neris** at Tideglass Shore, **Prismkeeper Vela** in Prism Basin, **Heathkeeper Brann** in Thornmoor, **Ossuary Warden Morn** in The Bonereach, **Emberkeeper Rhys** at the Emberleaf trailhead, **Stormkeeper Isolde** at the Galewatch trailhead and **Fenkeeper Wren** at the Whisperfen lamp road. Gatekeeper Orin now points to all fourteen roads. Each keeper of the newer biomes also gives the event quest of their biome: Vela (Prism Basin), Brann (Thornmoor), Morn (The Bonereach), Rhys (Emberleaf Wilds), Isolde (Galewatch Heights) and Wren (Whisperfen). **Bounty Master Rook** keeps the Bounty Board in Nexus Haven, beside the Waygate plaza, and **Riftkeeper Sera** keeps the Endless Rift there.

**Alpha elites** — one per wild zone: Alpha Thorn Drone (Verdant Circuit), Alpha Thicket Golem (Glasswater Marsh), Alpha Ember Mech (Cinder Foundry), Alpha Aether Wyrm (Umbral Chasm), Alpha Glacier Golem (Frostspire Reach), Alpha Obsidian Colossus (Solstice Wastes), Alpha Cap Brute (Gloamcap Hollow), Alpha Brine Wraith (Tideglass Shore), Alpha Shardling (Prism Basin), Alpha Briarling (Thornmoor), Alpha Bone Hound (The Bonereach) Alpha Emberfox (Emberleaf Wilds), Alpha Storm Ram (Galewatch Heights) and Alpha Mire Brute (Whisperfen). Elites look larger, glow gold, show a gold health bar and an `Alpha … · Elite` label, and give 2.6× XP, job XP and credits. With **Heroic Mode** on, an Alpha hits 35% harder, takes 25% less damage and pays 80% more rewards, 2 extra Aether Shards and 2 Rift Essence.

**World boss: Aether Leviathan** — Lv 35, 12,000 HP, guards the Umbral Chasm. It stamps a 4.6-tile shockwave every few seconds and bites players in melee range. It respawns 180 seconds after death. The boss bar at the top of the HUD shows its health or the respawn countdown for everyone online, and adds `· Heroic` while Heroic Mode is on. In Heroic Mode the Leviathan hits 35% harder, takes 25% less damage and pays 80% more rewards, 4 extra Aether Shards and 5 Rift Essence.

Monsters near the hub side of a zone are weaker; deeper monsters are stronger. Defeated monsters respawn near where they died. Dying costs 5% of your credits and returns you to Nexus Haven.

## Art pipeline (Pixelforge)

The generated PNGs in `public/assets/` and the fonts in `public/fonts/` are committed, so playing the game needs only Node.js. To regenerate the art:

```bash
git clone https://github.com/saldestechnology/pixelforge tools/pixelforge
python3 -m venv .venv
.venv/bin/pip install -e tools/pixelforge
npm run forge
```

`npm run forge` runs, in order:

| Script | Output |
| --- | --- |
| `tools/forge_tiles.py` | `public/assets/tiles.png` — 30 isometric ground tile types (256 × 960) |
| `tools/forge_heroes.py` | `public/assets/heroes.png` — 11 classes × 3 forms × 3 animation frames, plus a fourth form for the Novice (34 forms, 3400 × 300) |
| `tools/forge_summons.py` | `public/assets/summons.png` — the raised skeleton, 3 animation frames (300 × 100) |
| `tools/forge_monsters.py` | `public/assets/monsters.png` (34 monsters, 3400 × 300) and `public/assets/boss.png` (Aether Leviathan) |
| `tools/forge_props.py` | `public/assets/props/*.png` — 22 pieces of scenery (including the autumn tree, prism, ribcage and briar) |

`tools/art_common.py` holds the shared Pixelforge palette, materials and rendering helpers. The scripts were built against Pixelforge commit `f364063`.

## Project layout

```
server.js             Authoritative server: Express static hosting, WebSocket gameplay, saves
shared/game-data.js   Shared rules: classes, skills, map, zones, monsters, progression
shared/quests.js      Event quest definitions and quest-log helpers (shared by server and client)
shared/activities.js  Fish pools, forage patches, relic mounds, shrines, spot placement and field notes
shared/gear.js       220 weapons and armor with unique spell procs, 23 trinkets, rarities, drop rolls and Runeforge recipes
shared/bounties.js   Bounty Board: contract rolls, kill credit, claims and the saved contract view
shared/endgame.js    Endless Rift waves and rewards, Heroic Mode rules and party limits
public/
  index.html          App shell, HUD, modals
  css/style.css       Sci-fantasy UI
  css/fonts.css       Local font faces
  js/main.js          Connection, input, state, skills, effects
  js/render.js        Canvas renderer: world, sprites, effects, minimap
  js/ui.js            HUD, creation screen, chat, tooltips, evolution UI, armory window
  js/audio.js         Web Audio sound effects and ambient loop
  js/music.js         Tone.js adaptive soundtrack: zone themes and combat layers
  js/themes.js        Music theme data: tempo, scales, chords, melodies, drums
  js/effects.js       Effekseer particle layer on an overlay WebGL canvas
  fx/                 Effekseer effect files and textures (samples from effekseer/ResourceData)
  vendor/Tone.js      Tone.js 15.1.22 (vendored, MIT) for the soundtrack
  vendor/effekseer/   EffekseerForWebGL 1.70e runtime (vendored, MIT) for the particle layer
  assets/             Pixelforge-generated sprites and tiles
  fonts/              Cinzel, Chakra Petch and Outfit web fonts
shared/vendor/yuka.module.js  Yuka 0.7.8 (vendored, MIT) for monster steering
tools/art_common.py   Pixelforge palette, materials and helpers
tools/forge_*.py      Art generators
docs/screenshots/     Images used in this README
data/                 Runtime save file (git-ignored)
```

## Technical notes

- The server owns all game state: movement and pathfinding, cooldowns, damage, monster AI, respawns, XP and saves, so a modified client cannot cheat the rules.
- Both libraries are vendored in the repository and run offline: the server imports Yuka (`shared/vendor/yuka.module.js`), and the browser loads Tone.js (`public/vendor/Tone.js`) before the game module. If Tone.js does not start, the old synth drone plays instead.
- Snapshots go out every 150 ms. Inputs from the client are movement keys, move-to points, target commands and skill requests.
- Effect layers: the Effekseer web runtime (`public/vendor/effekseer/effekseer.min.js` and `effekseer.wasm`) loads five sample effects from `/fx/*.efkefc` and draws them on `#fx-canvas` (above the 2D world canvas, below the HUD). Effect positions come from `renderer.worldToScreen`, so they follow the camera and zoom. Each effect has a time limit and fades out. If WebGL or the runtime is not available, the layer stays off and the game plays as before.
- Party XP: players who damaged the same monster within the last 25 seconds share its XP, job XP and credits, with a 20% bonus when more than one player helped. In addition, party members within 16 tiles of a kill share 50% of its XP and Job XP and 30% of its credits even without a hit. Parties are kept in server memory: 6 heroes at most, invites expire after 60 seconds, and logout leaves the party.
- Endgame: the Rift and Heroic Mode open at level 40 (`shared/endgame.js`). Rift creatures carry an owner and only that hero can damage them; they vanish when the run ends. Heroic Mode multiplies damage against Alphas and the Aether Leviathan and their rewards on the server, so a modified client cannot bypass it.
- Summons: Necromancer skeletons live only on the server and only in memory (they are not saved). Each tick they seek the nearest wild monster within 9.5 tiles of themselves or of their owner, walk to it, and hit it every 1.1 seconds for 42% of the owner's attack. Their hits count as the owner's damage, so the owner gets the XP, credits and gear drops. Skeletons do not start fights while the owner stands in Nexus Haven, ignore other players' quest monsters, disappear when the owner dies or logs out, and expire after 30 seconds.
- Chat is rate-limited, cut to 160 characters and cleaned of control characters before broadcast. Names must be 2–14 letters, numbers or underscores, and hero names are unique.

## Testing notes

- Endgame, party and touch controls (scripted WebSocket checks): `node tools/preview/test_endgame.mjs` (a local helper that is not part of the repository) passed all 41 checks. Data checks: Rift and Heroic Mode open at level 40, party cap 6, Riftkeeper Sera stands walkable in Nexus Haven, the arena is its own `rift` zone with rune, void and stone tiles and 437 of 437 floor sample points walkable, wave 1 has 2 scaled creatures, every 5th wave adds a Hardened echo, every 10th sends the Rift Devourer, and the wave rewards match (1 Essence per wave, 5 on wave 5, 10 on wave 10 with 2 Aether Shards; Heroic ×0.75 damage dealt, ×1.35 damage taken, ×1.8 rewards, +2 Alpha / +5 boss Essence). Live with four scripted heroes: a level 20 hero was refused the Rift and Heroic Mode; party invite by name, offline-name message, accept, duplicate invite message, leave, decline, re-invite, invite of a hero already in a party, leader kick and last-member leave all worked; Sera turned Heroic Mode on for a level 40 hero; a Rift Cache took 20 Rift Essence and paid 150 credits, 2 Aether Shards and a gear piece, and a hero with 0 Essence was refused; the Rift teleported the hero to the arena centre, spawned 2 owner-only Rift creatures at level 42, paid 220 XP / 72 JP / 115 credits / 1 Rift Essence for wave 1 plus kill rewards and saved best wave 1, started wave 2 on its own with 2 stronger creatures, and leaving returned the hero to Nexus Haven and removed the remaining creatures; walking out of the arena ended the run and removed its creatures; a party member who did not hit a wild monster still got the `Party share` toast with credits and Job XP; a Heroic Alpha kill showed `(Heroic)` and paid +2 Rift Essence and bonus Aether Shards. `npm run check`, `node tools/preview/test_quest.mjs 21`, `test_quest.mjs 17`, `test_activities.mjs`, `test_more.mjs` and `test_forge.mjs` passed.
- Endgame, party and touch controls (browser): a level 40 Astral Paladin fixture beside Riftkeeper Sera in Nexus Haven at 1024 × 693 showed Sera's name and title label, the touch joystick and Use / Target / Attack buttons (touch mode saved in the browser) and the new icon buttons. Pressing `F` (dispatched key event) opened **The Endless Rift** window with Best wave 7, Rift Essence 34, Runs 3 and Heroic OFF. Clicking **Turn Heroic Mode ON** turned it on, and clicking **Enter the Endless Rift** moved the hero to the arena: the HUD showed the zone `The Endless Rift` with `Lv 40+`, the `Heroic` chip, the Rift bar `Wave 1 · 2 creatures left · Best wave 7`, Rift Void Sentinel and Rift Thunderhead at level 42, the rune floor grid and the minimap. The party window showed 2 / 6 with SeraTester as leader and DawnWarden (accepted by a second WebSocket hero), Remove and Leave party buttons, and the roster panel; the invite was sent by typing the name and clicking Invite. Leaving the party emptied it, and the phone button hid the touch UI and saved `0`. A synthetic touch drag on the joystick moved the hero 4.4 tiles in 1.2 s, and releasing the stick stopped it. The console showed no script errors (only AudioContext and WebGL warnings). A real finger drag, wave 5/10 elites and the Rift Devourer, the Leviathan in Heroic Mode, the Rift Cache in the browser, the invite prompt and the phone-sized layout were not viewed this round.

Event quests were checked end to end with a scripted WebSocket bot (`node tools/preview/test_quest.mjs 1..15`, a local helper that is not part of the repository): accept, every stage, wrong-order resets, ambushes, wards, waves, chase, escort, fishing, whiteout, each choice bonus, completion, and save/resume across a server restart. All fifteen quests passed (quests 10–15 with the new classes and monsters), and quests 1–6 passed again after the new zones were added.

- New content (scripted WebSocket checks): The Lantern Cap, The Moonfin's Debt and The Dreaming Grove passed every stage. Fishing was checked with `node tools/preview/test_activities.mjs` and in quest 8: casting, the Bite! window, reeling too early (no catch), reeling on the bite, catch log, first-catch species bonus, cancel by moving and by `Esc`, splash effects. Foraging, pick-clean restock, Tide Chests and looted-chest lockout were checked, and the field log survived a server restart. The scripted bots are not in the repository.
- New content (browser): created a new hero and saw Gloamcap Hollow and Tideglass Shore rendered with their tiles, props, weather, zone banners, minimap dots for spots, and the zone HUD. Checked the updated field guide, the journal Field notes section with catch log and satchel, and one full catch at the Verdant pond (F to cast, gold Bite! bar, F to reel, catch toast and catch log update). `Esc` cancelled a cast. The console showed no errors. The quest dialogs and scripted event scenes of quests 7–9 were not viewed in the browser; the Ascension panel note for Gloamcap Hollow was also seen in the HUD.
- New content (scripted WebSocket checks): The Lantern Thief (Runeguard, Tier I), The Ashen Accord (Stormcaller, Tier III) and The Icebound Oath passed every stage: accept, wrong-order resets, ambushes, waves, boss wards and exposure, each choice bonus (Job XP), turn-in and rewards. `npm run check` and `node tools/preview/test_activities.mjs` passed; quests 1 and 3 passed again.
- New content (browser): the creation screen showed 8 class cards in a 4 × 2 grid at 1024 × 693 and a single column at 390 × 844 with no sideways scroll. Selecting Stormcaller and Runeguard showed their tier I–III sprites, skill icons (including the new tempest and hammer glyphs) and ascension chains. A new Stormcaller hero was created and entered the world; its hotbar showed all four skills and Squall Ring cast with its ring effect. A Runeguard Tier III hero fixture stood in the world, showed the new Rune Strike / Aegis Rune / Rune Quake / Skyfall Rune hotbar, and Aegis Rune cast with a shield and ward effect. The Gatekeeper Orin, Fate Weaver Lyra and Frostwarden Sela quest dialogs listed The Lantern Thief, The Ashen Accord and The Icebound Oath with their rewards. The console showed no errors. The quest scenes of quests 10–12 and the new bosses were not viewed in the browser.
- New content (scripted WebSocket checks): The Tide Oracle, The Ember Choir and The Reed Nest passed every stage: accept, ambushes, the chase, the escort and its ambush, boss wards and exposure, each choice bonus (Job XP), turn-in and rewards. Quests 2 and 8 passed again, and `npm run check` and `node tools/preview/test_activities.mjs` passed. The world now spawns 126 monsters, including 3 Bog Lurkers in Glasswater Marsh, 3 Ash Revenants in Cinder Foundry and 3 Tide Oracles at Tideglass Shore.
- New content (browser): the three new monster types spawned in their zones and were rendered in the world (Bog Lurkers in Glasswater Marsh and Tide Oracles at Tideglass Shore were clear on screen; an Ash Revenant stood beside the hero in a busy Cinder Foundry fight). The monster sheet loaded at 2400 × 300 (24 columns) and the console showed no errors. The quest scenes of quests 13–15 and their bosses were not viewed in the browser.
- New content (scripted WebSocket checks): `node tools/preview/test_gear.mjs` (a local helper that is not part of the repository) checked the catalog (220 items: 110 weapons and 110 armor; 220 unique ids, names and proc spells) and the live game: gear equipped on login, Attack/Defense/Health bonuses on the hero, a weapon proc cast on attack (Ice Lance V, with its name floating over the hero), an armor proc cast when hit (Arcane Ward III) that granted a shield, equipping from the pack, unequipping, salvage paying credits, gear surviving a reconnect, and a wild monster drop going to the pack. The Soulbinder was checked as the ninth class with three tiers and four skills; all four skills cast and dealt damage. `npm run check`, `test_activities.mjs` and quests 1 and 15 passed again.
- New content (browser): the creation screen showed 9 class cards in a 3 × 3 grid at 1024 × 693 and one column at 390 × 844 with no sideways scroll. Selecting Soulbinder showed its tier chain, lore and four skills. An Eternal Shepherd (Soulbinder Tier III) hero stood in Nexus Haven with the new sprite, portrait and four-skill hotbar. The armory window (`G`) showed the stat totals with the gear bonus, the equipped weapon and armor, and five pack items with rarity, stats and proc text. Clicking Equip swapped the weapon (Attack 124.1 → 111.1; the old weapon returned to the pack), and Salvage paid 5 credits and removed the item. The hero sheet loaded at 2700 × 300 (27 forms), and the console showed no errors. Weapon and armor proc animations, gear drops, the armory window on a phone-sized screen and the new help section were not viewed in the browser.
- New content (scripted WebSocket checks): `node tools/preview/test_newclasses.mjs` (a local helper that is not part of the repository) checked the data and the live game: 11 classes, 34 hero forms mapped to sheet columns 0–33, `heroes.png` at 3400 × 300 and `summons.png` at 300 × 100. On the Novice it checked that Tier III is Seeker, that Super Novice Special is locked there and spends no Aether, that the third ascension needs level 30, job 14 and 800 credits, that it yields Super Novice with higher stats, that Super Novice cannot evolve again, and that Super Novice Special casts and deals damage. On the Necromancer it checked Raise Dead (1 skeleton, 24 Aether, appears beside the owner), a second Raise Dead after the cooldown, Legion of the Dead filling the ranks to 4, the cap message at 4 skeletons with no Aether spent, skeletons defeating a wild monster on their own while the player stands still, skeleton hit events credited to the owner, skeletons vanishing on logout, and a skeleton expiring after 30.1 s. `npm run check`, `test_activities.mjs` and quests 1, 13 and 15 passed again.
- New content (browser): the creation screen showed 11 class cards in 3 columns at 1024 × 693 (the list scrolls; the footer no longer overlaps the cards) and one column at 390 × 844 with no sideways scroll and no clipped cards. Selecting Novice showed four tier buttons (I Base to IV Super), the four-step chain with level 30 / job 14 / 800 credits on tier IV, all four skills and the Super Novice sprite; selecting Necromancer showed three tiers, the four skills with the new skull icon and the Lich Ascendant sprite. A Super Novice fixture in Nexus Haven showed the new sprite, portrait, the title "Super Novice · Master of Every Trade", the IV / IV ascension chain with "Final form achieved" and the four-skill hotbar. A Necromancer fixture in Verdant Circuit pressed 2 (Raise Dead) and 4 (Legion of the Dead): three skeletons appeared, walked to nearby monsters and a "Defeated Crystal Wisp" toast showed their kill. The hero sheet loaded at 3400 × 300 and the skeleton sheet at 300 × 100; the console showed no errors. Ascent by Lyra, skeleton expire and vanish animations, the Novice's Second Wind and Lantern Flare effects, the armory on a phone-sized screen and the updated help text were not viewed in the browser.
- New content (scripted checks): `npm run check`, `node tools/preview/test_activities.mjs` (22 checks), `node tools/preview/test_newclasses.mjs` (42 checks) and quest 1 passed. Quest 1 timed out once at the walk back to Gatekeeper Orin, then passed all 20 checks on a rerun. A data check confirmed 13 zones, 49 activity spots (new fish in Thornmoor and Emberleaf, new forage in all four new biomes, one chest in each), and the server `[spawn]` log showed 15–16 monsters in each new biome. The four new NPCs stand in their zones and no quest coordinate, quest NPC or boss zone changed.
- New content (browser): fixture heroes in Prism Basin, Thornmoor, The Bonereach and Emberleaf Wilds at 1024 × 693 showed the zone banner and HUD name, the new tiles, the new props (prism spires, briars, ribcages, autumn trees), monster sprites with the `Alpha … · Elite` label, and the new zones on the minimap. The `F` prompt appeared for Heather Bell Patch, Gravebloom Patch and Embercap Patch; the Prism Bud Cluster prompt was not seen. A Necromancer in The Bonereach raised three skeletons. The tile sheet loaded at 256 × 960, the monster sheet at 2800 × 300, and the four new props loaded. Verdant Circuit was viewed again to check the old map with the new edge shading and cloud shadows. The console showed no errors (only the browser's AudioContext warning). Fishing, chest opening, the new music themes by ear, the hero light in Gloamcap Hollow and Umbral Chasm, the weather in motion, the new field guide text and the mobile layout were not checked this round.
- New content (scripted WebSocket checks): the four new biome quests passed end to end with `node tools/preview/test_quest.mjs`: **The Crystal Lullaby** (16 checks: three tuning shards with shardling ambushes, Shard Thief chase, choice bonus +70 JP, turn-in rewards), **The Heather Crown** (17 checks: three briar knots with briarling ambushes, Heath Shrine hold with four waves, choice bonus +100 JP, turn-in rewards), **The Bone Regent** (14 checks: ossuary tablet, two Rib Wardens, warded boss, wards-broken message and float, choice bonus +130 JP, turn-in rewards) and **The Ember Monarch** (21 checks: wrong pyre resets the order, Gold then Red then Ash with an Emberfox ambush, two Cinder Wisps, warded boss, choice bonus +180 JP, turn-in rewards). `npm run check` and quests 1 and 13 passed again. A local data helper confirmed that every quest object, boss spawn and turn-in of the four new quests is walkable and inside its biome.
- New content (browser): Prismkeeper Vela's dialog showed her new intro line, **The Crystal Lullaby** with `NEW EVENT`, the summary and the rewards (440 XP, 210 Job XP, 150 credits). Clicking Accept quest started the quest: the tracker showed the first objective and 3 tuning shard entities appeared in the snapshot. With a level 12 hero, Vela offered her quest while the three higher-level keepers stayed locked. The quest scenes of quests 16–19 and the dialogs of Brann, Morn and Rhys were not viewed in the browser.
- New content (scripted checks): `npm run check`, `node tools/preview/test_more.mjs` (68 checks), `test_activities.mjs` (22 checks), `test_gear.mjs` (33 checks), `test_newclasses.mjs` (41 checks) and quests 1 (19 checks) and 18 (14 checks) passed. `test_more.mjs` checked the data (17 trinkets with unique ids and named passives, 220 weapons and armor unchanged, 26 fish with 14 new species, fishing spots at the Prism Basin geode pools and The Bonereach brine pools, one Relic Mound and one shrine in each wild zone with no spot within 5 tiles of a quest point, every spot at least 1.6 tiles from props and 3 tiles from lamps, five skills for every class) and the live game: trinket bonuses on login (Health 931 = 887 × 1.05, Defense 43.3 = 40.1 × 1.08), Relic Mound dig (credits, new trinket in the pack, toast, no second dig), shrine offering (85 credits at level 30, blessing with 5-minute duration, refused without credits), a Prism Tetra catch with a best-size record and first-catch bonus, the fifth skills Arc Snare (stun float) and Crimson Veil (heal from damage dealt), and digs, shrines, trinket and blessing surviving a reconnect. `test_newclasses.mjs` was updated for the fifth skill and the ascension panel now lists every skill a new form unlocks.
- New content (browser): a Gearmancer fixture in Verdant Circuit beside the Shrine of Roots and the forest Relic Mound at 1360 × 860 showed the five-skill hotbar, the "F — Offering: Shrine of Roots" and "F — Dig: Relic Mound" prompts, and the Relic Mound label. The Arc Snare tooltip showed "Stun 1s". The armory (`G`) showed the Trinket slot card (Little Bone Crown), pack trinkets with Equip and Salvage, and the Aether total. The journal (`J`) field notes showed the counts (6 fish, 2 herbs, 2 chests, 1 relics, 1 offerings), catch log best sizes, satchel and the blessing with "3 min left". Pressing `F` at the Relic Mound gave the toast "You dig out the Relic Mound: +94 credits · +120 XP · +40 JP. You dig up Endless Flask!", and the save then held 734 credits, 2 digs and the new trinket in the pack. The console showed no script errors (one 502 for a resource during reload). The Relic Mound drawing itself was partly hidden by a lamp prop on screen, and new spot art in other zones, live fishing records, trinket salvage, the phone layout and the updated help text were not viewed.

- Prop clearance fix: Relic Mounds and shrines now stay at least 1.6 tiles from every decorative prop and at least 3 tiles from every lamp post (the quest keep-out radius for these spots is 5 tiles). The mound and shrine of a zone are picked as a pair, so every zone still gets one of each. `npm run check` and `node tools/preview/test_more.mjs` (70 checks) passed; the two new checks confirm that all 24 spots meet the prop and lamp limits (nearest prop 1.81 tiles, nearest lamp 3.77 tiles) and that the map has lamp posts. `node tools/preview/test_activities.mjs` (22 checks) passed again. In the browser at 1360 × 860, the forest Relic Mound (now at 36.5, 15.5) and the Shrine of Roots stood on open grass with the "F — Dig: Relic Mound" and "F — Offering: Shrine of Roots" prompts showing, and no prop covered either one. Relic mounds and shrines in the other eleven zones were not viewed in the browser.

- Spot prop clearance: fishing spots, forage patches and Tide Chests now use the same prop rule as Relic Mounds and shrines: at least 1.6 tiles from every decorative prop and at least 3 tiles from every lamp post. The map now has 77 field spots (23 fishing, 18 forage, 12 Tide Chests, 12 Relic Mounds, 12 shrines). Tideglass Shore has 5 fishing spots (was 6); all other zones keep their spot counts. `npm run check` passed. `node tools/preview/test_more.mjs` (71 checks) and `node tools/preview/test_activities.mjs` (22 checks) passed; the clear-placement checks now cover all 77 spots and confirm 0 spots closer than 1.6 tiles to a prop, 0 spots closer than 3 tiles to a lamp (nearest prop 1.70 tiles, nearest lamp 3.05 tiles), 2 or more fishing spots in each of the 8 fishing zones, 2 or more forage patches in each of the 8 foraging zones, and one Tide Chest in each of the 12 wild zones. The moved spots were not viewed in the browser.

- Forge & bounties: added the Runeforge (`shared/gear.js`: `forgeCost`, `forgeRoll`), the Bounty Board (`shared/bounties.js`), Bounty Master Rook in Nexus Haven, Aether Shards (save, HUD chip, drops from monsters, Tide Chests, Relic Mounds and bounties), 6 new trinkets (23 total) and 6 new fish species (32 total). `npm run check` passed. `node tools/preview/test_forge.mjs` (a local helper, 77 checks) passed: catalogs (23 trinkets, 32 fish, 243 items); forge costs rise with level (at Lv 30 a weapon costs 8 shards and 340 credits, a trinket 11 shards and 550 credits); 3,200 forge rolls always gave a weapon or armor of the right slot, never Common and within 5 item levels of the hero level; Rook stands in Nexus Haven; contracts for Lv 1-40 were distinct, fair (monsters within 8 levels of the hero) and carried names, zones and rewards; kills in the wrong zone did not count, a finished contract stopped counting and an unfinished contract could not be claimed. Live: shards loaded from the save and a hero without saved bounties got three contracts; forging a weapon (Blaze Lance, Rare Lv 29), armor (Snow Brigandine, Legendary Lv 25) and a trinket (Rootbound Knot, Epic Lv 25) equipped at once and charged the exact cost; a second forged trinket (Little Bone Crown) went to the pack; a hero without shards was refused with the cost named and kept their credits; with every trinket owned the forge refused and charged nothing; shards, credits, forged gear and bounties survived reconnect; two Mossbot kills filled a saved contract and the board announced it; a claim away from Rook was refused; after walking to Rook the claim paid +40 XP, +20 JP, +12 credits and +1 shard, was counted in field notes and a fresh contract replaced it; an unfinished contract was refused at Rook. `test_more.mjs` (72 checks), `test_activities.mjs` (22 checks), `test_gear.mjs` (33 checks) and `test_newclasses.mjs` (41 checks) passed again.
- Forge & bounties (browser): a Lv 20 fixture hero beside Bounty Master Rook in Nexus Haven showed the HUD shard chip (42), the Rook NPC label and the new hammer button. Pressing `K` opened the Runeforge with 42 shards, 4,200 credits and three Forge buttons; clicking Forge on the weapon spent 6 shards and 240 credits, equipped Anvil Hammer (Rare Lv 19, +12 Attack, Forge Nova III) and the armory (`G`) showed it. Pressing `F` opened Rook's Bounty Board with one contract ready to claim (6 / 6), one in progress (3 / 7) and one at 0 / 8; clicking Claim bounty paid 36 credits and 1 shard, and the board refreshed to 0 of 3 ready with a fresh contract in the slot. The journal (`J`) showed the Bounties section with progress bars and rewards. The console showed no errors. Rook's hover prompt, the phone layout, the help text and contracts for other zones were not viewed in the browser.
- Galewatch Heights: added a thirteenth wild biome far east along the east road, with three new monsters (Squall Hawk, Storm Ram, Thunderhead), an Alpha Storm Ram, the NPC Stormkeeper Isolde, the quest **The Gale Heart**, 3 fishing spots, 2 forage patches, a Tide Chest, a Relic Mound and the Shrine of Gales; 4 new fish (36 species); Galewatch contracts on the Bounty Board; driving (rain, wind streaks and a lightning flash) and a dorian bell theme. `npm run check` passed. `node tools/preview/test_quest.mjs 20` passed all 18 checks (accept, three storm vanes with squall hawk ambushes after the first two, two Storm Anchors, warded Gale Sovereign, wards-broken toast and float, choice bonus +140 JP, turn-in, completion toast and credits), and `node tools/preview/test_activities.mjs` (22 checks), `node tools/preview/test_more.mjs` (72 checks) and `node tools/preview/test_forge.mjs` (78 checks) passed. A shot-placement fix: after quest areas are kept clear, Prism Basin had only one free land tile, so the pair fallback now also allows a 2-tile gap to another field spot; Prism Basin keeps its Relic Mound and gains the Shrine of Prisms at 69.5, 53.5. The map has 87 field spots (28 fishing, 20 forage, 13 chests, 13 mounds, 13 shrines), 0 spots closer than 1.6 tiles to a prop or 3 tiles to a lamp, and 0 mounds or shrines within 5 tiles of a quest point. The server `[spawn]` log showed 17 monsters in Galewatch Heights. Monster art: the sheet is 3100 x 300 (31 columns); the 28 old columns are pixel-identical to the previous sheet.
- Galewatch Heights (browser): a Lv 30 Astral Paladin fixture at 1024 x 693 in Galewatch Heights showed the HUD zone name `Galewatch Heights` with its subtitle and level band, Stormkeeper Isolde with her name and title label, monster sprites around the road, the `Alpha Storm Ram · Elite` label at the bottom left, the stone east road, highland tiles and props, the rain and wind particles, and the minimap. The console showed no script errors (only AudioContext and WebGL driver warnings). The quest scenes (storm vanes, Gale Sovereign, choice dialog), the field spots and camp prompts, the soundtrack by ear, the weather in motion and the phone layout were not viewed this round.
- Whisperfen: added a fourteenth wild biome in the far south-west, down the south road past Solstice Wastes and then south along a new lamp road (monsters Lv 33–40), with three new monsters (Mist Heron, Mire Brute, Drowned Lantern), an Alpha Mire Brute, the NPC Fenkeeper Wren, the quest **The Drowned Bells**, 3 fishing spots, 2 forage patches, a Tide Chest, a Relic Mound and the Shrine of Mists; 4 new fish (40 species); Whisperfen contracts on the Bounty Board; weather (pale haze, slow fog banks, light drizzle and drifting bog lights) and a slow aeolian pluck theme. The map is a moss and peat fen with black pools, reeds, mushrooms and glow-trees. No existing quest point or NPC changed zone (0 quest point zone mismatches). `npm run check` passed. `node tools/preview/test_quest.mjs 21` passed all 18 checks (accept, three drowned bells with mist heron ambushes after the first two, two Fog Wards, warded Drowned Sovereign, wards-broken toast and float, choice bonus +150 JP, turn-in, completion toast and credits), and `node tools/preview/test_quest.mjs 17` passed again (the Thornmoor keeper stays at 5.6, 48.4). `node tools/preview/test_activities.mjs`, `node tools/preview/test_more.mjs` and `node tools/preview/test_forge.mjs` passed all checks. The map has 95 field spots (31 fishing, 22 forage, 14 chests, 14 mounds, 14 shrines), 0 spots closer than 1.6 tiles to a prop or 3 tiles to a lamp, and 0 mounds or shrines within 5 tiles of a quest point. The server `[spawn]` log showed 17 monsters in Whisperfen. Monster art: the sheet is 3400 x 300 (34 columns); the 31 old columns are pixel-identical to the previous sheet.
- Whisperfen (browser): a Lv 44 Astral Paladin fixture at 1024 x 693 in Whisperfen showed the HUD zone name `Whisperfen` with its subtitle and level band, Fenkeeper Wren with her name and title label, Mist Heron and Mire Brute sprites, the `Alpha Mire Brute · Elite` label with its gold health bar, the black pool, the moss and peat tiles, mushroom and glow props, drifting bog lights and the minimap. The console showed no script errors (only AudioContext and WebGL driver warnings). The quest scenes (drowned bells, Drowned Sovereign, choice dialog), the field spots and camp prompts, the soundtrack by ear, the weather in motion and the phone layout were not viewed this round.
- Old content: the creation screen, quest dialog, Accept button, quest tracker, quest tooltips and the forest quest glade were checked in an earlier pass; the other zone events were not viewed in the browser.

The game was developed and checked in Chromium at 1024 × 693, plus one layout check at 390 × 844.

- Played through the browser: character creation, movement, click-to-move, minimap travel, targeting, auto-attack, kills and level-ups, chat, field guide, sound toggle, flask, death and respawn, reload persistence, reconnect after a server restart, and Starweaver's skills.
- Ascension to Tier II was done in the browser. Tier III was checked in the same flow with a temporary save at level 20, job level 10 and enough credits.
- Multiplayer was checked with a scripted second WebSocket player: visibility, online count, chat, ally heal and disconnect.
- The world boss was killed by a scripted test hero while the browser watched from the arena: boss bar updates, AOE shockwave, death message, rewards and respawn countdown were checked.
- New content was checked in the browser: minimap travel into Frostspire Reach and Solstice Wastes, zone HUD and banners, the three monster types per new zone (Frostfang Wolf, Aurora Wisp, Glacier Golem, Dune Stalker, Mirage Djinn, Obsidian Colossus), weather particles, the new scenery, and both trailhead NPCs.
- Alpha elites were checked with the hover tooltip (Alpha Glacier Golem and Alpha Obsidian Colossus) and a scripted WebSocket hero killed Alpha Glacier Golem: 2,520 HP and 1,872 XP / 754 JP / 359 credits (2.6× rewards). The other four Alpha elites were not killed.
- Tone.js soundtrack (after the change): Tone.js 15.1.22 loaded from `/vendor/Tone.js`; a real click started the audio context and the transport; the hub theme played on the title screen and after joining. Minimap travel into Verdant Circuit switched the theme to Verdant Circuit at 92 BPM on the next bar line, and combat raised the music layer to 1. Layer 2 ran without errors. `M` set the music gain to 0 and back to 0.9, and the old drone did not start. The console showed no errors.
- Yuka steering (after the change): a scripted WebSocket hero walked into Verdant Circuit, a Mossbot chased and hit the hero 3 times, and the hero killed it in 4.3 s. Quest 1 (The Singing Stones) passed its full WebSocket test again after the change; quests 2–6 were not rerun.
- Sound was not auditioned by ear; audio state, note scheduling and mute values were checked through the browser, not listening. The mobile layout fits, but the game has no touch controls.
- Effekseer layer (after the change): all five effects (`ring`, `burst`, `fireworks`, `tornado`, `ward`) loaded in the browser with the 1.70e runtime and the console showed no errors. A real `cast:nova` event from the server produced the tornado effect and a real `cast:flask` event produced the ward dome; the effects drew over the world and under the HUD. Effect sizes and fade times were measured from canvas pixels at 1024 × 693. Hit, death, level-up, quest-done, evolve, boss-spawn, respawn, splash and ping effects were wired to their events but were not all seen in live play; the larger quest scenes and boss fight were not replayed.

## Credits

- [Pixelforge](https://github.com/saldestechnology/pixelforge) by saldestechnology — sprite, tile and prop generation.
- [Tone.js](https://tonejs.github.io/) 15.1.22 (MIT License) — adaptive soundtrack, vendored at `public/vendor/Tone.js`.
- [Yuka](https://github.com/Mugen87/yuka) 0.7.8 (MIT License) — monster steering on the server, vendored at `shared/vendor/yuka.module.js`.
- [Effekseer](https://github.com/effekseer/Effekseer) — particle effects. The browser runtime is EffekseerForWebGL 1.70e (MIT License), vendored at `public/vendor/effekseer/`. The effect files in `public/fx/` are samples from [effekseer/ResourceData](https://github.com/effekseer/ResourceData) (MIT License): `ring` is Simple_Ring_Shape1, `burst` is Simple_Turbulence_Particles, `fireworks` is Simple_Turbulence_Fireworks, `tornado` is ForceFieldTornado and `ward` is Barrior03.
- Fonts: Cinzel, Chakra Petch and Outfit (SIL Open Font License).
