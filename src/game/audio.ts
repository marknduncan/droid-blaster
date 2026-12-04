import Phaser from 'phaser';
import { applySound } from './settings';

export function preloadGameAudio(scene: Phaser.Scene): void {
  scene.load.audio('overview', ['assets/Space-Heroes.ogg', 'assets/Space-Heroes.m4a']);
  scene.load.audio('laser', 'assets/laser5.wav');
  scene.load.audio('explode', 'assets/explode.mp3');
  scene.load.audio('shiphit', 'assets/shiphit.wav');
}

export function ensureGameSounds(scene: Phaser.Scene): void {
  addIfMissing(scene, 'overview');
  addIfMissing(scene, 'laser');
  addIfMissing(scene, 'explode');
  addIfMissing(scene, 'shiphit');
  applySound(scene.sound);
}

export function playMusic(scene: Phaser.Scene): void {
  const music = scene.sound.get('overview');
  if (!music || scene.sound.locked || music.isPlaying) {
    return;
  }
  applySound(scene.sound);
  music.play({ loop: true });
}

export function unlockAudio(scene: Phaser.Scene): void {
  if (scene.sound.locked) {
    scene.sound.unlock();
  }
  playMusic(scene);
}

function addIfMissing(scene: Phaser.Scene, key: string): void {
  if (!scene.sound.get(key)) {
    scene.sound.add(key);
  }
}
