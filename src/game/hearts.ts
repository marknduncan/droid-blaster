export const HEART_START_COUNT = 4;
export const HEART_MAX_COUNT = 8;
export const HEART_PIPS = 4;
export const HEART_START_HP = HEART_START_COUNT * HEART_PIPS;

/** Extra heart containers can drop from the first waves. */
export const HEART_DROP_LEVEL = 1;

export function heartMaxHp(containers: number): number {
  return containers * HEART_PIPS;
}

/**
 * How many of a heart's four pips remain.
 * Hits knock out top-right, then bottom-right, then top-left, then bottom-left.
 * Hearts empty right to left. Empty containers stay as grey shells.
 */
export function pipsForHeart(hp: number, index: number, containers: number): number {
  if (index < 0 || index >= containers) {
    return 0;
  }
  return Math.max(0, Math.min(HEART_PIPS, hp - index * HEART_PIPS));
}

/** Spritesheet frame for 0–4 pips. Full is frame 0; empty grey is frame 4. */
export function frameForPips(pips: number): number {
  return HEART_PIPS - pips;
}
