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
  /** One-line mood shown atop each sector briefing. */
  theme: string;
  music: 'overview' | 'foundry' | 'glass' | 'core';
  spaceKey: string;
  tint: number;
  brief: string[];
  after: string[];
  waves: WaveDef[];
  cubes: DataCubeDef[];
};

export const WIN_LINES = [
  'The print core dies cold.',
  'Anvil stops here.',
  'The keel line is free.',
];

/**
 * World order: yard ring, smelt wake, glass road, print core.
 * Visuals shift from cold keel blue to foundry heat, glass haze, then core red.
 */
export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'KEEL RING',
    theme: 'WORLD I - THE SEALED YARD.',
    music: 'overview',
    spaceKey: 'space',
    tint: 0xe8d4a8,
    brief: [
      'You are the last honest hull at Keel Yard.',
      'Anvil Corp sealed the ring after they shot Ren.',
      'Take this ship and break the Warden block.',
      'Get out before the ore trains vanish.',
    ],
    after: [
      'The ring is open.',
      'Ren was right about the wake.',
      'Heat and ore wait down the line.',
    ],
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
        lines: [
          'Anvil owns the ore trains now.',
          'No honest ship leaves the ring.',
          'If you fly take the wake.',
        ],
      },
      {
        id: 'keel-warden',
        wave: 5,
        title: 'WARDEN ORDER',
        from: 'ANVIL',
        lines: [
          'Print more hulls at the wake.',
          'Feed the core until keel ends.',
          'Burn the last free ship.',
        ],
      },
    ],
  },
  {
    id: 2,
    name: 'FOUNDRY WAKE',
    theme: 'WORLD II - THE SMELT WAKE.',
    music: 'foundry',
    spaceKey: 'space-foundry',
    tint: 0xe0a050,
    brief: [
      'Foundry Wake melts keel ore into hulls.',
      'Fresh ships walk off the belt and hunt.',
      'Kill the Smelter before Anvil prints a fleet.',
    ],
    after: [
      'The smelter falls silent.',
      'Slag cools behind you.',
      'A glass road hides the print core.',
    ],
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
        lines: [
          'Ore in. Hulls out.',
          'Every hull hunts for Anvil.',
          'The wake never sleeps.',
        ],
      },
      {
        id: 'foundry-smelter',
        wave: 5,
        title: 'REN TRACE',
        from: 'REN',
        lines: [
          'Follow the glass road.',
          'Mirrors guard the core gate.',
          'Do not slow down.',
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'GLASS RUN',
    theme: 'WORLD III - THE GLASS ROAD.',
    music: 'glass',
    spaceKey: 'space-glass',
    tint: 0x88a0e0,
    brief: [
      'Glass Run bends every shot you fire.',
      'Anvil hid the print core behind mirrors.',
      'Break the Knight and take the gate.',
    ],
    after: [
      'The knight shatters.',
      'Mirrors go dark.',
      'The print core waits ahead.',
    ],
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
        title: 'ANVIL MEMO',
        from: 'ANVIL',
        lines: [
          'Reflect every rebel shot.',
          'The core prints the last fleet.',
          'End the keel line here.',
        ],
      },
      {
        id: 'glass-knight',
        wave: 5,
        title: 'KNIGHT LOG',
        from: 'KNIGHT',
        lines: [
          'Gate sealed until Anvil calls.',
          'Keel dies when the print starts.',
          'You still fly toward it.',
        ],
      },
    ],
  },
  {
    id: 4,
    name: 'CORE GATE',
    theme: 'WORLD IV - THE PRINT CORE.',
    music: 'core',
    spaceKey: 'space-core',
    tint: 0xe07070,
    brief: [
      'The Print Core spawns Anvil last fleet.',
      'Every world you crossed feeds this gate.',
      'Cut the core or keel ends tonight.',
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
        lines: [
          'Fleet ready in one more cycle.',
          'Anvil ends the keel line here.',
          'Shut the print or lose the yards.',
        ],
      },
      {
        id: 'core-last',
        wave: 5,
        title: 'REN LAST',
        from: 'REN',
        lines: [
          'Ren said fly the whole line.',
          'You made it to the gate.',
          'Finish it for every yard.',
        ],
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

export type Slot = { across: number; depth: number };