import Phaser from 'phaser';
import { Heading, headingVec } from './layout';

const DRIFT = 140;
const MAGNET_START = 70;
const MAGNET_MAX = 520;
const MAGNET_ACCEL = 0.55;

export class Gold extends Phaser.Physics.Arcade.Sprite {
  value = 0;
  bornAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'gold');
  }

  drop(x: number, y: number, value: number, now: number, heading: Heading) {
    this.value = value;
    this.bornAt = now;
    this.setTexture('gold');
    this.enableBody(true, x, y, true, true);
    const radius = Math.max(10, Math.round(Math.min(this.width, this.height) * 0.42));
    this.setCircle(radius);
    const forward = headingVec(heading);
    this.setVelocity(-forward.x * DRIFT, -forward.y * DRIFT);
    this.setAngle(0);
    this.setDepth(5);
    if (this.scene.anims.exists('gold')) {
      this.play('gold', true);
    }
  }

  pullToward(shipX: number, shipY: number, now: number) {
    if (!this.active) {
      return;
    }
    const dx = shipX - this.x;
    const dy = shipY - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(MAGNET_MAX, MAGNET_START + (now - this.bornAt) * MAGNET_ACCEL);
    this.setVelocity((dx / dist) * speed, (dy / dist) * speed);
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) {
      return;
    }
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    if (this.x < -40 || this.x > width + 40 || this.y < -40 || this.y > height + 40) {
      this.disableBody(true, true);
    }
  }
}

export class GoldGroup extends Phaser.Physics.Arcade.Group {
  constructor(scene: Phaser.Scene) {
    super(scene.physics.world, scene);
    this.createMultiple({
      classType: Gold,
      frameQuantity: 24,
      active: false,
      visible: false,
      key: 'gold',
    });
  }

  drop(x: number, y: number, value: number, now: number, heading: Heading): Gold | null {
    const nugget = this.getFirstDead(false) as Gold | null;
    if (!nugget) {
      return null;
    }
    nugget.drop(x, y, value, now, heading);
    return nugget;
  }

  pullToward(shipX: number, shipY: number, now: number) {
    this.getChildren().forEach((child) => {
      (child as Gold).pullToward(shipX, shipY, now);
    });
  }
}
