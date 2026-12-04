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

export const HULL_IDS = ['keel', 'rake', 'bulk', 'glass'] as const;
export type HullId = (typeof HULL_IDS)[number];

export type HullSpec = {
  id: HullId;
  name: string;
  cost: number;
  speed: number;
  fireScale: number;
  hearts: number;
  spread: boolean;
  texture: string;
  blurb: string;
};

export const HULLS: HullSpec[] = [
  {
    id: 'keel',
    name: 'KEEL',
    cost: 0,
    speed: 420,
    fireScale: 1,
    hearts: 0,
    spread: false,
    texture: 'ship-keel',
    blurb: 'YOUR FIRST HULL.',
  },
  {
    id: 'rake',
    name: 'RAKE',
    cost: 700,
    speed: 520,
    fireScale: 0.82,
    hearts: 0,
    spread: false,
    texture: 'ship-rake',
    blurb: 'FAST AND THIN.',
  },
  {
    id: 'bulk',
    name: 'BULK',
    cost: 950,
    speed: 330,
    fireScale: 1.12,
    hearts: 1,
    spread: false,
    texture: 'ship-bulk',
    blurb: 'TOUGH AND SLOW.',
  },
  {
    id: 'glass',
    name: 'GLASS',
    cost: 1200,
    speed: 450,
    fireScale: 1,
    hearts: 0,
    spread: true,
    texture: 'ship-glass',
    blurb: 'BUILT IN SPREAD.',
  },
];

export const HULL_BY_ID: Record<HullId, HullSpec> = {
  keel: HULLS[0],
  rake: HULLS[1],
  bulk: HULLS[2],
  glass: HULLS[3],
};

export const WING_MAX = 2;
export const WING_GUN_MAX = 2;
export const WING_SLOT_COST = [550, 900];
export const WING_GUN_COST = [0, 400, 750];
export const WING_COOLDOWN_MS = [520, 360, 240];

export type WingFit = {
  owned: boolean;
  gun: number;
};

export type Loadout = {
  credits: number;
  hull: HullId;
  ownedHulls: HullId[];
  gun: number;
  spread: boolean;
  shield: boolean;
  magnet: boolean;
  wings: WingFit[];
};

export function freshLoadout(): Loadout {
  return {
    credits: START_CREDITS,
    hull: 'keel',
    ownedHulls: ['keel'],
    gun: 0,
    spread: false,
    shield: false,
    magnet: false,
    wings: [
      { owned: false, gun: 0 },
      { owned: false, gun: 0 },
    ],
  };
}

export function nextGunCost(gun: number): number | null {
  if (gun >= GUN_MAX) {
    return null;
  }
  return GUN_COST[gun + 1] ?? null;
}

export function nextWingGunCost(gun: number): number | null {
  if (gun >= WING_GUN_MAX) {
    return null;
  }
  return WING_GUN_COST[gun + 1] ?? null;
}

export function hullSpec(id: HullId): HullSpec {
  return HULL_BY_ID[id];
}

export function ownsHull(loadout: Loadout, id: HullId): boolean {
  return loadout.ownedHulls.includes(id);
}

export function canFitWing(loadout: Loadout): boolean {
  return loadout.wings.some((wing) => !wing.owned || wing.gun < WING_GUN_MAX);
}

export function grantWing(loadout: Loadout): boolean {
  const empty = loadout.wings.find((wing) => !wing.owned);
  if (empty) {
    empty.owned = true;
    return true;
  }
  const upgradable = loadout.wings.find((wing) => wing.owned && wing.gun < WING_GUN_MAX);
  if (upgradable) {
    upgradable.gun += 1;
    return true;
  }
  return false;
}
