# ANTARES

You fly rescue watch near the red star Antares. An old distress call comes over the radio in your copilot's voice. Ren is sitting next to you. The recording is bait, but someone is tapping over it.

Space shooter. The ship, enemies, shots, and HUD hearts are drawn as trixel cubes on one grid. HUD labels are 2D pixels. A run is four named sectors. Each sector is several unique waves plus a boss, with a short briefing and a hangar stop only between sectors. Distant worlds and haze are painted into the wallpaper, not cube sprites, so they cannot be mistaken for targets. Soft space dust drifts in two speeds, under and just in front of the stars. Stars drift at mixed speeds. The wallpaper, tint, meteors, and music shift as you go. Capacitor packages the Phaser build for iOS and Android.

## Play

The game opens on a splash with **PLAY**, **HOW TO PLAY**, **HIGH SCORES**, **SETTINGS**, and **CREDITS**. HOW TO PLAY lists the controls, each drop icon, and hangar upgrades. Pause and game over have the same item. Music and sound volume save in the browser. The top-10 high-score board with three-letter initials is shared through the site’s Laravel API (`/api/antares/high-scores`): scores sit under `storage/`, and each run claims a one-time session token before a submit is accepted. A qualifying score after game over or a win asks for initials before the usual menu. Stage music is Juhani Junkala's Retro Game Music Pack (CC0): title on the splash, then a different loop per sector. CREDITS lists it. PLAY opens a briefing, then a hangar: spend gold on gun power, spread, a regenerating shield, a gold magnet, or an extra heart, then **FLY**. Data cubes collected in a sector are read from **DATA**. The hangar comes back after each sector boss, not after every wave. Game over offers PLAY AGAIN, HOW TO PLAY, and TITLE. Esc or P pauses a run and stops the music until you resume.

Playtester **DEBUG** is compile-time only. Both `npm run dev` and `npm run preview` use **http://localhost:5173** — stop one before starting the other. DEV serves live source (DEBUG on). `npm run preview` rebuilds `dist/` from that same source first, then serves it without DEBUG. Hard-refresh after switching. When present, the splash shows a **DEBUG** item (Credits stays last) that jumps to any sector briefing and unlocks every data cube through that sector so you can read those dialogs from hangar **DATA**. Pause offers **SKIP TO BOSS**, **NEXT SECTOR**, and **GOLD 1000**.

A toggles the fight between a left-to-right side-scroller and a bottom-to-top vertical shmup. Play freezes and the field squashes, then ship, shots, enemies, and the starfield all face the new forward. Arrow keys still move on screen. HUD hearts do not rotate. The splash ship turns the same way. Settings still uses A and D for volume.

| Action | Keyboard |
| --- | --- |
| Move | Arrow keys, including diagonals |
| Turn view | A |
| Fire | Hold Space |
| Pause | Esc or P |
| Hangar / fly | Enter on FLY, before each sector |
| Restart | Space or PLAY AGAIN after game over |

On phones, drag on the left half to move and hold the right half to fire at the same time (multi-touch). Faint stick/fire glows appear only while a thumb is down; tap **PAUSE** under the gold strip to pause. Rotate the phone between landscape and portrait to flip the view — no dedicated turn key. The board swaps to **1200×600** in landscape and **600×1200** in portrait so Phaser FIT can fill the screen either way. Desktop stays keyboard-first (**A** still turns) at 1200×600. Lean devices also run at 30fps with fewer stars/dust motes for smoother play.

Four voxel hearts sit at the top left. Together they are 16 hits. Each hit greys out one quarter of the rightmost damaged heart, in this order: top-right, bottom-right, top-left, bottom-left. Empty quarters keep a grey shell so extra heart containers still read as slots. Hearts empty right to left. The run ends when the last pip is gone.

Pickups can drop from the first wave. Early waves drop more often, and a pity drop shows up if a few ships die without one. An extra heart container is in that pool (up to eight) and fills every pip. Extra containers persist for the rest of the run.

Clearing a wave keeps you in the sector. Health, active buffs, and pickups on the field carry forward. After the boss you get a story beat and the hangar for the next sector.

## Story and world progression

The yard can sell an abandoned ship, not an occupied one. The tug *Endurance* picked up survivors from ships already sold as empty. Before its skipper could bring them to port, the yard seized the tug. Now the yard plays old distress calls to draw the search crews into the same trap. You and Ren follow a live reply underneath the recording.

