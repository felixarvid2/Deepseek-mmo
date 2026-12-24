# Aetherfall Online

**A starlit techno-fantasy MMORPG for the browser.** Six classes, two ascensions each, one shared world. Click to move, fight monsters in seven zones, hunt Alpha elites, play six scripted event quests, evolve your hero at Fate Weaver Lyra, and face the Aether Leviathan with other players.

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
  <br><em>Trimmed HUD at 390 × 844 (desktop-first game, no touch controls).</em>
</p>

## Features

- **Six classes, three forms each.** Every class evolves twice, for 18 hero forms in total, with new names, titles, stats and a new skill at each tier.
- **Shared real-time world.** A Node.js server runs the simulation and streams snapshots to every connected browser over WebSocket. Other players appear, move and fight beside you.
- **Seven zones.** A safe hub, six wild zones with level bands, level-banded monster spawns, and a world boss.
- **Fifteen wild monster types.** Each zone has its own mix, from Mossbots to Frostfang Wolves, Dune Stalkers and Obsidian Colossi.
- **Alpha elites.** Every wild zone hides one Alpha monster with a golden aura: 2.4× health, 1.35× attack, 1.3× defense and 2.6× rewards. Alphas have a gold HP bar and a gold dot on the minimap.
- **Six scripted event quests.** Not kill-count tasks: wake singing stones in the right order, hold a ring against waves, break boss wards, chase a Rift Echo, escort a sprite through a whiteout, and decide each story's ending. See [Event quests](#event-quests).
- **Richer world graphics.** Pre-painted ground detail, soft prop light pools, layered shadows, bobbing characters, zone weather in every wild zone (fireflies and pollen, marsh mist and spores, foundry embers, void dust, snow and whiteouts, heat haze), animated event props and rings, and quest markers on NPCs and the minimap.
- **Living weather.** Snow falls in Frostspire Reach; warm sun dust drifts through Solstice Wastes.
- **Adaptive soundtrack (Tone.js).** Every zone has its own theme with its own tempo, key, chords, melody and instruments: a calm hub chime, a plucked forest tune, a bell-led marsh, a driving foundry, a deep chasm drone, icy Frostspire bells and warm Solstice strings. The music reacts to play: exploring is pad, bass and melody; a fight adds drums; a scripted event or the world boss adds a snare and a saw lead. Zone changes wait for the next bar line, so they never click.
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
| `1` – `4` | Class skills. If the target is out of range, the slot pulses and you walk closer, then cast |
| `R` | Drink an Aether Flask (+40% HP and +15% SP; refills for 30 credits when empty) |
| `F` | Interact with the nearest event object, quest NPC or quest monster (you walk there by yourself if it is far) |
| `J` | Open the quest journal: active quests, objectives, stage details, available and locked quests |
| `E` | Open the Path of Ascension; use **Walk to Lyra** inside it if she is far away |
| `Enter` | Open world chat; `Enter` sends, `Esc` cancels |
| `Left click minimap` | Travel to a point on the map |
| `H` / `M` | Field guide / mute sound and music |
| `Esc` | Clear target or close the open window |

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

Event rules:

- Quest objects, rings, sprites and markers are streamed from the server and draw above the world with their own glow, labels and minimap dots.
- Quest monsters belong to the player who summoned them and only that player can damage them. They give quest credit, not normal loot or XP.
- Warded bosses take only 12% damage until their wards break.
- Progress is saved per step. After a death, an escort stage resets to its start, while defend, boss and chase stages restart. A disconnect pauses the stage.
- While a player is in a boss, defend, chase or escort stage, wandering zone monsters ignore that player so event adds cannot ruin the scene.

## Classes

| Base class | Role | First ascension | Second ascension | Skills (Tier I → II → III) |
| --- | --- | --- | --- | --- |
| Vanguard | Blade & Bulwark | Riftblade | Astral Paladin | Rend Slash, Guard Pulse, Rift Charge, Judgement Star |
| Gearmancer | Arcane Engineer | Cybermancer | Machine Oracle | Arc Bolt, Overclock Nova, Drone Barrage, Singularity Engine |
| Starweaver | Astral Mage | Astral Mage | Cosmic Archon | Star Shard, Comet Rain, Nebula Prison, Supernova |
| Field Medic | Nano Cleric | Chrono Cleric | Seraph Engineer | Pulse Bolt, Nano Mend, Chrono Ward, Seraph Protocol |
| Nightblade | Void Assassin | Void Stalker | Phantom Sovereign | Twin Fangs, Smoke Step, Void Mark, Thousand Cuts |
| Aether Scout | Primal Marksman | Aether Ranger | Nova Huntress | Piercing Shot, Volley, Starlight Arrow, Nova Rain |

Each row lists the four skills unlocked across the three tiers: two at Tier I, one at Tier II and one at Tier III. Ascension needs all three requirements and must happen beside **Fate Weaver Lyra** in Nexus Haven:

