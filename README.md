# Infinite-Walmart-Game-3d
Game about a infinite type scp style game in 3d goal is to make a fun game!

A 3D SCP-style survival horror set in an infinitely deep superstore. By day the
store is open and the employees smile. At night, the intercom tells you to leave —
and you can't.

## Core loop
Scavenge scrap by morning light → craft, weld barricades, and fortify → survive the
night shift → ride the freight elevator deeper → repeat, forever downward.

## Play it
Open `web/index.html` in a desktop browser (keep the `web/data` folder next to it) and
punch the New shift card. To get one self-contained file instead:

    python3 tools/build.py --single Infinite_Walmart.html

## Source layout
- `src/game.html` game logic and UI. `src/*.js` are inserted at the `@@INCLUDE@@` lines:
  `engine` (light, reflections, post), `people` (characters), `dress` (floor props),
  `hands`, `gear` (items and tools), `goods` (groceries), `places` (skies, metro, finale),
  `motion` (weapon and hand animation), `physics` (loose props, carts, limp bodies; cannon-es), `table` (basket and workbench), `fire`, `clock` (the time clock main menu), `hub` (settings, cheats and game menu), `gate` (the lift safety gate), `lobby` (safety lobbies and sliding doors), `nezer` (the entity and his chamber), `site` (the containment wing), `smooth` (loading screen, shader and texture streaming)
- `src/assets`, `src/blobs` packed scans, characters, sounds
- `tools/build.py` builds `web/`. The other scripts in `tools/` convert the source scans
- Credits and licences are listed in the game under Controls and credits

## What is in it
- Day/night shift cycle driven by spoken intercom announcements
- 7 entity types: blind Stockers, cart-riding Rollers, screeching Greeters, the Night
  Shift Manager, light-fearing Backroom Crawlers, the Lost Child, blackout Specters
- Crouch-stealth noise/visibility contract, fear meter, stamina, register hiding
- Hold-E looting with cancellation fail-safes, crowbar armory breach
- Blackout events + generator repair race + permanent vault outcomes
- Two-tier crafting (Pipe Shotgun → Industrial Converter → EMP/fences/NVG/armor)
- Grab-rotate-weld barricades with durability, sieged by AI
- Freight elevator descent through seeded procedural floors and biomes
- Indoor weather: leak rain, growing slippery puddles, fog banks, lightning + thunder
- Night events: cart stampedes, price-check sirens, creepy intercom
- 15 collectible lore documents and a journal
- Baked light volume, screen-space reflections, instanced scanned props, mocap characters
- Graphics setting (Auto, High, Medium, Low); Auto lowers quality until the game runs smoothly

## Status
`Assets/Scripts/` holds the engine-portable C# architecture (Unity/Godot) — event bus,
state machines, and system contracts. `web/index.html` is the playable reference
implementation of that architecture.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the full system map.
