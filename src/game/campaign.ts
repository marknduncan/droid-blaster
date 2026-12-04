import { EnemyKind } from './Enemy';

export type Formation = 'line' | 'stagger' | 'pincer' | 'wall' | 'swarm' | 'boss';

export type WaveDef = {
  name: string;
  formation: Formation;
  ships: EnemyKind[];
};

export type Sector = {
  id: number;
  name: string;
  spaceKey: string;
  tint: number;
  brief: string[];
  after: string[];
  waves: WaveDef[];
};

export type Slot = { across: number; depth: number };

export const WIN_LINES = ['THE CORE IS COLD', 'KEEL GOES QUIET', 'THE LINE IS CUT'];

export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'KEEL RING',
    spaceKey: 'space',
    tint: 0xe8d4a8,
    brief: ['SCRAP ORBIT KEEL', 'A FOUNDRY AI PRINTS', 'WAR DROIDS FROM JUNK', 'YOU FLY THE LAST', 'HONEST SHIP'],
    after: ['THE WARDEN FALLS', 'FOUNDRY HEAT AHEAD'],
    waves: [
      { name: 'RING MICE', formation: 'line', ships: ['scout', 'scout', 'scout', 'scout'] },
      { name: 'LOOSE BOLTS', formation: 'stagger', ships: ['scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'SPOTTERS', formation: 'pincer', ships: ['scout', 'gunner', 'gunner', 'scout'] },
      { name: 'CROSSFIRE', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'RING GUARD', formation: 'stagger', ships: ['gunner', 'scout', 'gunner', 'scout', 'gunner'] },
      { name: 'RING WARDEN', formation: 'boss', ships: ['warden'] },
    ],
  },
  {
    id: 2,
    name: 'FOUNDRY WAKE',
    spaceKey: 'space-foundry',
    tint: 0xe0a050,
    brief: ['THE SMELTER WAKES', 'SLAG AND SPARKS', 'CUT THROUGH THE LINE'],
    after: ['SMELTER GOES DARK', 'GLASS RUN OPENS'],
    waves: [
      { name: 'SPARKS', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'HOT WING', formation: 'stagger', ships: ['raider', 'raider', 'raider'] },
      { name: 'SMELT LINE', formation: 'wall', ships: ['tank', 'gunner', 'gunner', 'tank'] },
      { name: 'DIVE CUT', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider'] },
      { name: 'SLAG WALL', formation: 'wall', ships: ['tank', 'tank', 'tank'] },
      { name: 'SMELTER', formation: 'boss', ships: ['smelter'] },
    ],
  },
  {
    id: 3,
    name: 'GLASS RUN',
    spaceKey: 'space-glass',
    tint: 0x88a0e0,
    brief: ['A MIRROR CORRIDOR', 'SHOTS BEND BACK', 'DO NOT SLOW DOWN'],
    after: ['THE KNIGHT CRACKS', 'CORE GATE LOOMS'],
    waves: [
      { name: 'SHARDS', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'MIRROR LINE', formation: 'pincer', ships: ['raider', 'gunner', 'gunner', 'raider'] },
      { name: 'HEAVY GLASS', formation: 'wall', ships: ['tank', 'raider', 'raider', 'tank'] },
      { name: 'PINWHEEL', formation: 'stagger', ships: ['gunner', 'gunner', 'gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'THE CUT', formation: 'stagger', ships: ['raider', 'tank', 'gunner', 'tank', 'raider'] },
      { name: 'MIRROR KNIGHT', formation: 'boss', ships: ['mirror'] },
    ],
  },
  {
    id: 4,
    name: 'CORE GATE',
    spaceKey: 'space-core',
    tint: 0xe07070,
    brief: ['THE CORE PRINTS', 'THE LAST FLEET', 'END THE LINE'],
    after: WIN_LINES,
    waves: [
      { name: 'OPENERS', formation: 'stagger', ships: ['gunner', 'raider', 'tank', 'raider', 'gunner'] },
      { name: 'CORE SWARM', formation: 'swarm', ships: ['scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'BATTERY', formation: 'wall', ships: ['tank', 'tank', 'tank', 'tank'] },
      { name: 'RAIDERS IN', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'LAST WATCH', formation: 'stagger', ships: ['tank', 'raider', 'gunner', 'raider', 'tank'] },
      { name: 'THE CORE', formation: 'boss', ships: ['core'] },
    ],
  },
];

export function sectorById(id: number): Sector {
  return SECTORS[Math.max(0, Math.min(SECTORS.length, id) - 1)] ?? SECTORS[0];
}

export function isLastSector(id: number): boolean {
  return id >= SECTORS.length;
}

export function slotsFor(count: number, formation: Formation): Slot[] {
  if (formation === 'boss' || count <= 1) {
    return [{ across: 0.5, depth: 0.7 }];
  }
  if (formation === 'pincer') {
    return Array.from({ length: count }, (_, index) => ({
      across: index < count / 2 ? 0.2 + (index / Math.max(1, count / 2)) * 0.12 : 0.68 + ((index - count / 2) / Math.max(1, count / 2)) * 0.12,
      depth: 0.6,
    }));
  }
  if (formation === 'wall') {
    return Array.from({ length: count }, (_, index) => ({
      across: 0.22 + (index / Math.max(1, count - 1)) * 0.56,
      depth: 0.72,
    }));
  }
  if (formation === 'swarm') {
    return Array.from({ length: count }, (_, index) => ({
      across: 0.18 + ((index * 0.37) % 0.64),
      depth: 0.5 + (index % 3) * 0.1,
    }));
  }
  if (formation === 'stagger') {
    return Array.from({ length: count }, (_, index) => ({
      across: 0.2 + (index / Math.max(1, count - 1)) * 0.6,
      depth: index % 2 === 0 ? 0.54 : 0.68,
    }));
  }
  return Array.from({ length: count }, (_, index) => ({
    across: 0.2 + (index / Math.max(1, count - 1)) * 0.6,
    depth: 0.62,
  }));
}
