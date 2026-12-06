import Phaser from 'phaser';
import {
  HOW_TO_CONTROLS_DESKTOP,
  HOW_TO_CONTROLS_MOBILE,
  HOW_TO_DROPS,
  HOW_TO_SHOP,
} from './brand';
import { wantsTouchControls } from './device';
import { PixelLabel } from './Trixels/label';

export class HowToView {
  private readonly labels: PixelLabel[] = [];
  private readonly icons: Phaser.GameObjects.Image[] = [];

  constructor(scene: Phaser.Scene) {
    const { width } = scene.scale;
    const controls = wantsTouchControls() ? HOW_TO_CONTROLS_MOBILE : HOW_TO_CONTROLS_DESKTOP;
    let y = 118;
    controls.forEach((line) => {
      this.labels.push(stampLabel(scene, width / 2, y, line, 0.5));
      y += 24;
    });
    y += 10;
    HOW_TO_DROPS.forEach((drop) => {
      // Drop art is baked as a short spritesheet; pin frame 0 so How To
      // does not stretch the whole strip (__BASE) into one busted icon.
      const icon = scene.add
        .image(width / 2 - 210, y, drop.icon, 0)
        .setOrigin(0.5)
        .setScale(0.85)
        .setDepth(202)
        .setScrollFactor(0)
        .setVisible(false);
      this.icons.push(icon);
      this.labels.push(stampLabel(scene, width / 2 - 186, y, drop.line, 0));
      y += 32;
    });
    y += 8;
    HOW_TO_SHOP.forEach((line) => {
      this.labels.push(stampLabel(scene, width / 2, y, line, 0.5));
      y += 24;
    });
  }

  setVisible(visible: boolean) {
    this.labels.forEach((label) => label.setVisible(visible));
    this.icons.forEach((icon) => icon.setVisible(visible));
  }
}

function stampLabel(scene: Phaser.Scene, x: number, y: number, text: string, originX: number): PixelLabel {
  const label = new PixelLabel(scene, x, y, text, 2);
  label.image.setOrigin(originX, 0.5).setDepth(202).setScrollFactor(0);
  label.setVisible(false);
  return label;
}
