import Phaser from 'phaser';
import { Heading, headingVec, leftTheRear } from './layout';

const DRIFT = 140;

export class DataCube extends Phaser.Physics.Arcade.Sprite {
  cubeId = '';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'cube');
  }

  drop(x: number, y: number, cubeId: string, heading: Heading) {
    this.cubeId = cubeId;
    this.setTexture('cube');
    this.enableBody(true, x, y, true, true);
    const radius = Math.max(10, Math.round(Math.min(this.width, this.height) * 0.42));
    this.setCircle(radius);
    const forward = headingVec(heading);
    this.setVelocity(-forward.x * DRIFT, -forward.y * DRIFT);
    this.setAngle(0);
    this.setDepth(5);
    if (this.scene.anims.exists('cube')) {
      this.play('cube', true);
    }
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) {
      return;
    }
    if (leftTheRear(this)) {
      this.disableBody(true, true);
    }
  }
}

export class CubeGroup extends Phaser.Physics.Arcade.Group {
  constructor(scene: Phaser.Scene) {
    super(scene.physics.world, scene);
    this.createMultiple({
      classType: DataCube,
      frameQuantity: 8,
      active: false,
      visible: false,
      key: 'cube',
    });
  }

  drop(x: number, y: number, cubeId: string, heading: Heading): DataCube | null {
    const cube = this.getFirstDead(false) as DataCube | null;
    if (!cube) {
      return null;
    }
    cube.drop(x, y, cubeId, heading);
    return cube;
  }
}
