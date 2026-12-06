import Phaser from 'phaser';
import { isLeanDevice } from './device';
import { Heading, projectPoint, remapPoint } from './layout';
import { COLOR } from './Trixels/palette';

type Star = {
  x: number;
  y: number;
  speed: number;
  size: number;
};

const COUNT = isLeanDevice() ? 36 : 72;
const SLOW = 0.35;
const FAST = 5.4;

export class StarField {
  readonly gfx: Phaser.GameObjects.Graphics;
  private readonly stars: Star[] = [];
  private paintGate = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.gfx = scene.add.graphics().setDepth(1).setScrollFactor(0);
    const { width, height } = scene.scale;
    for (let i = 0; i < COUNT; i += 1) {
      const t = Math.random();
      const speed = SLOW + t * t * (FAST - SLOW);
      this.stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        speed,
        size: speed > 3.2 ? 2 : 1,
      });
    }
    this.paint();
  }

  scroll(dx: number, dy: number) {
    const { width, height } = this.scene.scale;
    for (const star of this.stars) {
      star.x = wrap(star.x + dx * star.speed, width);
      star.y = wrap(star.y + dy * star.speed, height);
    }
    // Lean devices: redraw stars every other frame to cut Graphics churn.
    if (COUNT < 72) {
      this.paintGate = (this.paintGate + 1) % 2;
      if (this.paintGate !== 0) {
        return;
      }
    }
    this.paint();
  }

  remap(from: Heading, to: Heading) {
    const { width, height } = this.scene.scale;
    for (const star of this.stars) {
      const next = remapPoint(star.x, star.y, from, to, width, height);
      star.x = next.x;
      star.y = next.y;
    }
    this.paint();
  }

  project(
    from: Heading,
    fromWidth: number,
    fromHeight: number,
    to: Heading,
    toWidth: number,
    toHeight: number,
  ) {
    for (const star of this.stars) {
      const next = projectPoint(star.x, star.y, from, fromWidth, fromHeight, to, toWidth, toHeight);
      star.x = next.x;
      star.y = next.y;
    }
    this.paint();
  }

  private paint() {
    this.gfx.clear();
    const color = Phaser.Display.Color.GetColor(...COLOR.cream);
    for (const star of this.stars) {
      const alpha = 0.28 + ((star.speed - SLOW) / (FAST - SLOW)) * 0.72;
      this.gfx.fillStyle(color, alpha);
      this.gfx.fillRect(Math.round(star.x), Math.round(star.y), star.size, star.size);
    }
  }
}

function wrap(value: number, max: number): number {
  const next = value % max;
  return next < 0 ? next + max : next;
}
