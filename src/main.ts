import { Capacitor } from '@capacitor/core';
import Phaser from 'phaser';
import VirtualJoystickPlugin from 'phaser3-rex-plugins/plugins/virtualjoystick-plugin.js';
import { PlayScene } from './game/PlayScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#000000',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1200,
    height: 600,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  plugins: {
    global: [
      {
        key: 'rexVirtualJoystick',
        plugin: VirtualJoystickPlugin,
        start: true,
      },
    ],
  },
  scene: [PlayScene],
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
    await StatusBar.setBackgroundColor({ color: '#000000' });
    await SplashScreen.hide();
  } catch {
    // The web build runs without the native status bar and splash plugins.
  }
}
