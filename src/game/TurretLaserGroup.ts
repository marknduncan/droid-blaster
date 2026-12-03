import Phaser from 'phaser';

export class TurretLaser extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'turretLaser');
  }

  fire(x: number, y: number) {
    this.enableBody(true, x, y, true, true);
    this.setVelocityX(-560);
    this.play('turretLaser');
    this.setDepth(4);
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) {
      return;
    }
    const height = this.scene.scale.height;
    if (this.x < -40 || this.y < -40 || this.y > height + 40) {
      this.disableBody(true, true);
    }
  }
}

export class TurretLaserGroup extends Phaser.Physics.Arcade.Group {
  constructor(scene: Phaser.Scene) {
    super(scene.physics.world, scene);

    this.createMultiple({
      classType: TurretLaser,
      frameQuantity: 40,
      active: false,
      visible: false,
      key: 'turretLaser',
    });
  }

  fire(x: number, y: number) {
    const laser = this.getFirstDead(false) as TurretLaser | null;
    laser?.fire(x, y);
  }
}