Briefings show one speaker at a time, with a portrait and name. The cast uses the same high-detail pixel bust style as Ren. Ren's old transmission shows her face in blue playback; she appears in full color when she speaks beside you. Tap **NEXT**, or press Enter or Space, to advance. Tap **BACK**, or press Left, to reread the previous page. Each cube stays together as a signed record.

1. **Breakwater Yard:** Get past the Warden and identify the tug that answered.
2. **The Foundry:** Find the *Endurance* on the scrap belt and stop the Hull Cutter while the crew is still aboard.
3. **Glass Relay:** Silence the recorded call. In the quiet, other captive crews answer.
4. **Tow Dispatch:** Destroy the Lock Controller, not the carrier. The crews can fly themselves home.

The briefings tell the whole rescue. Eight optional data cubes supply the evidence: the recording that reached the insurance desk, the altered crew count, twelve blankets delivered without a slip, and a mechanic’s note about making clicks without a microphone. Two cubes drop before each sector boss. Read collected cubes in **DATA** at the hangar or after the rescue.

| Ship | Role | Hits | Score |
| --- | --- | --- | --- |
| Scout | Small gold dart. Weaves later, gold shots then hull | 1 | 50 |
| Gunner | Cream-and-metal turret. Later strafes off your line, hull then glass shots | 2, then more | 100 |
| Raider | Glass-blue fighter. Dives when you line up, aims then spreads | 3, then more | 150 |
| Tank | Heavy metal block. Tracks you, spread then burst, glass shots | 5, then more | 300 |
| Yard Warden | Breakwater Yard boss. Tracks, spread, glass shots, shield | 22 | 800 |
| Hull Cutter | Foundry boss. Five-way burst, glass shots, shield | 32 | 1200 |
| Relay Guard | Glass Relay boss. Orbits, aims, glass shots, shield | 38 | 1600 |
| Lock Controller | Tow Dispatch boss. Tracks, burst, glass shots, heavy shield | 48 | 2400 |

Guns get meaner as the sector and wave go on: gold bolts are light, hull-red bolts are hotter, glass bolts hit twice as hard. Later ships also wear a glass ring that soaks hits before hull, and they sidestep your firing line and incoming shots. Gunners, raiders, tanks, and bosses show a hull-red bar for remaining hull after they take hull damage. Full hull and shields stay off that bar. Raiders can cross the left half and hurt on contact.

Destroyed enemies drop a pickup more often on early waves, and only one can be on the field at a time. It drifts toward the rear of the field. Fly into it to collect it. Gold, timed pickups, hearts, and data cubes each play a chime. Active pickups and their remaining seconds are shown at the top. A pickup that is still out when the wave clears stays for the next level.

| Pickup | Effect | Duration |
| --- | --- | --- |
| Rapid — gold chevrons | Shots come out much faster while fire is held | 7 seconds |
| Shield — glass ring | Turret shots are absorbed. A blue ring marks the ship | 6.5 seconds |
| Spread — hull three-prong | Each shot becomes three shots | 7 seconds |
| Heart — hull heart | Adds a heart container and fills health. Can drop from the first wave, and not after eight containers | Lasts the run |
| Gold — gold nugget | Adds that ship's score as gold. Every kill drops one. Drifts back along the shot axis — fly into it or miss it | Lasts until you pick it up or it leaves the field |
| Data cube — glass cube | A record of the rescue or cover-up. Drifts along the shot axis, missable. Read under DATA | Lasts the run |

Timed pickups of the same kind refresh their timer. Different kinds stack. A powerup only drops if it would upgrade the current hull, gun, shield, hearts, or wings. Gold and data cubes still drop on every kill that should grant them.

The hangar is the Tyrian-style shop at the start of each sector. Kills do not add gold by themselves: fly into the drops or buy a magnet to draw them in. The HUD shows your balance, starting at 150 gold. Spend it on a hull, a stronger front gun (four power levels), wing drones, spread, a regenerating shield, a magnet, or an extra heart container. Wing drones are hangar gear only — they do not drop in combat, and a bought wing stays fitted across sectors. **FLY** starts the sector. **DATA** lists collected records by title, marked NEW until read; each can be opened again.

## Project layout

