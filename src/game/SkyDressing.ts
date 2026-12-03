import Phaser from 'phaser';
import { COLOR } from './Trixels/palette';

/**
 * Background is wallpaper (painted into the far starfield), not cube sprites.
 * The only live extra is a 2D meteor: a hairline of fading dots, steep and fast,
 * so it cannot be read as a shot or a ship.
 */
export class SkyDressing {
  private readonly gfx: Phaser.GameObjects.Graphics;
  private nextAt: number;
  private meteor: { x: number; y: number; vx: number; vy: number; life: number; max: number } | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(0.55);
    this.nextAt = scene.time.now + 1800;
  }

  update(time: number, delta: number) {
    this.gfx.clear();
    const step = delta / 16.67;
    if (!this.meteor) {
      if (time >= this.nextAt) {
        this.spawn();
      }
      return;
    }
    const meteor = this.meteor;
    meteor.x += meteor.vx * step;
    meteor.y += meteor.vy * step;
    meteor.life -= delta;
    const fade = Math.max(0, meteor.life / meteor.max);
    const speed = Math.hypot(meteor.vx, meteor.vy) || 1;
    const ux = meteor.vx / speed;
    const uy = meteor.vy / speed;
    const cream = Phaser.Display.Color.GetColor(...COLOR.cream);
    for (let i = 12; i >= 0; i -= 1) {
      const t = 1 - i / 13;
      this.gfx.fillStyle(cream, fade * t * (i === 0 ? 0.85 : 0.4));
      this.gfx.fillCircle(meteor.x - ux * i * 7, meteor.y - uy * i * 7, i === 0 ? 2.2 : 0.9 + t);
    }
    const { width, height } = this.scene.scale;
    if (meteor.life <= 0 || meteor.x < -50 || meteor.y > height + 30 || meteor.x > width + 80) {
      this.meteor = null;
      this.nextAt = time + Phaser.Math.Between(11000, 22000);
    }
  }

  private spawn() {
    const { width } = this.scene.scale;
    this.meteor = {
      x: width * Phaser.Math.FloatBetween(0.4, 1.08),
      y: Phaser.Math.Between(64, 150),
      vx: Phaser.Math.FloatBetween(-16, -11),
      vy: Phaser.Math.FloatBetween(7, 12),
      life: 480,
      max: 480,
    };
  }
}
