export const GUN_MAX = 3;
export const START_CREDITS = 150;

export const GUN_COOLDOWN_MS = [280, 200, 140, 90];
export const GUN_COST = [0, 400, 850, 1500];
export const SPREAD_COST = 1100;
export const SHIELD_COST = 800;
export const HEART_COST = 1400;
export const MAGNET_COST = 1200;
export const SHIELD_MAX = 4;
export const SHIELD_RECHARGE_MS = 2800;

export type Loadout = {
  credits: number;
  gun: number;
  spread: boolean;
  shield: boolean;
  magnet: boolean;
};

export function freshLoadout(): Loadout {
  return { credits: START_CREDITS, gun: 0, spread: false, shield: false, magnet: false };
}

export function nextGunCost(gun: number): number | null {
  if (gun >= GUN_MAX) {
    return null;
  }
  return GUN_COST[gun + 1] ?? null;
}
