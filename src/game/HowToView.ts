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

  constructor(private readonly scene: Phaser.Scene) {
    this.build();
  }

  relayout() {
    this.destroyArt();
    this.build();
  }

  setVisible(visible: boolean) {
    this.labels.forEach((label) => label.setVisible(visible));
    this.icons.forEach((icon) => icon.setVisible(visible));
  }

  destroy() {
    this.destroyArt();
  }

  private build() {
    const { width } = this.scene.scale;
    const controls = wantsTouchControls() ? HOW_TO_CONTROLS_MOBILE : HOW_TO_CONTROLS_DESKTOP;
    let y = Math.round(this.scene.scale.height * 0.197);
    const line = Math.max(22, Math.round(this.scene.scale.height * 0.04));
    controls.forEach((text) => {
      this.labels.push(stampLabel(this.scene, width / 2, y, text, 0.5));
      y += line;
    });
    y += Math.round(line * 0.4);
    HOW_TO_DROPS.forEach((drop) => {
      // Drop art is baked as a short spritesheet; pin frame 0 so How To
      // does not stretch the whole strip (__BASE) into one busted icon.
      const icon = this.scene.add
        .image(width / 2 - Math.min(210, width * 0.35), y, drop.icon, 0)
        .setOrigin(0.5)
        .setScale(0.85)
        .setDepth(202)
        .setScrollFactor(0)
        .setVisible(false);
      this.icons.push(icon);
      this.labels.push(
        stampLabel(this.scene, width / 2 - Math.min(186, width * 0.31), y, drop.line, 0),
      );
      y += Math.max(28, Math.round(this.scene.scale.height * 0.053));
    });
    y += Math.round(line * 0.3);
    HOW_TO_SHOP.forEach((text) => {
      this.labels.push(stampLabel(this.scene, width / 2, y, text, 0.5));
      y += line;
    });
  }

  private destroyArt() {
    this.labels.forEach((label) => label.image.destroy());
    this.icons.forEach((icon) => icon.destroy());
    this.labels.length = 0;
    this.icons.length = 0;
  }
}

function stampLabel(scene: Phaser.Scene, x: number, y: number, text: string, originX: number): PixelLabel {
  const label = new PixelLabel(scene, x, y, text, 2);
  label.image.setOrigin(originX, 0.5).setDepth(202).setScrollFactor(0);
  label.setVisible(false);
  return label;
}
