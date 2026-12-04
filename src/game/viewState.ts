import { Heading } from './layout';

/** Side-scroller (shoot right) or vertical shmup (shoot up). */
export type PlayHeading = Extract<Heading, 'right' | 'up'>;

let heading: PlayHeading = 'right';

export function currentHeading(): PlayHeading {
  return heading;
}

export function setHeading(next: PlayHeading): PlayHeading {
  heading = next;
  return heading;
}

export function toggleHeading(): PlayHeading {
  return setHeading(heading === 'right' ? 'up' : 'right');
}
