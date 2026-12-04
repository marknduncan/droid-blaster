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
  const live = targets.filter((target) => target?.active);
  live.forEach((target) => scene.tweens.killTweensOf(target));
  const proxy = { scaleX: 1 };
  const apply = (value: number) => {
    live.forEach((target) => target.setScale(value, target.scaleY));
  };
  let flipped = false;
  let finished = false;
  const edge = () => {
    if (flipped) {
      return;
    }
    flipped = true;
    onEdge();
    apply(EDGE);
  };
  const done = () => {
    if (finished) {
      return;
    }
    finished = true;
    apply(1);
    onDone();
  };
  scene.tweens.add({
    targets: proxy,
    scaleX: EDGE,
    duration: IN_MS,
    ease: 'Cubic.in',
    onUpdate: () => apply(proxy.scaleX),
    onComplete: () => {
      edge();
      scene.tweens.add({
        targets: proxy,
        scaleX: 1,
        duration: OUT_MS,
        ease: 'Cubic.out',
        onUpdate: () => apply(proxy.scaleX),
        onComplete: done,
      });
    },
  });
}
