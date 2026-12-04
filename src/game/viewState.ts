import { TrixelFacing } from './Trixels/view';

let facing: TrixelFacing = 'east';

export function currentFacing(): TrixelFacing {
  return facing;
}

export function setCurrentFacing(next: TrixelFacing): TrixelFacing {
  facing = next;
  return facing;
}
