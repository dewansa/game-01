# PGR Container Paper

An Orion Games driving game built from the original pencil sketches. Drive one connected coast, from the waterfront and orchard through the city to the northern PGR drift circuit. The game runs on Canvas 2D and Web Audio. All scripts, fonts and textures load locally with relative URLs.

## Run and deploy

From the project folder, run `python3 -m http.server 3000` and open [the game](http://localhost:3000/). Use HTTP because browsers restrict JavaScript modules opened with a file URL. No package installation, build, server logic or external service is needed.

For GitHub Pages, put these files in the repository root with `index.html` at the top level. In **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, select the branch with the game, select **/(root)** and save. The included `.nojekyll` keeps the static files unchanged. The game also works at a Pages project subpath.

## First drive

Choose **Play → Open free**. The Bronze container gives a dark grey Volkswagen Golf GTI, dark blue Subaru BRZ or white Honda Civic Type R. Choose **Drive** to start at the harbor. Stop near a colored marker, or use the world map to enter any event. Return to free drive after the event to explore that area. Your garage, installed parts, credits, discovered roads, preferences, best results and time-trial ghosts save in the browser under `orion-paper-v1`. Changing browser, device or site origin starts a separate save. Clearing site data erases progress.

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

The road view and minimap stay north up. The camera pans with your movement while the car turns. Performance mode lowers the rendering resolution and skips tire smoke. For a controlled drift, enter a turn above 25 km/h, tap the handbrake and steer into the slide. On a drift route, pass every gate and meet the score before the timer expires. At a drift spot, stay inside the dotted ring. A translucent car in a time trial replays your personal best.

## Exploring and collecting

All 18 roads are open from the first drive. The world map highlights unexplored roads in blue. Travelling 5 m on a new road awards 500 CR once, including in events. Free drive also pays 750 CR every 500 m and smaller bonuses for drifts, top speed, close calls and clean driving away from events. Normal traffic is absent in events.

After your first delivery, visit **Containers → Daily wheelspin**. The free spin resets at midnight UTC. While both tiers have unowned cars the odds are 80% Bronze and 20% Silver. Finishing a tier sends all remaining spins to the other tier. Once both tiers are complete the wheel closes. Gold cars remain available through purchases.

## Recording

Open **Settings → Developer settings** and enter `1235369`. This local convenience code gives temporary access to the full garage. Leave developer mode or reload to restore your regular save. Progress during developer mode stays in memory.

- While driving, press **R** or tap **REC** to start. Press again or pause to download a clip. Gauges, event markings, ghost cars and touch controls stay out of the video. Use the pause menu for reset in this mode.
- For a clean map sequence choose **Trailer map** and press **R**. The four shots cover the harbor, orchard, circuit and city. The download starts automatically after 14 seconds.
- Recording uses canvas capture and MediaRecorder. The browser chooses the format, typically WebM or MP4. Sound is included when enabled and supported. Keep the tab visible while capturing.

## Add a hand-drawn area

1. Open the [map workbench](tools/map.html) through the same web server. Pick a local photo in **Trace**. The file stays in your browser. Set the image’s top left X and Y, width and opacity. An overhead, tightly cropped drawing is easiest to line up.
2. Follow the road centre with a few points. Drag to move them. For a circuit choose **Close loop**. Connect a new branch by overlapping its first section with an existing road. Try 16–20 m wide for main roads or 8–11 m for a dirt lane. Use **Copy line** and paste the entry inside the `roads` array in [levels/coast.js](levels/coast.js). Add its name to `roadNames` at the same index.
3. Use the same path or trace another in the direction of travel. Switch Type to Race, Time attack or Drift, then name the event and set its difficulty and target. Copy this second entry into `events`. A single point makes a stationary drift zone. An event needs a unique name because records and ghosts use it as a key. Rename a radically altered event to start a new record.
4. Add landmarks and traffic in the same file. Reload the game, inspect the map, drive the route, then run [the automated playtest](tests/index.html). The editor only previews changes and generates data. It does not write to disk.

Coordinates are in metres, east is +X and south is +Y. The coast is 520 × 720 m. The grid in the workbench has 20 m squares. `start` is [x, y, heading in radians] with zero pointing east. To extend the world, increase `bounds` and adjust `shoreline` if extending south. Keep the new area above the waterline. The road renderer, terrain grip map, minimap and gates derive from the same data.

| Level field | Contents |
| --- | --- |
| roads | [centreline points, width, optional surface]. Surface can be dirt, circuit, brick or pit |
| events | [name, kind, difficulty 0–2, points, target, optional drift seconds]. Race target is approximate rival time. Time attack target is the time limit. Drift target is points |
| plazas | [x, y, width, height, material] for flat driveable lots |
| roofs | [x, y, width, height, palette index 0–2]. Roofs block cars |
| fountains, orchards | [centre x, centre y, radius] for fountains. [x, y, count] for tree rows |
| signs, roadArrows | [x, y, rotation in radians] |
| traffic | A list of patrol lines. Close each loop to prevent jumps |
| roadNames | One unique name per road in the same order as roads. Keep names stable across releases for saved discoveries |

## Iterate and test

- [src/art.js](src/art.js) draws the cars, pedestal and containers. [src/cars.js](src/cars.js) defines the roster, paint, prices and performance. Keep car indices stable for saves.
- [src/world.js](src/world.js) interpolates routes and draws the static world. [src/render.js](src/render.js) draws moving cars, navigation, smoke, speedometer and minimap.
- [src/physics.js](src/physics.js) models acceleration, traction, lateral slip, shifting and collisions in a fixed 120 Hz step. [src/game.js](src/game.js) handles event scoring, rival pace, ghost samples and payouts.
- [src/app.js](src/app.js), [src/ui.js](src/ui.js) and [style.css](style.css) handle input, screens, icons and save data. [src/audio.js](src/audio.js) generates sound after a user gesture.
- Open [tests/index.html](tests/index.html) in a browser for a deterministic run using a stock GTI and digital steering, throttle, brake and handbrake. It checks each event, rewards and a ghost replay without touching your save. An unsuccessful run can indicate either a difficult route or a limitation in the test driver. Also test a manual lap, phone rotation, two-finger input, a paint preview, a purchase and a reload.

Fonts are bundled from Fontsource. See the individual license files in [fonts](fonts/). Vehicle names identify the cars depicted by the original drawings. The car outlines and details in [src/sketches.js](src/sketches.js) use coordinates from the photographed car sheet, with the two sides mirrored. The map and pedestal are drawn in code from the supplied references.

## Optional desktop export

To rebuild the single-file edition, run `python3 tools/offline.py` with esbuild on your PATH. This embeds the game, fonts, grain and licenses in `PGR-Container-Paper.html`. The map workbench and regression tests stay in the source project. Use the hosted version on mobile and for more reliable save storage, since local-file storage depends on browser policy.
