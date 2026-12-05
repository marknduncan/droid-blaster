import Phaser from 'phaser';
import { headingAngle, headingVec, remapPoint, Heading } from './layout';
import { LaserGroup } from './LaserGroup';
import { Loadout, WING_COOLDOWN_MS, WING_MAX } from './loadout';

const SHOT_SPEED = 640;
const FOLLOW = 0.22;

export class WingBay {
  readonly sprites: Phaser.GameObjects.Sprite[];
  private fireAt = [0, 0];

  constructor(scene: Phaser.Scene) {
    this.sprites = [0, 1].map(() =>
      scene.add.sprite(-80, -80, 'wing').setDepth(5.5).setVisible(false),
    );
  }

  sync(
    loadout: Loadout,
    heading: Heading,
    shipX: number,
    shipY: number,
    live: boolean,
  ): void {
    const forward = headingVec(heading);
    const perp = { x: -forward.y, y: forward.x };
    const angle = headingAngle(heading);
    for (let slot = 0; slot < WING_MAX; slot += 1) {
      const sprite = this.sprites[slot];
      const owned = Boolean(loadout.wings[slot]?.owned && live);
      if (!owned) {
        sprite.anims.stop();
        sprite.setVisible(false);
        continue;
      }
      const side = slot === 0 ? 1 : -1;
      const tx = shipX - forward.x * 26 + perp.x * side * 52;
      const ty = shipY - forward.y * 26 + perp.y * side * 52;
      sprite.x += (tx - sprite.x) * FOLLOW;
      sprite.y += (ty - sprite.y) * FOLLOW;
      sprite.setAngle(angle);
      sprite.setVisible(true);
      sprite.play('wing', true);
    }
  }

  snap(loadout: Loadout, heading: Heading, shipX: number, shipY: number): void {
    const forward = headingVec(heading);
    const perp = { x: -forward.y, y: forward.x };
    for (let slot = 0; slot < WING_MAX; slot += 1) {
      const sprite = this.sprites[slot];
      const owned = Boolean(loadout.wings[slot]?.owned);
      const side = slot === 0 ? 1 : -1;
      sprite.setPosition(shipX - forward.x * 26 + perp.x * side * 52, shipY - forward.y * 26 + perp.y * side * 52);
      sprite.setAngle(headingAngle(heading));
      if (owned) {
        sprite.setVisible(true);
      } else {
        sprite.anims.stop();
        sprite.setVisible(false);
      }
    }
  }

  tryFire(loadout: Loadout, heading: Heading, now: number, lasers: LaserGroup): void {
    const forward = headingVec(heading);
    for (let slot = 0; slot < WING_MAX; slot += 1) {
      const wing = loadout.wings[slot];
      const sprite = this.sprites[slot];
      if (!wing?.owned || !sprite.visible) {
        continue;
      }
      if (now < this.fireAt[slot]) {
        continue;
      }
      const gun = Math.max(0, Math.min(WING_COOLDOWN_MS.length - 1, wing.gun));
      this.fireAt[slot] = now + WING_COOLDOWN_MS[gun];
      const x = sprite.x + forward.x * sprite.width * 0.46;
      const y = sprite.y + forward.y * sprite.height * 0.46;
      lasers.fire(x, y, forward.x * SHOT_SPEED, forward.y * SHOT_SPEED);
    }
  }

  remap(from: Heading, to: Heading, width: number, height: number): void {
    this.sprites.forEach((sprite) => {
      const next = remapPoint(sprite.x, sprite.y, from, to, width, height);
      sprite.setPosition(next.x, next.y);
      sprite.setAngle(headingAngle(to));
    });
  }

  hide(): void {
    this.sprites.forEach((sprite) => {
      sprite.anims.stop();
      sprite.setVisible(false);
    });
  }

  liveCount(): number {
    return this.sprites.filter((sprite) => sprite.visible).length;
  }
}
