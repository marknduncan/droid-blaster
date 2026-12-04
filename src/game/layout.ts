import { TrixelFacing } from './Trixels/view';

/** Screen-forward after a 90° playfield turn. East starts as a right-scrolling shmup. */
export type Heading = 'right' | 'down' | 'left' | 'up';

const HEADINGS: Heading[] = ['right', 'down', 'left', 'up'];

export const HEADING_FOR: Record<TrixelFacing, Heading> = {
  east: 'right',
  south: 'down',
  west: 'left',
  north: 'up',
};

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

export function headingLabel(heading: Heading): string {
  return heading.toUpperCase();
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
