# Droid Blaster

Side-scrolling space shooter. The ship, turrets, shots, and HUD are drawn as trixel cubes on one grid. The ship stays on the left, turrets bounce in from the right, and each cleared wave raises the level. Capacitor packages the Phaser build for iOS and Android.

## Play

| Action | Keyboard |
| --- | --- |
| Move | Arrow keys, including diagonals |
| Fire | Hold Space or Enter |
| Restart | Space or tap, after the game-over panel is up |

On-screen joystick and fire button are gone so they do not cover the play field. Touch controls can come back later without taking that space.

Four hearts sit at the top left. Each heart has four steps. The rightmost heart loses a step first. Empty hearts disappear. The run ends when every heart is empty.

Clearing a wave shows **Wave clear**, then the next level starts with two more turrets, up to 16. Score is 100 points per turret. Health carries into the next wave.

Destroyed turrets sometimes drop a pickup. It drifts left. Fly into it to collect it. Active pickups and their remaining seconds are shown at the top.

| Pickup | Effect | Duration |
| --- | --- | --- |
| R RAPID | Shots come out much faster while fire is held | 7 seconds |
| S SHIELD | Turret shots are absorbed. A blue ring marks the ship | 6.5 seconds |
| W SPREAD | Each shot becomes three shots | 7 seconds |

Pickups of the same kind refresh their timer. Different kinds stack.

## Project layout

```
index.html              Game page
src/main.ts             Phaser config and Capacitor status bar / splash
src/game/PlayScene.ts   Play field, HUD, waves, damage, pickups
src/game/LaserGroup.ts  Player shots, returned to the pool off screen
src/game/TurretLaserGroup.ts
src/game/PowerUpGroup.ts
src/game/Trixels        Cube models, rasterizer, and pixel font
public/assets           Audio, copied into the web build
capacitor.config.ts     app id, app name, webDir: dist
```

`npm run build` writes the web app to `dist/`. Capacitor copies `dist/` into the native projects.

## Web

Needs Node 20 or newer.

```bash
npm install
npm run dev
```

Open the URL Vite prints (port 5173). Production check:

```bash
npm run build
npm run preview
```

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

- iOS: macOS, Xcode, and CocoaPods (`pod install` inside `ios/App` if Xcode asks for pods).
- Android: Android Studio, an SDK, and a device or emulator.

The app id is `marknduncan.com.app.droidblaster`. Native builds lock the screen to landscape to match the 1200×600 play field.

If a platform folder is missing, add it once and then use the sync command above:

```bash
npm run build
npx cap add ios
npx cap add android
```
