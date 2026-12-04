import Phaser from 'phaser';

const EDGE = 0.04;
const IN_MS = 160;
const OUT_MS = 180;

type SpinTarget = Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;

/** FEZ-style 90° turn: squash to the Y axis, swap the facing, open the new face. */
export function spinView(
  scene: Phaser.Scene,
  targets: SpinTarget[],
  onEdge: () => void,
  onDone: () => void,
): void {
  const live = targets.filter((target) => target.active);
  scene.tweens.add({
    targets: live,
    scaleX: EDGE,
    duration: IN_MS,
    ease: 'Cubic.in',
    onComplete: () => {
      onEdge();
      live.forEach((target) => {
        target.setScale(EDGE, target.scaleY);
      });
      scene.tweens.add({
        targets: live,
        scaleX: 1,
        duration: OUT_MS,
        ease: 'Cubic.out',
        onComplete: onDone,
      });
    },
  });
}
