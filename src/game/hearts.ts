export const HEART_COUNT = 4;
export const HEART_PIPS = 4;
export const HEART_MAX = HEART_COUNT * HEART_PIPS;

/**
 * How many of a heart's four pips remain.
 * One hit removes one pip (one quarter of one heart). Hearts empty right to
 * left: 16 → 4,4,4,3 then 4,4,4,2 … then 4,4,4,0.
 */
export function pipsForHeart(hp: number, index: number): number {
  if (index < 0 || index >= HEART_COUNT) {
    return 0;
  }
  return Math.max(0, Math.min(HEART_PIPS, hp - index * HEART_PIPS));
}

/** Spritesheet frame for 1–4 pips. Full is frame 0; a last pip is frame 3. */
export function frameForPips(pips: number): number {
  return HEART_PIPS - pips;
}
