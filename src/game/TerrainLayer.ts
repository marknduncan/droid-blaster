import Phaser from 'phaser';
import { Heading, remapPoint } from './layout';
import { FieldTheme } from './Trixels/models';
import { COLOR, mix, RGB } from './Trixels/palette';
import { mulberry32 } from './Trixels/random';

type Shape = 'mound' | 'mesa' | 'span' | 'shard';

type Land = {
  x: number;
  y: number;
  w: number;
  h: number;
  shape: Shape;
  parallax: number;
  color: number;
  alpha: number;
};

/**
 * Slow mid-ground silhouettes. Mixed toward sky and drawn under the stars
 * so they read as terrain, not ships or shots.
 */
export class TerrainLayer {
  readonly gfx: Phaser.GameObjects.Graphics;
  theme: FieldTheme = 'keel';
  private land: Land[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    theme: FieldTheme = 'keel',
  ) {
    this.gfx = scene.add.graphics().setDepth(0.4).setScrollFactor(0);
    this.setTheme(theme);
  }

  get pieceCount() {
    return this.land.length;
  }

  setTheme(theme: FieldTheme) {
    this.theme = theme;
    const { width, height } = this.scene.scale;
    this.land = buildLand(theme, width, height);
    this.paint();
  }

  scroll(dx: number, dy: number) {
    const { width, height } = this.scene.scale;
    for (const piece of this.land) {
      piece.x = wrap(piece.x + dx * piece.parallax, width);
      piece.y = wrap(piece.y + dy * piece.parallax, height);
    }
    this.paint();
  }

  remap(from: Heading, to: Heading) {
    const { width, height } = this.scene.scale;
    for (const piece of this.land) {
      const next = remapPoint(piece.x, piece.y, from, to, width, height);
      piece.x = next.x;
      piece.y = next.y;
    }
    this.paint();
  }

  private paint() {
    this.gfx.clear();
    const { width, height } = this.scene.scale;
    for (const piece of this.land) {
      this.gfx.fillStyle(piece.color, piece.alpha);
      for (const ox of [-width, 0, width]) {
        for (const oy of [-height, 0, height]) {
          stamp(this.gfx, piece, piece.x + ox, piece.y + oy);
        }
      }
    }
  }
}

function stamp(gfx: Phaser.GameObjects.Graphics, piece: Land, x: number, y: number) {
  if (piece.shape === 'mound') {
    gfx.fillEllipse(x, y, piece.w, piece.h);
    return;
  }
  if (piece.shape === 'mesa') {
    gfx.fillRoundedRect(x - piece.w / 2, y - piece.h / 2, piece.w, piece.h, 8);
    return;
  }
  if (piece.shape === 'span') {
    gfx.fillRoundedRect(x - piece.w / 2, y - piece.h / 2, piece.w, piece.h, 4);
    return;
  }
  gfx.fillTriangle(
    x,
    y - piece.h / 2,
    x - piece.w / 2,
    y + piece.h / 2,
    x + piece.w / 2,
    y + piece.h / 2,
  );
}

function buildLand(theme: FieldTheme, width: number, height: number): Land[] {
  const rand = mulberry32(seedFor(theme));
  const rock = toColor(mix(COLOR.metal, COLOR.sky, 0.22));
  const shade = toColor(mix(COLOR.ink, COLOR.sky, 0.12));
  const land: Land[] = [];
  for (let i = 0; i < 8; i += 1) {
    land.push({
      x: rand() * width,
      y: height * (0.68 + rand() * 0.28),
      w: 120 + rand() * 160,
      h: 16 + rand() * 22,
      shape: 'mound',
      parallax: 0.22 + rand() * 0.08,
      color: i % 2 === 0 ? rock : shade,
      alpha: 0.12 + rand() * 0.06,
    });
  }
  const extra = extrasFor(theme);
  for (let i = 0; i < 5; i += 1) {
    const shape = extra[i % extra.length];
    const span = shape === 'span';
    const shard = shape === 'shard';
    land.push({
      x: rand() * width,
      y: height * (0.7 + rand() * 0.24),
      w: shard ? 40 + rand() * 36 : span ? 100 + rand() * 80 : 48 + rand() * 56,
      h: shard ? 36 + rand() * 28 : span ? 8 + rand() * 5 : 18 + rand() * 22,
      shape,
      parallax: 0.34 + rand() * 0.1,
      color: i % 2 === 0 ? rock : shade,
      alpha: 0.13 + rand() * 0.05,
    });
  }
  return land;
}

function extrasFor(theme: FieldTheme): Shape[] {
  if (theme === 'foundry') {
    return ['mesa', 'mesa', 'span'];
  }
  if (theme === 'glass') {
    return ['shard', 'shard', 'mound'];
  }
  if (theme === 'core') {
    return ['span', 'mesa', 'span'];
  }
  return ['span', 'mound', 'mesa'];
}

function seedFor(theme: FieldTheme) {
  if (theme === 'foundry') {
    return 29;
  }
  if (theme === 'glass') {
    return 47;
  }
  if (theme === 'core') {
    return 73;
  }
  return 11;
}

function toColor(color: RGB) {
  return Phaser.Display.Color.GetColor(...color);
}

function wrap(value: number, max: number) {
  const next = value % max;
  return next < 0 ? next + max : next;
}