```
index.html              Game page
src/main.ts             Phaser config and Capacitor status bar / splash
src/game/brand.ts       On-screen series name and menu copy
src/game/TitleScene.ts  Splash, HOW TO PLAY, credits, settings, start
src/game/HowToView.ts   Controls, drop icons, and hangar notes
src/game/PlayScene.ts   Play field, HUD, sectors, hangar, damage, pickups, pause
src/game/HangarView.ts  Hangar bays for hulls, gear, wings, and launch
src/game/WingBay.ts     Companion drones that follow and fire
src/game/campaign.ts    Sectors, waves, bosses, data cubes, and briefing lines
src/game/loadout.ts     Hull classes, gun, wings, shield, magnet, and gold costs
src/game/layout.ts      Heading, ship home, and 90° playfield remap
src/game/SkyDressing.ts Occasional 2D meteor; worlds live in the far wallpaper
src/game/StarField.ts   Live stars at mixed drift speeds
src/game/SpaceDust.ts   Faint motes, under and in front of the stars
src/game/Enemy.ts       Wave roster, graded shots, shields, and dodge
src/game/LaserGroup.ts  Player shots, returned to the pool off screen
src/game/TurretLaserGroup.ts
src/game/PowerUpGroup.ts
src/game/GoldGroup.ts   Gold nuggets that drift along the shot axis, or magnet if fitted
src/game/CubeGroup.ts   Data cubes that drift along the shot axis and are read in the hangar
src/game/Trixels        Cube models, rasterizer, and pixel font
public/assets           Audio, copied into the web build
capacitor.config.ts     app id, app name, webDir: dist
```

`npm run build` writes the web app to `dist/`. Capacitor copies `dist/` into the native projects.

## Stack

| Piece | Version | Why |
| --- | --- | --- |
| Phaser | 4.2.1 | Last Phaser 3 was 3.90. v4 is the new WebGL renderer (Canvas is deprecated). Arcade sprites and groups still work. |
| Vite | 8.4.1 | Rolldown bundler. Faster builds than Vite 6. |
| TypeScript | 7.0.2 | Current compiler. |
| Capacitor | 8.6.3 | Capacitor 7 is end of support. v8 is the current maintenance line that still runs on Node 22. |
| Node | 22+ | Capacitor 8 floor. |

There is no Angular app here anymore. The playable game is Phaser plus Vite.

Capacitor 9 is skipped for now: it wants Node 24, Xcode 27, and Android Studio 2026.1, and it is only days old.

## Web

Needs Node 22 or newer.

```bash
npm install
npm run dev
npm test
```

Open **http://localhost:5173**. If startup says the port is in use, stop the other Vite (`pkill -f vite` or `lsof -iTCP:5173 -sTCP:LISTEN`) and try again. After a pull, hard-refresh the tab so you are not on a half-hot-reloaded session.

Production check (same port; stop DEV first):

```bash
pkill -f vite || true
npm run build
npm run preview
```

### Host on markduncan.me (Statamic / Herd)

The Vite `base` is already `./`, so the build can live in a subfolder. From this repo on the machine that has Herd:

```bash
npm run publish:site
```

That rebuilds and rsyncs `dist/` into `~/Herd/markduncan.me/public/antares/` (override with `ANTARES_SITE_PUBLIC`). Laravel/Herd serves that folder at **`/antares/`**. High scores need the site API once:

```bash
npm run install:site-api
```

That installs `hosting/markduncan.me/` into the Statamic app (`routes/api.php` + controller). The game calls `/api/antares/high-scores` with `Accept: application/json` and `credentials: 'same-origin'`. Local Vite proxies `/api` to `http://markduncan.me.test`.

Then add the tab once in Statamic: **Content → Navigation → Main Navigation → Add link**, title `ANTARES`, URL `/antares/`. Or append to `content/trees/navigation/main_nav.yaml` (same pattern as the footer PDF link):

```yaml
  -
    id: <any-uuid>
    title: ANTARES
    url: /antares/
```

Commit the `public/antares/` copy (and the nav change) in the site repo when you deploy. Re-run `npm run publish:site` after game changes, then commit the updated site files.

## iOS and Android

The native projects live in `ios/` and `android/`. They load the web build from `dist/`. Refresh them after a web change:

```bash
npm run cap:sync
```

That builds the web app and copies it into both native projects.

Open the iOS app on a Mac with Xcode:

```bash
npx cap open ios
```

Then run the `App` target on a simulator or device.

Open the Android app with Android Studio:

```bash
npx cap open android
```

Then run the `app` configuration.

Requirements:

- iOS: macOS, Xcode 26+, CocoaPods (`pod install` inside `ios/App` if Xcode asks for pods), deployment target 15.0.
- Android: Android Studio Otter (2025.2.1)+, compile SDK 36, min SDK 24.

The app id is `marknduncan.com.app.droidblaster`. Native builds lock the screen to landscape to match the 1200×600 play field.

If a platform folder is missing, add it once and then use the sync command above:

```bash
npm run build
npx cap add ios --packagemanager CocoaPods
npx cap add android
```
