import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import { gameSizeForViewport, isLeanDevice } from './game/device';
import { PlayScene } from './game/PlayScene';
import { TitleScene } from './game/TitleScene';
import { SKY_HEX } from './game/Trixels/palette';

const lean = isLeanDevice();
const board = gameSizeForViewport();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  powerPreference: 'high-performance',
  backgroundColor: SKY_HEX,
  fps: lean ? { target: 30, min: 20 } : undefined,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: board.width,
    height: board.height,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [TitleScene, PlayScene],
};

const game = new Phaser.Game(config);

declare global {
  interface Window {
    __droidBlaster?: Phaser.Game;
  }
}

if (import.meta.env.DEV) {
  window.__droidBlaster = game;
}

void prepareNativeShell();

async function prepareNativeShell() {
  if (!Capacitor.isNativePlatform()) {
    return;
  }
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([
    import('@capacitor/status-bar'),
    import('@capacitor/splash-screen'),
  ]);
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: SKY_HEX });
    await SplashScreen.hide();
  } catch {
    // The web build runs without the native status bar and splash plugins.
  }
}
