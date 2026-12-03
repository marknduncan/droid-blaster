import Phaser from 'phaser';

export const POWER_UP_KINDS = ['rapid', 'shield', 'spread'] as const;
export type PowerUpKind = (typeof POWER_UP_KINDS)[number];

export const POWER_UP_DURATION_MS: Record<PowerUpKind, number> = {
  rapid: 7000,
  shield: 6500,
  spread: 7000,
};

const DROP_CHANCE = 0.12;

export class PowerUp extends Phaser.Physics.Arcade.Sprite {
  kind: PowerUpKind = 'rapid';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'rapid');
  }

  spawn(x: number, y: number, kind: PowerUpKind) {
    this.kind = kind;
    this.setTexture(kind);
    this.enableBody(true, x, y, true, true);
    const radius = Math.max(12, Math.round(Math.min(this.width, this.height) * 0.42));
    this.setCircle(radius);
    this.setVelocity(-150, Phaser.Math.Between(-36, 36));
    this.setDepth(5);
    if (this.scene.anims.exists(kind)) {
      this.play(kind, true);
    }
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) {
      return;
    }
    if (this.x < -40 || this.y < -40 || this.y > this.scene.scale.height + 40) {
      this.disableBody(true, true);
    }
  }
}

export class PowerUpGroup extends Phaser.Physics.Arcade.Group {
  constructor(scene: Phaser.Scene) {
    super(scene.physics.world, scene);

    this.createMultiple({
      classType: PowerUp,
      frameQuantity: 12,
      active: false,
      visible: false,
      key: 'rapid',
    });
  }

  tryDrop(x: number, y: number) {
    if (this.countActive(true) > 0 || Math.random() > DROP_CHANCE) {
      return;
    }
    const kind = POWER_UP_KINDS[Phaser.Math.Between(0, POWER_UP_KINDS.length - 1)];
    const pickup = this.getFirstDead(false) as PowerUp | null;
    pickup?.spawn(x, y, kind);
  }
}
