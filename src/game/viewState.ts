import { Heading } from './layout';

/** Side-scroller (shoot right) or vertical shmup (shoot up). */
export type PlayHeading = Extract<Heading, 'right' | 'up'>;

let heading: PlayHeading = 'right';

export function currentHeading(): PlayHeading {
  return heading;
}

export function toggleHeading(): PlayHeading {
  heading = heading === 'right' ? 'up' : 'right';
  return heading;
}
