# PGR Container Paper

An Orion Games driving game built from the original pencil sketches. Drive one connected coast, from the northern roundabout and orchard to the waterfront and PGR drift circuit. The game runs on Canvas 2D and Web Audio. All scripts, fonts and textures load locally with relative URLs.

## Run and deploy

From the project folder, run `python3 -m http.server 3000` and open [the game](http://localhost:3000/). Use HTTP because browsers restrict JavaScript modules opened with a file URL. No package installation, build, server logic or external service is needed.

For GitHub Pages, put these files in the repository root with `index.html` at the top level. In **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select the branch with the game, select **/(root)** and save. The included `.nojekyll` keeps the static files unchanged. The game also works at a Pages project subpath.

## First drive

Choose **Play → Spin free**. The Bronze wheel gives a dark grey Volkswagen Golf GTI, dark blue Subaru BRZ or white Honda Civic Type R. Choose **Drive** to start at the harbor. Stop near a colored marker, or use the world map to enter any event. Return to free drive after the event to explore that area. Your garage, installed parts, credits, road expansion awards, preferences, best results and time-trial ghosts save in the browser under `orion-paper-v1`. Changing browser, device or site origin starts a separate save. Clearing site data erases progress.

| Action | Keyboard | Phone |
| --- | --- | --- |
| Accelerate, brake | W / S or ↑ / ↓ | Gas / Brake |
| Reverse | Hold brake after stopping | Hold Brake |
| Steer | A / D or ← / → | Hold either arrow |
| Handbrake | Space | Handbrake |
| Manual downshift / upshift | Q / E | − / + |
| Camera distance | C | Camera button |
| World map in free drive | M | Map icon or minimap |
| Enter nearby event | Enter | Event banner |
| Pause / return | Esc or Tab during driving | Pause button |
| Reset / restart | R | Pause menu |

The road view and minimap stay north up. The camera pulls back as speed rises. Reduced motion disables camera shake. Performance mode lowers the rendering resolution and skips tire smoke. For a controlled drift, enter a turn above 25 km/h, tap the handbrake and steer into the slide. On a drift route, pass every gate and meet the score before the timer expires. At a drift spot, stay inside the dotted ring. A translucent car in a time trial replays your personal best.

## Collect cars and credits

After your first car, visit **Containers → Free spin** for one daily container per UTC day. The daily wheel gives 80% Bronze and 20% Silver while both tiers have unowned cars. When a tier is complete, the remaining tier takes the full wheel. All wheels exclude cars you already own. Restore the original factory color for free under **My cars → Tune → Paint**.

In free drive, earn 75 CR for a drift, 100 for a close call, 125 for 200 clean metres and 150 for reaching 108 km/h. Every 500 m still pays 750 CR. Six road signs award 2,500 CR each toward road expansion. The black areas mark future map work. Collecting awards does not build new roads.

## Record a trailer

In **Settings → Developer settings**, enter the developer code. This permanently adds missing cars to this browser save and preserves installed parts and paint. Use a separate browser profile to keep normal progression separate. The code is a local convenience, visible in the client source.

While driving, press **R** to start recording and **R** again to download. Pausing or finishing the event also ends the clip. Use **Shift + R** for reset while developer recording is enabled. The recording captures the road canvas and game audio when sound is on. Controls and the recording indicator stay outside the video. The browser needs canvas capture and MediaRecorder support. Keep clips short because video data stays in memory until the download.

## Add a hand-drawn area

1. Open the [map workbench](tools/map.html) through the same web server. Pick a local photo in **Trace**. The file stays in your browser. Set the image’s top left X and Y, width and opacity. An overhead, tightly cropped drawing is easiest to line up.
2. Follow the road centre with a few points. Drag to move them. For a circuit choose **Close loop**. Connect a new branch by overlapping its first section with an existing road. Try 16–20 m wide for main roads or 8–11 m for a dirt lane. Use **Copy line** and paste the entry inside the `roads` array in [levels/coast.js](levels/coast.js).
3. Use the same path or trace another in the direction of travel. Switch Type to Race, Time attack or Drift, then name the event and set its difficulty and target. Copy this second entry into `events`. A single point makes a stationary drift zone. An event needs a unique name because records and ghosts use it as a key. Rename a radically altered event to start a new record.
4. Add landmarks and traffic in the same file. Reload the game, inspect the map, drive the route, then run [the automated playtest](tests/index.html). The editor only previews changes and generates data. It does not write to disk.

Coordinates are in metres, east is +X and south is +Y. The coast is 520 × 587 m. The city sits above the circuit, with the orchard southwest and harbor southeast. The grid in the workbench has 20 m squares. `start` is [x, y, heading in radians] with zero pointing east. To extend the world, increase `bounds` and adjust `shoreline` if extending south. Keep the new area above the waterline. The road renderer, terrain grip map, minimap and gates derive from the same data.

| Level field | Contents |
| --- | --- |
| roads | [centreline points, width, optional surface]. Surface can be dirt, circuit or pit |
| events | [name, kind, difficulty 0–2, points, target, optional drift seconds]. Race target is approximate rival time. Time attack target is the time limit. Drift target is points |
| plazas | [x, y, width, height, material] for flat driveable lots |
| roofs | [x, y, width, height, palette index 0–2]. Roofs block cars |
| fountains, orchards | [centre x, centre y, radius] for fountains. [x, y, count] for tree rows |
| signs, roadArrows | [x, y, rotation in radians] |
| traffic | A list of patrol lines. Close each loop to prevent jumps |
| secrets | Road expansion award positions. Append new awards to preserve collected indices |

## Iterate and test

- [src/art.js](src/art.js) draws the cars, pedestal and containers. [src/cars.js](src/cars.js) defines the roster, paint, prices and performance. Keep car indices stable for saves.
- [src/world.js](src/world.js) interpolates routes and draws the static world. [src/render.js](src/render.js) draws moving cars, navigation, smoke, speedometer and minimap.
- [src/physics.js](src/physics.js) models acceleration, traction, lateral slip, shifting and collisions in a fixed 120 Hz step. [src/game.js](src/game.js) handles event scoring, rival pace, ghost samples and payouts.
- [src/app.js](src/app.js), [src/ui.js](src/ui.js) and [style.css](style.css) handle input, screens, icons and save data. [src/audio.js](src/audio.js) generates sound after a user gesture.
- Open [tests/index.html](tests/index.html) in a browser for a deterministic run using a stock GTI and digital steering, throttle, brake and handbrake. It checks each event, rewards, a ghost replay, stock colors, daily wheel weights and race traffic without touching your save. An unsuccessful run can indicate either a difficult route or a limitation in the test driver. Also test a manual lap, phone rotation, two-finger input, a paint preview, a purchase and a reload.

Fonts are bundled from Fontsource. See the individual license files in [fonts](fonts/). Vehicle names identify the cars depicted by the original drawings. The artwork is a new procedural interpretation of those drawings.

## Optional desktop export

To rebuild the single-file edition, run `python3 tools/offline.py` with esbuild on your PATH. This embeds the game, fonts, grain and licenses in `PGR-Container-Paper.html`. The map workbench and regression tests stay in the source project. Use the hosted version on mobile and for more reliable save storage, since local-file storage depends on browser policy.
