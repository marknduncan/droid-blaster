import Phaser from 'phaser';

export class TurretLaser extends Phaser.Physics.Arcade.Sprite {
  power = 1;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'turretLaser');
  }

  fire(
    x: number,
    y: number,
    velocityX: number,
    velocityY: number,
    texture = 'turretLaser',
    power = 1,
  ) {
    this.power = power;
    this.setTexture(texture);
    this.enableBody(true, x, y, true, true);
    this.setVelocity(velocityX, velocityY);
    this.setAngle(Phaser.Math.RadToDeg(Math.atan2(velocityY, velocityX)));
    const anim = this.scene.anims.exists(texture) ? texture : 'turretLaser';
    this.play(anim, true);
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

export class TurretLaserGroup extends Phaser.Physics.Arcade.Group {
  constructor(scene: Phaser.Scene) {
    super(scene.physics.world, scene);

    this.createMultiple({
      classType: TurretLaser,
      frameQuantity: 120,
      active: false,
      visible: false,
      key: 'turretLaser',
    });
  }

  fire(
    x: number,
    y: number,
    velocityX: number,
    velocityY: number,
    texture = 'turretLaser',
    power = 1,
  ) {
    const laser = this.getFirstDead(false) as TurretLaser | null;
    laser?.fire(x, y, velocityX, velocityY, texture, power);
  }
}
