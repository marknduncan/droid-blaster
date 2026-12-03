import Phaser from 'phaser';

const LASER_FRAME = 2;

export class PlayerLaser extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'projectiles', LASER_FRAME);
  }

  fire(x: number, y: number, velocityX: number, velocityY: number) {
    this.enableBody(true, x, y, true, true);
    this.setVelocity(velocityX, velocityY);
    this.play('laser');
    this.setDepth(4);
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

export class LaserGroup extends Phaser.Physics.Arcade.Group {
  constructor(scene: Phaser.Scene) {
    super(scene.physics.world, scene);

    this.createMultiple({
      classType: PlayerLaser,
      frameQuantity: 48,
      active: false,
      visible: false,
      key: 'projectiles',
      frame: LASER_FRAME,
    });
  }

  fire(x: number, y: number, velocityX: number, velocityY: number) {
    const laser = this.getFirstDead(false) as PlayerLaser | null;
    laser?.fire(x, y, velocityX, velocityY);
  }
}
