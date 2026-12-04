import Phaser from 'phaser';
import { sectorById } from './campaign';
import { applySound } from './settings';

export const TITLE_MUSIC = 'title';

export const STAGE_MUSIC = {
  overview: 'overview',
  foundry: 'music-foundry',
  glass: 'music-glass',
  core: 'music-core',
} as const;

export type StageMusic = keyof typeof STAGE_MUSIC;

export const PICKUP_SFX = {
  gold: 'pickup-gold',
  power: 'pickup-power',
  cube: 'pickup-cube',
} as const;

const MUSIC_KEYS = [TITLE_MUSIC, ...Object.values(STAGE_MUSIC)] as const;
const SFX_KEYS = ['laser', 'explode', 'shiphit', ...Object.values(PICKUP_SFX)] as const;

export function preloadGameAudio(scene: Phaser.Scene): void {
  scene.load.audio(TITLE_MUSIC, ['assets/music-title.ogg', 'assets/music-title.m4a']);
  scene.load.audio(STAGE_MUSIC.overview, ['assets/Space-Heroes.ogg', 'assets/Space-Heroes.m4a']);
  scene.load.audio(STAGE_MUSIC.foundry, ['assets/music-foundry.ogg', 'assets/music-foundry.m4a']);
  scene.load.audio(STAGE_MUSIC.glass, ['assets/music-glass.ogg', 'assets/music-glass.m4a']);
  scene.load.audio(STAGE_MUSIC.core, ['assets/music-core.ogg', 'assets/music-core.m4a']);
  scene.load.audio('laser', 'assets/laser5.wav');
  scene.load.audio('explode', 'assets/explode.mp3');
  scene.load.audio('shiphit', 'assets/shiphit.wav');
  scene.load.audio(PICKUP_SFX.gold, 'assets/pickup-gold.wav');
  scene.load.audio(PICKUP_SFX.power, 'assets/pickup-power.wav');
  scene.load.audio(PICKUP_SFX.cube, 'assets/pickup-cube.wav');
}

export function ensureGameSounds(scene: Phaser.Scene): void {
  for (const key of MUSIC_KEYS) {
    addIfMissing(scene, key);
  }
  for (const key of SFX_KEYS) {
    addIfMissing(scene, key);
  }
  applySound(scene.sound);
}

export function playMusic(scene: Phaser.Scene, key: string = TITLE_MUSIC): void {
  if (scene.sound.locked) {
    return;
  }
  applySound(scene.sound);
  const next = scene.sound.get(key);
  if (!next) {
    return;
  }
  for (const other of MUSIC_KEYS) {
    if (other === key) {
      continue;
    }
    stopKey(scene, other);
  }
  if (!next.isPlaying) {
    next.play({ loop: true });
  }
}

export function stopMusic(scene: Phaser.Scene): void {
  for (const key of MUSIC_KEYS) {
    stopKey(scene, key);
  }
}

export function playStageMusic(scene: Phaser.Scene, sectorId: number): void {
  const mood = sectorById(sectorId).music;
  playMusic(scene, STAGE_MUSIC[mood]);
}

export function playingMusicKey(scene: Phaser.Scene): string | null {
  for (const key of MUSIC_KEYS) {
    if (scene.sound.get(key)?.isPlaying) {
      return key;
    }
  }
  return null;
}

export function playSfx(scene: Phaser.Scene, key: string): void {
  if (scene.sound.locked) {
    return;
  }
  applySound(scene.sound);
  scene.sound.play(key);
}

export function unlockAudio(scene: Phaser.Scene): void {
  if (scene.sound.locked) {
    scene.sound.unlock();
  }
}

function stopKey(scene: Phaser.Scene, key: string): void {
  const sound = scene.sound.get(key);
  if (sound?.isPlaying || sound?.isPaused) {
    sound.stop();
  }
}

function addIfMissing(scene: Phaser.Scene, key: string): void {
  if (!scene.sound.get(key)) {
    scene.sound.add(key);
  }
}
