import Phaser from 'phaser';
import { Heading, remapPoint } from './layout';
import { FieldTheme } from './Trixels/models';
import { COLOR, mix, RGB } from './Trixels/palette';
import { mulberry32 } from './Trixels/random';

type Speck = {
  x: number;
  y: number;
  speed: number;
  size: number;
  alpha: number;
  phase: number;
  color: number;
  near: boolean;
  wisp: boolean;
  w: number;
  h: number;
};

/**
 * Cosmic dust: faint motes and wisps. Far dust sits under the stars;
 * near dust sits in front of them and still under the ships.
 */
export class SpaceDust {
  readonly far: Phaser.GameObjects.Graphics;
  readonly near: Phaser.GameObjects.Graphics;
  theme: FieldTheme = 'keel';
  private specks: Speck[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    theme: FieldTheme = 'keel',
  ) {
    this.far = scene.add.graphics().setDepth(0.7).setScrollFactor(0);
    this.near = scene.add.graphics().setDepth(2.15).setScrollFactor(0);
    this.setTheme(theme);
  }

  get moteCount() {
    return this.specks.filter((speck) => !speck.wisp).length;
  }

  setTheme(theme: FieldTheme) {
    this.theme = theme;
    const { width, height } = this.scene.scale;
    this.specks = buildSpecks(theme, width, height);
    this.paint(this.scene.time.now);
  }

  scroll(dx: number, dy: number) {
    const { width, height } = this.scene.scale;
    for (const speck of this.specks) {
      speck.x = wrap(speck.x + dx * speck.speed, width);
      speck.y = wrap(speck.y + dy * speck.speed, height);
    }
    this.paint(this.scene.time.now);
  }

  remap(from: Heading, to: Heading) {
    const { width, height } = this.scene.scale;
    for (const speck of this.specks) {
      const next = remapPoint(speck.x, speck.y, from, to, width, height);
      speck.x = next.x;
      speck.y = next.y;
    }
    this.paint(this.scene.time.now);
  }

  private paint(now: number) {
    this.far.clear();
    this.near.clear();
    const { width, height } = this.scene.scale;
    for (const speck of this.specks) {
      const pulse = 0.82 + 0.18 * Math.sin(now * 0.0014 + speck.phase);
      const gfx = speck.near ? this.near : this.far;
      gfx.fillStyle(speck.color, speck.alpha * pulse);
      if (speck.wisp) {
        for (const ox of [-width, 0, width]) {
          for (const oy of [-height, 0, height]) {
            gfx.fillEllipse(speck.x + ox, speck.y + oy, speck.w, speck.h);
          }
        }
        continue;
      }
      gfx.fillRect(Math.round(speck.x), Math.round(speck.y), speck.size, speck.size);
    }
  }
}

function buildSpecks(theme: FieldTheme, width: number, height: number): Speck[] {
  const rand = mulberry32(seedFor(theme));
  const cream = toColor(mix(COLOR.cream, COLOR.sky, 0.48));
  const accent = toColor(mix(accentFor(theme), COLOR.sky, 0.7));
  const veil = toColor(mix(accentFor(theme), COLOR.sky, 0.82));
  const specks: Speck[] = [];
  for (let i = 0; i < 96; i += 1) {
    specks.push(
      mote(rand, width, height, {
        near: false,
        speed: 0.45 + rand() * 1.1,
        size: 1,
        alpha: 0.16 + rand() * 0.14,
        color: rand() < 0.78 ? cream : accent,
      }),
    );
  }
  for (let c = 0; c < 5; c += 1) {
    const cx = rand() * width;
    const cy = rand() * height;
    for (let n = 0; n < 7; n += 1) {
      specks.push(
        mote(rand, width, height, {
          near: false,
          speed: 0.5 + rand() * 0.7,
          size: 1,
          alpha: 0.12 + rand() * 0.1,
          color: cream,
          x: wrap(cx + (rand() - 0.5) * 54, width),
          y: wrap(cy + (rand() - 0.5) * 28, height),
        }),
      );
    }
  }
  for (let i = 0; i < 48; i += 1) {
    specks.push(
      mote(rand, width, height, {
        near: true,
        speed: 2.4 + rand() * 2.2,
        size: rand() < 0.18 ? 2 : 1,
        alpha: 0.12 + rand() * 0.12,
        color: rand() < 0.82 ? cream : accent,
      }),
    );
  }
  for (let i = 0; i < 8; i += 1) {
    specks.push(
      mote(rand, width, height, {
        near: false,
        speed: 0.28 + rand() * 0.22,
        size: 1,
        alpha: 0.07 + rand() * 0.04,
        color: veil,
        wisp: true,
        w: 48 + rand() * 70,
        h: 10 + rand() * 16,
      }),
    );
  }
  return specks;
}

function mote(
  rand: () => number,
  width: number,
  height: number,
  given: {
    near: boolean;
    speed: number;
    size: number;
    alpha: number;
    color: number;
    wisp?: boolean;
    w?: number;
    h?: number;
    x?: number;
    y?: number;
  },
): Speck {
  return {
    x: given.x ?? rand() * width,
    y: given.y ?? rand() * height,
    speed: given.speed,
    size: given.size,
    alpha: given.alpha,
    phase: rand() * Math.PI * 2,
    color: given.color,
    near: given.near,
    wisp: given.wisp === true,
    w: given.w ?? 0,
    h: given.h ?? 0,
  };
}

function accentFor(theme: FieldTheme): RGB {
  if (theme === 'foundry') {
    return COLOR.gold;
  }
  if (theme === 'glass') {
    return COLOR.glass;
  }
  if (theme === 'core') {
    return COLOR.hull;
  }
  return COLOR.cream;
}

function seedFor(theme: FieldTheme) {
  if (theme === 'foundry') {
    return 101;
  }
  if (theme === 'glass') {
    return 131;
  }
  if (theme === 'core') {
    return 163;
  }
  return 89;
}

function toColor(color: RGB) {
  return Phaser.Display.Color.GetColor(...color);
}

function wrap(value: number, max: number) {
  const next = value % max;
  return next < 0 ? next + max : next;
}
