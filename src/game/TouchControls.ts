import Phaser from 'phaser';
import { PixelLabel } from './Trixels/label';
import { COLOR } from './Trixels/palette';

const STICK_RADIUS = 78;
const DEAD_ZONE = 10;
const PAUSE_W = 120;
const PAUSE_H = 44;
const ink = Phaser.Display.Color.GetColor(...COLOR.ink);
const cream = Phaser.Display.Color.GetColor(...COLOR.cream);
const gold = Phaser.Display.Color.GetColor(...COLOR.gold);

/**
 * Twin-thumb combat: one finger drags left to move, another holds right to fire.
 * View facing follows device orientation (no dedicated turn button).
 * Phaser needs extra pointers enabled or the second thumb is ignored.
 */
export class TouchControls {
  moveX = 0;
  moveY = 0;
  firing = false;

  private combat = false;
  private moveId: number | null = null;
  private fireId: number | null = null;
  private originX = 0;
  private originY = 0;
  private readonly midX: number;
  private readonly width: number;
  private readonly pauseX: number;
  private readonly pauseY: number;

  private readonly pauseHit: Phaser.GameObjects.Zone;
  private readonly pauseLabel: PixelLabel;
  private readonly base: Phaser.GameObjects.Arc;
  private readonly thumb: Phaser.GameObjects.Arc;
  private readonly fireGlow: Phaser.GameObjects.Arc;

  private readonly onPointerDown: (pointer: Phaser.Input.Pointer) => void;
  private readonly onPointerMove: (pointer: Phaser.Input.Pointer) => void;
  private readonly onPointerUp: (pointer: Phaser.Input.Pointer) => void;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onPause: () => void,
  ) {
    const { width, height } = scene.scale;
    this.width = width;
    this.midX = width * 0.5;
    // Sit under the GOLD strip so the tap target is clear of the HUD.
    this.pauseX = width - 16 - PAUSE_W / 2;
    this.pauseY = 66;
    const depth = 240;

    // Default Phaser input is one finger (+ mouse). Add room for move + fire + UI.
    scene.input.addPointer(3);

    this.base = scene.add
      .circle(0, 0, STICK_RADIUS, ink, 0.22)
      .setDepth(depth + 1)
      .setScrollFactor(0)
      .setVisible(false);
    this.thumb = scene.add
      .circle(0, 0, 28, cream, 0.35)
      .setDepth(depth + 2)
      .setScrollFactor(0)
      .setVisible(false);
    this.fireGlow = scene.add
      .circle(width - 88, height - 88, 46, gold, 0.18)
      .setDepth(depth + 1)
      .setScrollFactor(0)
      .setVisible(false);

    this.pauseHit = scene.add
      .zone(this.pauseX, this.pauseY, PAUSE_W, PAUSE_H)
      .setDepth(depth + 3)
      .setScrollFactor(0);
    this.pauseLabel = new PixelLabel(this.scene, this.pauseX, this.pauseY, 'PAUSE', 2);
    this.pauseLabel.image.setOrigin(0.5).setDepth(depth + 4).setAlpha(0.7);

    this.onPointerDown = (pointer) => this.handleDown(pointer);
    this.onPointerMove = (pointer) => this.handleMove(pointer);
    this.onPointerUp = (pointer) => this.handleUp(pointer);

    // pointerdown is more reliable than pointerup for a discrete chrome tap.
    this.pauseHit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.combat) {
        return;
      }
      pointer.event?.preventDefault?.();
      this.onPause();
    });

    scene.input.on('pointerdown', this.onPointerDown);
    scene.input.on('pointermove', this.onPointerMove);
    scene.input.on('pointerup', this.onPointerUp);
    scene.input.on('pointerupoutside', this.onPointerUp);

    this.setCombatActive(false);
  }

  setCombatActive(active: boolean): void {
    if (this.combat === active) {
      if (!active) {
        this.clearMove();
        this.clearFire();
      }
      return;
    }
    this.combat = active;
    if (!active) {
      this.clearMove();
      this.clearFire();
      this.pauseHit.disableInteractive();
    } else {
      this.pauseHit.setInteractive({ useHandCursor: true });
    }
    this.pauseLabel.setVisible(active);
  }

  destroy(): void {
    this.scene.input.off('pointerdown', this.onPointerDown);
    this.scene.input.off('pointermove', this.onPointerMove);
    this.scene.input.off('pointerup', this.onPointerUp);
    this.scene.input.off('pointerupoutside', this.onPointerUp);
    this.pauseHit.destroy();
    this.pauseLabel.image.destroy();
    this.base.destroy();
    this.thumb.destroy();
    this.fireGlow.destroy();
  }

  private handleDown(pointer: Phaser.Input.Pointer): void {
    if (!this.combat) {
      return;
    }
    // Pause chrome owns that tap.
    if (this.inPauseChrome(pointer.x, pointer.y)) {
      return;
    }
    if (pointer.x < this.midX) {
      if (this.moveId !== null) {
        return;
      }
      this.moveId = pointer.id;
      this.originX = pointer.worldX;
      this.originY = pointer.worldY;
      this.base.setPosition(this.originX, this.originY).setVisible(true);
      this.thumb.setPosition(this.originX, this.originY).setVisible(true);
      this.updateStick(pointer.worldX, pointer.worldY);
      return;
    }
    if (this.fireId !== null) {
      return;
    }
    this.fireId = pointer.id;
    this.firing = true;
    this.fireGlow.setVisible(true);
  }

  private handleMove(pointer: Phaser.Input.Pointer): void {
    if (!this.combat || pointer.id !== this.moveId) {
      return;
    }
    this.updateStick(pointer.worldX, pointer.worldY);
  }

  private handleUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.moveId) {
      this.clearMove();
    }
    if (pointer.id === this.fireId) {
      this.clearFire();
    }
  }

  private inPauseChrome(x: number, y: number): boolean {
    return (
      Math.abs(x - this.pauseX) <= PAUSE_W / 2 && Math.abs(y - this.pauseY) <= PAUSE_H / 2
    );
  }

  private updateStick(x: number, y: number): void {
    let dx = x - this.originX;
    let dy = y - this.originY;
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_RADIUS) {
      dx = (dx / dist) * STICK_RADIUS;
      dy = (dy / dist) * STICK_RADIUS;
    }
    this.thumb.setPosition(this.originX + dx, this.originY + dy);
    const live = Math.hypot(dx, dy);
    if (live < DEAD_ZONE) {
      this.moveX = 0;
      this.moveY = 0;
      return;
    }
    this.moveX = dx / STICK_RADIUS;
    this.moveY = dy / STICK_RADIUS;
  }

  private clearMove(): void {
    this.moveId = null;
    this.moveX = 0;
    this.moveY = 0;
    this.base.setVisible(false);
    this.thumb.setVisible(false);
  }

  private clearFire(): void {
    this.fireId = null;
    this.firing = false;
    this.fireGlow.setVisible(false);
  }
}
