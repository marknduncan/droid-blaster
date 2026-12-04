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
  waves: WaveDef[];
  cubes: DataCubeDef[];
};

export const WIN_LINES = [
  'The controller goes dark. The tow locks spring open.',
  'The Linnet flies on your wing all the way home.',
  'Port - Returning tug. How many aboard?',
  'Linnet - Twelve.',
  'Port - Give me their names.',
];

// Each briefing after the first picks up at the previous boss's defeat.
// The cube IDs are archive keys, independent of the titles shown to pilots.
export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'BREAKWATER YARD',
    music: 'overview',
    spaceKey: 'space',
    tint: 0xe8d4a8,
    brief: [
      'On rescue watch near Antares your copilot wakes to her own voice.',
      'Radio - My canopy is gone. I can see the yard lights.',
      'Ren - Hear that cough? My call. Six years ago. You came for me.',
      'You - Key twice if you can hear us.',
      'Two clicks cut across the recording.',
      'Ren - Inside the yard. Get us past the Warden.',
    ],
    waves: [
      { name: 'RING MICE', formation: 'line', ships: ['scout', 'scout', 'scout', 'scout'] },
      { name: 'LOOSE BOLTS', formation: 'stagger', ships: ['scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'SPOTTERS', formation: 'pincer', ships: ['scout', 'gunner', 'gunner', 'scout'] },
      { name: 'CROSSFIRE', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'RING GUARD', formation: 'stagger', ships: ['gunner', 'scout', 'gunner', 'scout', 'gunner'] },
      { name: 'YARD WARDEN', formation: 'boss', ships: ['warden'] },
    ],
    cubes: [
      {
        id: 'keel-yard',
        wave: 1,
        title: 'CALL 86',
        from: 'PORT ARCHIVE',
        lines: [
          'Pilot recovered. One cracked rib.',
          'Ren asked for a copy so her sister could hear the rescue.',
          'A second copy went to the yard for the insurance claim.',
        ],
      },
      {
        id: 'keel-warden',
        wave: 4,
        title: 'BERTH NINE',
        from: 'NIGHT DISPATCHER',
        lines: [
          'The Linnet missed her berth again.',
          'They told me to put her down as out on a call.',
          'I left her light on.',
        ],
      },
    ],
  },
  {
    id: 2,
    name: 'THE FOUNDRY',
    music: 'foundry',
    spaceKey: 'space-foundry',
    tint: 0xe0a050,
    brief: [
      'With the Warden down you trace the clicks to the tug Linnet.',
      'Ren - Salvage can only sell a ship if nobody is aboard.',
      'The Linnet picked up survivors from ships the yard sold as empty.',
      'Her last report said twelve aboard. The yard seized her.',
      'Ren - There she is on the scrap belt. Still marked empty.',
      'Stop the cutter before it opens her cabin.',
    ],
    waves: [
      { name: 'SPARKS', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'HOT WING', formation: 'stagger', ships: ['raider', 'raider', 'raider'] },
      { name: 'SMELT LINE', formation: 'wall', ships: ['tank', 'gunner', 'gunner', 'tank'] },
      { name: 'DIVE CUT', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider'] },
      { name: 'SLAG WALL', formation: 'wall', ships: ['tank', 'tank', 'tank'] },
      { name: 'HULL CUTTER', formation: 'boss', ships: ['smelter'] },
    ],
    cubes: [
      {
        id: 'foundry-heat',
        wave: 2,
        title: 'CREW MANIFEST',
        from: 'SALES DESK',
        lines: [
          'We can sell an empty ship. Not an occupied one.',
          'Strike the twelve from the port copy.',
          'Use my stamp.',
        ],
      },
      {
        id: 'foundry-smelter',
        wave: 4,
        title: 'NIGHT DELIVERY',
        from: 'LINNET STEWARD',
        lines: [
          'Someone put twelve blankets through the stores hatch.',
          'No delivery slip. Just a note.',
          'Please send them back when you get home.',
        ],
      },
    ],
  },
  {
    id: 3,
    name: 'GLASS RELAY',
    music: 'glass',
    spaceKey: 'space-glass',
    tint: 0x88a0e0,
    brief: [
      'The cutter stops. A hand wipes the frost off a cabin window.',
      'The crew is alive but the tow locks still hold.',
      'On the radio Ren hears the same cough start over.',
      'Ren - The yard loops my call to bring more rescuers here.',
      'Silence Glass Relay. Listen for anyone else.',
    ],
    waves: [
      { name: 'SHARDS', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'MIRROR LINE', formation: 'pincer', ships: ['raider', 'gunner', 'gunner', 'raider'] },
      { name: 'HEAVY GLASS', formation: 'wall', ships: ['tank', 'raider', 'raider', 'tank'] },
      { name: 'PINWHEEL', formation: 'stagger', ships: ['gunner', 'gunner', 'gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'THE CUT', formation: 'stagger', ships: ['raider', 'tank', 'gunner', 'tank', 'raider'] },
      { name: 'RELAY GUARD', formation: 'boss', ships: ['mirror'] },
    ],
    cubes: [
      {
        id: 'glass-memo',
        wave: 1,
        title: 'BEACON REPAIR',
        from: 'LINNET MECHANIC',
        lines: [
          'They took our microphone but left the tow beacon.',
          'I can reach its test key with a spoon handle.',
          'Whoever hears us needs to know this is a trap.',
        ],
      },
      {
        id: 'glass-knight',
        wave: 4,
        title: 'PLAYBACK SLIP',
        from: 'RELAY OPERATOR',
        lines: [
          'The clean recording brought in no ships.',
          'Put the one with the cough back on.',
        ],
      },
    ],
  },
  {
    id: 4,
    name: 'TOW DISPATCH',
    music: 'core',
    spaceKey: 'space-core',
    tint: 0xe07070,
    brief: [
      'The relay goes quiet. A click. Then another farther out.',
      'Ren - Different beacons. The other rescue crews are alive.',
      'Every cradle leads back to one dispatch carrier.',
      'Break the lock controller. Leave the carrier whole.',
    ],
    waves: [
      { name: 'OPENERS', formation: 'stagger', ships: ['gunner', 'raider', 'tank', 'raider', 'gunner'] },
      { name: 'CORE SWARM', formation: 'swarm', ships: ['scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'BATTERY', formation: 'wall', ships: ['tank', 'tank', 'tank', 'tank'] },
      { name: 'RAIDERS IN', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'LAST WATCH', formation: 'stagger', ships: ['tank', 'raider', 'gunner', 'raider', 'tank'] },
      { name: 'LOCK CONTROLLER', formation: 'boss', ships: ['core'] },
    ],
    cubes: [
      {
        id: 'core-log',
        wave: 3,
        title: 'TOW RECEIPTS',
        from: 'DISPATCH CLERK',
        lines: [
          'Eight rescue ships answered call 86 this month.',
          'Eight towing fees. Not one return ticket.',
        ],
      },
      {
        id: 'core-last',
        wave: 4,
        title: 'ROLL CALL',
        from: 'LINNET SKIPPER',
        lines: [
          'I wrote all twelve names inside the cabin hatch.',
          'My own is last.',
          'If the paper copy goes missing we still have that door.',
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