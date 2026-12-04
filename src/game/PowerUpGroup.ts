import Phaser from 'phaser';
import { HEART_DROP_LEVEL } from './hearts';
import { applyPickupDrift, Heading, leftTheRear } from './layout';

export const TIMED_POWER_UP_KINDS = ['rapid', 'shield', 'spread'] as const;
export type TimedPowerUpKind = (typeof TIMED_POWER_UP_KINDS)[number];

export const POWER_UP_KINDS = [...TIMED_POWER_UP_KINDS, 'heart', 'wing'] as const;
export type PowerUpKind = (typeof POWER_UP_KINDS)[number];

export const POWER_UP_DURATION_MS: Record<TimedPowerUpKind, number> = {
  rapid: 7000,
  shield: 6500,
  spread: 7000,
};

export function isTimedPowerUp(kind: PowerUpKind): kind is TimedPowerUpKind {
  return kind === 'rapid' || kind === 'shield' || kind === 'spread';
}

/** Share of rare drops that become a heart container once higher levels unlock it. */
const HEART_DROP_WEIGHT = 0.22;
const WING_DROP_WEIGHT = 0.2;
const PITY_KILLS = 3;

export type DropContext = {
  level: number;
  heading: Heading;
  kinds: PowerUpKind[];
};

export function dropChance(level: number): number {
  if (level <= 1) {
    return 0.34;
  }
  if (level === 2) {
    return 0.26;
  }
  if (level === 3) {
    return 0.18;
  }
  return 0.12;
}

export class PowerUp extends Phaser.Physics.Arcade.Sprite {
  kind: PowerUpKind = 'rapid';

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'rapid');
  }

  spawn(x: number, y: number, kind: PowerUpKind, heading: Heading) {
    this.kind = kind;
    this.setTexture(kind);
    if (typeof this.setFrame === 'function' && this.frame) {
      this.setFrame(0);
    }
    this.enableBody(true, x, y, true, true);
    const radius = Math.max(10, Math.round(Math.min(this.width, this.height, 48) * 0.42));
    this.setCircle(radius);
    applyPickupDrift(this, heading);
    this.setAngle(0);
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
    if (leftTheRear(this)) {
      this.disableBody(true, true);
    }
  }
}

export class PowerUpGroup extends Phaser.Physics.Arcade.Group {
  killsSinceDrop = 0;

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

  resetPity() {
    this.killsSinceDrop = 0;
  }

  tryDrop(x: number, y: number, context: DropContext): boolean {
    this.killsSinceDrop += 1;
    if (context.kinds.length === 0) {
      return false;
    }
    const pity = this.killsSinceDrop >= PITY_KILLS;
    if (this.countActive(true) > 0 || (!pity && Math.random() > dropChance(context.level))) {
      return false;
    }
    const kind = pickDropKind(context);
    const pickup = this.getFirstDead(false) as PowerUp | null;
    if (!kind || !pickup) {
      return false;
    }
    pickup.spawn(x, y, kind, context.heading);
    this.killsSinceDrop = 0;
    return true;
  }

  drop(x: number, y: number, kind: PowerUpKind, heading: Heading): PowerUp | null {
    const pickup = this.getFirstDead(false) as PowerUp | null;
    if (!pickup) {
      return null;
    }
    pickup.spawn(x, y, kind, heading);
    return pickup;
  }

}

export function pickDropKind(context: DropContext): PowerUpKind | null {
  const kinds = context.kinds;
  if (kinds.length === 0) {
    return null;
  }
  const wantHeart = kinds.includes('heart') && context.level >= HEART_DROP_LEVEL;
  const wantWing = kinds.includes('wing');
  if (wantHeart && Math.random() < HEART_DROP_WEIGHT) {
    return 'heart';
  }
  if (wantWing && Math.random() < WING_DROP_WEIGHT) {
    return 'wing';
  }
  const timed = TIMED_POWER_UP_KINDS.filter((kind) => kinds.includes(kind));
  if (timed.length > 0) {
    return timed[Phaser.Math.Between(0, timed.length - 1)];
  }
  if (wantHeart) {
    return 'heart';
  }
  if (wantWing) {
    return 'wing';
  }
  return kinds[0] ?? null;
}
