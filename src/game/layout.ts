/** Play uses right (side-scroller) and up (vertical shmup). Down/left stay for remap math. */
export type Heading = 'right' | 'down' | 'left' | 'up';

const HEADINGS: Heading[] = ['right', 'down', 'left', 'up'];

export function headingVec(heading: Heading): { x: number; y: number } {
  switch (heading) {
    case 'right':
      return { x: 1, y: 0 };
    case 'down':
      return { x: 0, y: 1 };
    case 'left':
      return { x: -1, y: 0 };
    case 'up':
      return { x: 0, y: -1 };
  }
}

/** Phaser angles are clockwise with Y down. */
export function headingAngle(heading: Heading): number {
  switch (heading) {
    case 'right':
      return 0;
    case 'down':
      return 90;
    case 'left':
      return 180;
    case 'up':
      return 270;
  }
}

export function isVertical(heading: Heading): boolean {
  return heading === 'up' || heading === 'down';
}

/**
 * depth 0 is the ship's rear edge, 1 is the incoming front.
 * across 0→1 follows a clockwise perpendicular, so a 90° turn keeps "up" mapping to "right".
 */
export function toField(
  x: number,
  y: number,
  heading: Heading,
  width: number,
  height: number,
): { depth: number; across: number } {
  switch (heading) {
    case 'right':
      return { depth: x / width, across: y / height };
    case 'down':
      return { depth: y / height, across: 1 - x / width };
    case 'left':
      return { depth: 1 - x / width, across: 1 - y / height };
    case 'up':
      return { depth: 1 - y / height, across: x / width };
  }
}

export function fromField(
  depth: number,
  across: number,
  heading: Heading,
  width: number,
  height: number,
): { x: number; y: number } {
  switch (heading) {
    case 'right':
      return { x: depth * width, y: across * height };
    case 'down':
      return { x: (1 - across) * width, y: depth * height };
    case 'left':
      return { x: (1 - depth) * width, y: (1 - across) * height };
    case 'up':
      return { x: across * width, y: (1 - depth) * height };
  }
}

export function remapPoint(
  x: number,
  y: number,
  from: Heading,
  to: Heading,
  width: number,
  height: number,
): { x: number; y: number } {
  const local = toField(x, y, from, width, height);
  return fromField(local.depth, local.across, to, width, height);
}

/** Keep field depth/across while changing board size and/or heading. */
export function projectPoint(
  x: number,
  y: number,
  from: Heading,
  fromWidth: number,
  fromHeight: number,
  to: Heading,
  toWidth: number,
  toHeight: number,
): { x: number; y: number } {
  const local = toField(x, y, from, fromWidth, fromHeight);
  return fromField(local.depth, local.across, to, toWidth, toHeight);
}

export function rotateVel(vx: number, vy: number, from: Heading, to: Heading): { x: number; y: number } {
  const steps = (HEADINGS.indexOf(to) - HEADINGS.indexOf(from) + HEADINGS.length) % HEADINGS.length;
  let x = vx;
  let y = vy;
  for (let i = 0; i < steps; i += 1) {
    const nextX = -y;
    const nextY = x;
    x = nextX;
    y = nextY;
  }
  return { x, y };
}

export function shipHome(heading: Heading, width: number, height: number): { x: number; y: number } {
  const combat = isVertical(heading) ? height : width;
  return fromField(150 / combat, 0.5, heading, width, height);
}

export function wallRect(
  heading: Heading,
  width: number,
  height: number,
): { x: number; y: number; w: number; h: number } {
  const t = 0.38;
  switch (heading) {
    case 'right':
      return { x: width * t, y: height / 2, w: 28, h: height };
    case 'down':
      return { x: width / 2, y: height * t, w: width, h: 28 };
    case 'left':
      return { x: width * (1 - t), y: height / 2, w: 28, h: height };
    case 'up':
      return { x: width / 2, y: height * (1 - t), w: width, h: 28 };
  }
}

export type PlayBounds = {
  heading: Heading;
  width: number;
  height: number;
  minDepth: number;
  maxDepth: number;
  diveDepth: number;
  minAcross: number;
  maxAcross: number;
};

export function enemyBounds(heading: Heading, width: number, height: number): PlayBounds {
  const combat = isVertical(heading) ? height : width;
  const across = isVertical(heading) ? width : height;
  return {
    heading,
    width,
    height,
    minDepth: 0.48,
    maxDepth: 1 - 40 / combat,
    diveDepth: 170 / combat,
    minAcross: 96 / across,
    maxAcross: 1 - 96 / across,
  };
}

/** Speed every pickup uses so gold, cubes, powerups, and wings drift the same way. */
export const PICKUP_DRIFT = 140;

export function applyPickupDrift(
  sprite: { setVelocity: (x: number, y: number) => unknown },
  heading: Heading,
  speed = PICKUP_DRIFT,
): void {
  const forward = headingVec(heading);
  sprite.setVelocity(-forward.x * speed, -forward.y * speed);
}

/** True once a drifting pickup has left the rear of the field. Incoming off-screen drops stay. */
export function leftTheRear(sprite: { x: number; y: number; body?: { velocity?: { x: number; y: number } } | null; scene: { scale: { width: number; height: number } } }): boolean {
  const vx = sprite.body?.velocity?.x ?? 0;
  const vy = sprite.body?.velocity?.y ?? 0;
  const width = sprite.scene.scale.width;
  const height = sprite.scene.scale.height;
  if (vx < -1) {
    return sprite.x < -40;
  }
  if (vx > 1) {
    return sprite.x > width + 40;
  }
  if (vy < -1) {
    return sprite.y < -40;
  }
  if (vy > 1) {
    return sprite.y > height + 40;
  }
  return sprite.x < -40 || sprite.x > width + 40 || sprite.y < -40 || sprite.y > height + 40;
}

export function clampToBounds(
  x: number,
  y: number,
  bounds: PlayBounds,
  allowDive: boolean,
): { x: number; y: number } {
  const local = toField(x, y, bounds.heading, bounds.width, bounds.height);
  const minDepth = allowDive ? bounds.diveDepth : bounds.minDepth;
  const depth = Math.min(bounds.maxDepth, Math.max(minDepth, local.depth));
  const across = Math.min(bounds.maxAcross, Math.max(bounds.minAcross, local.across));
  return fromField(depth, across, bounds.heading, bounds.width, bounds.height);
}
