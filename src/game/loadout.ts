export const GUN_MAX = 3;
export const START_CREDITS = 400;

export const GUN_COOLDOWN_MS = [280, 200, 140, 90];
export const GUN_COST = [0, 200, 350, 550];
export const SPREAD_COST = 400;
export const SHIELD_COST = 300;
export const HEART_COST = 600;

export type Loadout = {
  credits: number;
  gun: number;
  spread: boolean;
  shield: boolean;
};

export function freshLoadout(): Loadout {
  return { credits: START_CREDITS, gun: 0, spread: false, shield: false };
}

export function nextGunCost(gun: number): number | null {
  if (gun >= GUN_MAX) {
    return null;
  }
  return GUN_COST[gun + 1] ?? null;
}
