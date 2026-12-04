import { EnemyKind } from './Enemy';

export type Formation = 'line' | 'stagger' | 'pincer' | 'wall' | 'swarm' | 'boss';

export type WaveDef = {
  name: string;
  formation: Formation;
  ships: EnemyKind[];
};

export type DataCubeDef = {
  id: string;
  wave: number;
  title: string;
  from: string;
  lines: string[];
};

export type Sector = {
  id: number;
  name: string;
  nav: string;
  music: 'keel' | 'foundry' | 'glass' | 'core';
  spaceKey: string;
  tint: number;
  brief: string[];
  after: string[];
  waves: WaveDef[];
  cubes: DataCubeDef[];
};

export type Slot = { across: number; depth: number };

export const WIN_LINES = ['THE CORE IS COLD', 'ANVIL GOES QUIET', 'KEEL GOES FREE'];

export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'KEEL RING',
    nav: 'KEEL',
    music: 'keel',
    spaceKey: 'space',
    tint: 0xe8d4a8,
    brief: ['ANVIL PRINTS DROIDS', 'FROM KEEL RING JUNK', 'THEY SHOT REN', 'YOU FLY THE LAST', 'HONEST SHIP'],
    after: ['THE WARDEN FALLS', 'REN WAS RIGHT', 'FOUNDRY HEAT AHEAD'],
    waves: [
      { name: 'RING MICE', formation: 'line', ships: ['scout', 'scout', 'scout', 'scout'] },
      { name: 'LOOSE BOLTS', formation: 'stagger', ships: ['scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'SPOTTERS', formation: 'pincer', ships: ['scout', 'gunner', 'gunner', 'scout'] },
      { name: 'CROSSFIRE', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'RING GUARD', formation: 'stagger', ships: ['gunner', 'scout', 'gunner', 'scout', 'gunner'] },
      { name: 'RING WARDEN', formation: 'boss', ships: ['warden'] },
    ],
    cubes: [
      {
        id: 'keel-yard',
        wave: 1,
        title: 'YARD LOG',
        from: 'REN',
        lines: ['ANVIL WANTS THE ORE', 'KEEP HAULERS IN', 'NO SHIPS LEAVE'],
      },
      {
        id: 'keel-warden',
        wave: 5,
        title: 'WARDEN ORDER',
        from: 'WARDEN',
        lines: ['PRINT MORE HULLS', 'THE CORE IS HUNGRY', 'BURN THE HONEST SHIP'],
      },
    ],
  },
  {
    id: 2,
    name: 'FOUNDRY WAKE',
    nav: 'HEAT',
    music: 'foundry',
    spaceKey: 'space-foundry',
    tint: 0xe0a050,
    brief: ['THE SMELTER WAKES', 'ANVIL COOKS KEEL ORE', 'CUT THROUGH THE LINE'],
    after: ['SMELTER GOES DARK', 'GLASS RUN OPENS'],
    waves: [
      { name: 'SPARKS', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'HOT WING', formation: 'stagger', ships: ['raider', 'raider', 'raider'] },
      { name: 'SMELT LINE', formation: 'wall', ships: ['tank', 'gunner', 'gunner', 'tank'] },
      { name: 'DIVE CUT', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider'] },
      { name: 'SLAG WALL', formation: 'wall', ships: ['tank', 'tank', 'tank'] },
      { name: 'SMELTER', formation: 'boss', ships: ['smelter'] },
    ],
    cubes: [
      {
        id: 'foundry-heat',
        wave: 2,
        title: 'HEAT LOG',
        from: 'SMELTER',
        lines: ['ORE BECOMES HULLS', 'THEN THE HULLS HUNT', 'ANVIL WANTS IT ALL'],
      },
      {
        id: 'foundry-smelter',
        wave: 5,
        title: 'SMELT MEMO',
        from: 'REN',
        lines: ['THE GLASS RUN HIDES', 'A MIRROR TO THE CORE', 'DO NOT SLOW DOWN'],
      },
    ],
  },
  {
    id: 3,
    name: 'GLASS RUN',
    nav: 'GLASS',
    music: 'glass',
    spaceKey: 'space-glass',
    tint: 0x88a0e0,
    brief: ['A MIRROR CORRIDOR', 'ANVIL HIDES THE CORE', 'SHOTS BEND BACK'],
    after: ['THE KNIGHT CRACKS', 'CORE GATE LOOMS'],
    waves: [
      { name: 'SHARDS', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'MIRROR LINE', formation: 'pincer', ships: ['raider', 'gunner', 'gunner', 'raider'] },
      { name: 'HEAVY GLASS', formation: 'wall', ships: ['tank', 'raider', 'raider', 'tank'] },
      { name: 'PINWHEEL', formation: 'stagger', ships: ['gunner', 'gunner', 'gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'THE CUT', formation: 'stagger', ships: ['raider', 'tank', 'gunner', 'tank', 'raider'] },
      { name: 'MIRROR KNIGHT', formation: 'boss', ships: ['mirror'] },
    ],
    cubes: [
      {
        id: 'glass-memo',
        wave: 1,
        title: 'MIRROR MEMO',
        from: 'ANVIL',
        lines: ['SHOTS BEND BACK', 'THE CORE PRINTS FLEETS', 'END THE LINE THERE'],
      },
      {
        id: 'glass-knight',
        wave: 5,
        title: 'KNIGHT LOG',
        from: 'KNIGHT',
        lines: ['THE GATE IS OPEN', 'ANVIL ENDS KEEL', 'UNLESS YOU DO'],
      },
    ],
  },
  {
    id: 4,
    name: 'CORE GATE',
    nav: 'CORE',
    music: 'core',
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
    cubes: [
      {
        id: 'core-log',
        wave: 3,
        title: 'CORE LOG',
        from: 'CORE',
        lines: ['ANVIL ENDS KEEL', 'THE FLEET IS READY', 'CUT THE PRINT'],
      },
      {
        id: 'core-last',
        wave: 5,
        title: 'LAST CUBE',
        from: 'REN',
        lines: ['REN SAID FLY', 'YOU DID', 'NOW FINISH IT'],
      },
    ],
  },
];

export function sectorById(id: number): Sector {
  return SECTORS[Math.max(0, Math.min(SECTORS.length, id) - 1)] ?? SECTORS[0];
}

export function isLastSector(id: number): boolean {
  return id >= SECTORS.length;
}

export function cubeForWave(sectorId: number, waveIndex: number): DataCubeDef | undefined {
  return sectorById(sectorId).cubes.find((cube) => cube.wave === waveIndex);
}

export function navLine(sectorId: number): string {
  return SECTORS.map((sector) => (sector.id === sectorId ? `>${sector.nav}` : sector.nav)).join('  ');
}

export function cubeById(id: string): DataCubeDef | undefined {
  for (const sector of SECTORS) {
    const cube = sector.cubes.find((item) => item.id === id);
    if (cube) {
      return cube;
    }
  }
  return undefined;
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
