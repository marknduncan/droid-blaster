import Phaser from 'phaser';
import { HEART_DROP_LEVEL } from './hearts';

export const TIMED_POWER_UP_KINDS = ['rapid', 'shield', 'spread'] as const;
export type TimedPowerUpKind = (typeof TIMED_POWER_UP_KINDS)[number];

export const POWER_UP_KINDS = [...TIMED_POWER_UP_KINDS, 'heart'] as const;
export type PowerUpKind = (typeof POWER_UP_KINDS)[number];

export const POWER_UP_DURATION_MS: Record<TimedPowerUpKind, number> = {
  rapid: 7000,
  shield: 6500,
  spread: 7000,
};

export function isTimedPowerUp(kind: PowerUpKind): kind is TimedPowerUpKind {
  return kind !== 'heart';
}

const DROP_CHANCE = 0.12;
/** Share of rare drops that become a heart container once higher levels unlock it. */
const HEART_DROP_WEIGHT = 0.28;

export type DropContext = {
  level: number;
  canGainHeart: boolean;
};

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

  tryDrop(x: number, y: number, context: DropContext) {
    if (this.countActive(true) > 0 || Math.random() > DROP_CHANCE) {
      return;
    }
    const kind = this.pickKind(context);
    const pickup = this.getFirstDead(false) as PowerUp | null;
    pickup?.spawn(x, y, kind);
  }

  private pickKind(context: DropContext): PowerUpKind {
    const heartUnlocked = context.canGainHeart && context.level >= HEART_DROP_LEVEL;
    if (heartUnlocked && Math.random() < HEART_DROP_WEIGHT) {
      return 'heart';
    }
    return TIMED_POWER_UP_KINDS[Phaser.Math.Between(0, TIMED_POWER_UP_KINDS.length - 1)];
  }
}
