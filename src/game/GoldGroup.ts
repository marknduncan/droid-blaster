import Phaser from 'phaser';

const SETTLE_MS = 260;
const MAGNET_START = 70;
const MAGNET_MAX = 520;
const MAGNET_ACCEL = 0.55;

export class Gold extends Phaser.Physics.Arcade.Sprite {
  value = 0;
  bornAt = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'gold');
  }

  drop(x: number, y: number, value: number, now: number) {
    this.value = value;
    this.bornAt = now;
    this.setTexture('gold');
    this.enableBody(true, x, y, true, true);
    const radius = Math.max(10, Math.round(Math.min(this.width, this.height) * 0.42));
    this.setCircle(radius);
    this.setVelocity(0, 0);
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
    const age = now - this.bornAt;
    if (age < SETTLE_MS) {
      this.setVelocity(0, 0);
      return;
    }
    const dx = shipX - this.x;
    const dy = shipY - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(MAGNET_MAX, MAGNET_START + (age - SETTLE_MS) * MAGNET_ACCEL);
    this.setVelocity((dx / dist) * speed, (dy / dist) * speed);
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

  drop(x: number, y: number, value: number, now: number): Gold | null {
    const nugget = this.getFirstDead(false) as Gold | null;
    if (!nugget) {
      return null;
    }
    nugget.drop(x, y, value, now);
    return nugget;
  }

  pullToward(shipX: number, shipY: number, now: number) {
    this.getChildren().forEach((child) => {
      (child as Gold).pullToward(shipX, shipY, now);
    });
  }
}
