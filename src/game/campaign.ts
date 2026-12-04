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
  music: 'overview' | 'foundry' | 'glass' | 'core';
  spaceKey: string;
  tint: number;
  brief: string[];
  after: string[];
  waves: WaveDef[];
  cubes: DataCubeDef[];
};

export type Slot = { across: number; depth: number };

export const WIN_LINES = ['The print is cold.', 'Anvil goes quiet.', 'Keel goes free.'];

export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'KEEL RING',
    music: 'overview',
    spaceKey: 'space',
    tint: 0xe8d4a8,
    brief: [
      'Anvil locked the keel ring.',
      'They shot Ren at the yard.',
      'You take the last honest ship.',
      'Break the warden and get out.',
    ],
    after: ['The ring goes quiet.', 'Ren was right.', 'Heat waits down the wake.'],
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
        lines: ['Anvil wants the ore.', 'Keep the haulers in.', 'No ships leave.'],
      },
      {
        id: 'keel-warden',
        wave: 5,
        title: 'WARDEN ORDER',
        from: 'WARDEN',
        lines: ['Print more hulls.', 'The core is hungry.', 'Burn the honest ship.'],
      },
    ],
  },
  {
    id: 2,
    name: 'FOUNDRY WAKE',
    music: 'foundry',
    spaceKey: 'space-foundry',
    tint: 0xe0a050,
    brief: [
      'Anvil cooks keel ore here.',
      'Hulls walk off the line and hunt.',
      'Cut the smelter before it prints more.',
    ],
    after: ['The smelter goes dark.', 'A glass road hides the rest.'],
    waves: [
      { name: 'SPARKS', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'HOT WING', formation: 'stagger', ships: ['raider', 'raider', 'raider'] },
      { name: 'SMELT LINE', formation: 'wall', ships: ['tank', 'gunner', 'gunner', 'tank'] },
      { name: 'DIVE CUT', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider'] },
      { name: 'SLAG WALL', formation: 'wall', ships: ['tank', 'tank', 'tank'] },
      { name: 'THE SMELTER', formation: 'boss', ships: ['smelter'] },
    ],
    cubes: [
      {
        id: 'foundry-heat',
        wave: 2,
        title: 'HEAT LOG',
        from: 'SMELTER',
        lines: ['Ore becomes hulls.', 'Then the hulls hunt.', 'Anvil wants it all.'],
      },
      {
        id: 'foundry-smelter',
        wave: 5,
        title: 'SMELT MEMO',
        from: 'REN',
        lines: ['A glass road hides the core.', 'Do not slow down.', 'Finish the line.'],
      },
    ],
  },
  {
    id: 3,
    name: 'GLASS RUN',
    music: 'glass',
    spaceKey: 'space-glass',
    tint: 0x88a0e0,
    brief: [
      'This corridor bends shots.',
      'Anvil hid the core behind glass.',
      'Break the knight and take the gate.',
    ],
    after: ['The knight cracks.', 'The print core is open.'],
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
        lines: ['Shots bend back.', 'The core prints fleets.', 'End the line there.'],
      },
      {
        id: 'glass-knight',
        wave: 5,
        title: 'KNIGHT LOG',
        from: 'KNIGHT',
        lines: ['The gate is open.', 'Anvil ends keel.', 'You fly into it.'],
      },
    ],
  },
  {
    id: 4,
    name: 'CORE GATE',
    music: 'core',
    spaceKey: 'space-core',
    tint: 0xe07070,
    brief: [
      'The core prints the last fleet.',
      'Anvil means to end keel.',
      'Cut the print.',
    ],
    after: WIN_LINES,
    waves: [
      { name: 'OPENERS', formation: 'stagger', ships: ['gunner', 'raider', 'tank', 'raider', 'gunner'] },
      { name: 'CORE SWARM', formation: 'swarm', ships: ['scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'BATTERY', formation: 'wall', ships: ['tank', 'tank', 'tank', 'tank'] },
      { name: 'RAIDERS IN', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'LAST WATCH', formation: 'stagger', ships: ['tank', 'raider', 'gunner', 'raider', 'tank'] },
      { name: 'PRINT CORE', formation: 'boss', ships: ['core'] },
    ],
    cubes: [
      {
        id: 'core-log',
        wave: 3,
        title: 'CORE LOG',
        from: 'CORE',
        lines: ['Anvil ends keel.', 'The fleet is ready.', 'Cut the print.'],
      },
      {
        id: 'core-last',
        wave: 5,
        title: 'LAST CUBE',
        from: 'REN',
        lines: ['Ren said fly.', 'You did.', 'Now finish it.'],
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