| Ascension | Level | Job level | Credits |
| --- | --- | --- | --- |
| Tier I → Tier II | 8 | 5 | 150 |
| Tier II → Tier III | 20 | 10 | 500 |

## World

| Zone | Level | Notes |
| --- | --- | --- |
| Nexus Haven | Safe | Hub with Fate Weaver Lyra and Gatekeeper Orin. Monsters cannot enter or attack inside it. |
| Verdant Circuit (north) | 1–5 | Mossbot, Glitch Slime, Crystal Wisp, Thorn Drone |
| Glasswater Marsh (east) | 6–12 | Thorn Drone, Rune Hound, Thicket Golem, Crystal Wisp |
| Cinder Foundry (south) | 13–20 | Ember Mech, Rune Hound, Thicket Golem, Void Sentinel |
| Umbral Chasm (west) | 21–30 | Void Sentinel, Aether Wyrm, Ember Mech, and the world boss |
| Frostspire Reach (north along the east road) | 26–33 | Frostfang Wolf, Aurora Wisp, Glacier Golem; snow, ice and glacier tiles |
| Solstice Wastes (west along the south road) | 34–40 | Dune Stalker, Mirage Djinn, Obsidian Colossus; sand, sandstone and obsidian tiles |

Two new NPCs mark the outer zones: **Frostwarden Sela** at the Frostspire trailhead and **Sunwarden Kael** at the Solstice trailhead. Gatekeeper Orin now points to all six roads.

**Alpha elites** — one per wild zone: Alpha Thorn Drone (Verdant Circuit), Alpha Thicket Golem (Glasswater Marsh), Alpha Ember Mech (Cinder Foundry), Alpha Aether Wyrm (Umbral Chasm), Alpha Glacier Golem (Frostspire Reach) and Alpha Obsidian Colossus (Solstice Wastes). Elites look larger, glow gold, show a gold health bar and an `Alpha … · Elite` label, and give 2.6× XP, job XP and credits.

**World boss: Aether Leviathan** — Lv 35, 12,000 HP, guards the Umbral Chasm. It stamps a 4.6-tile shockwave every few seconds and bites players in melee range. It respawns 180 seconds after death. The boss bar at the top of the HUD shows its health or the respawn countdown for everyone online.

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
| `tools/forge_tiles.py` | `public/assets/tiles.png` — 18 isometric ground tile types |
| `tools/forge_heroes.py` | `public/assets/heroes.png` — 6 classes × 3 forms × 3 animation frames |
| `tools/forge_monsters.py` | `public/assets/monsters.png` (15 monsters) and `public/assets/boss.png` (Aether Leviathan) |
| `tools/forge_props.py` | `public/assets/props/*.png` — 16 pieces of scenery |

`tools/art_common.py` holds the shared Pixelforge palette, materials and rendering helpers. The scripts were built against Pixelforge commit `f364063`.

## Project layout

```
server.js             Authoritative server: Express static hosting, WebSocket gameplay, saves
shared/game-data.js   Shared rules: classes, skills, map, zones, monsters, progression
shared/quests.js      Event quest definitions and quest-log helpers (shared by server and client)
public/
  index.html          App shell, HUD, modals
  css/style.css       Sci-fantasy UI
  css/fonts.css       Local font faces
  js/main.js          Connection, input, state, skills, effects
  js/render.js        Canvas renderer: world, sprites, effects, minimap
  js/ui.js            HUD, creation screen, chat, tooltips, evolution UI
  js/audio.js         Web Audio sound effects and ambient loop
  js/music.js         Tone.js adaptive soundtrack: zone themes and combat layers
  js/themes.js        Music theme data: tempo, scales, chords, melodies, drums
  vendor/Tone.js      Tone.js 15.1.22 (vendored, MIT) for the soundtrack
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
- Party XP: players who damaged the same monster within the last 25 seconds share its XP, job XP and credits, with a 20% bonus when more than one player helped.
- Chat is rate-limited, cut to 160 characters and cleaned of control characters before broadcast. Names must be 2–14 letters, numbers or underscores, and hero names are unique.

## Testing notes

Event quests were checked end to end with a scripted WebSocket bot (`node tools/preview/test_quest.mjs 1..6`, a local helper that is not part of the repository): accept, every stage, wrong-order resets, ambushes, wards, waves, chase, escort, whiteout, each choice bonus, completion, and save/resume across a server restart. All six quests passed. In the browser, the creation screen, quest dialog, Accept button, quest tracker, quest tooltips and the forest quest glade were checked; the other zone events were not viewed in the browser.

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

## Credits

- [Pixelforge](https://github.com/saldestechnology/pixelforge) by saldestechnology — sprite, tile and prop generation.
- [Tone.js](https://tonejs.github.io/) 15.1.22 (MIT License) — adaptive soundtrack, vendored at `public/vendor/Tone.js`.
- [Yuka](https://github.com/Mugen87/yuka) 0.7.8 (MIT License) — monster steering on the server, vendored at `shared/vendor/yuka.module.js`.
- Fonts: Cinzel, Chakra Petch and Outfit (SIL Open Font License).
