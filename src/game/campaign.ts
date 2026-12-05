import { EnemyKind } from './Enemy';
import type { StoryPage } from './story';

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
  entry: StoryPage;
};

export type Sector = {
  id: number;
  name: string;
  music: 'overview' | 'foundry' | 'glass' | 'core';
  spaceKey: string;
  tint: number;
  brief: StoryPage[];
  waves: WaveDef[];
  cubes: DataCubeDef[];
};

export const RETURN_TO_PORT: StoryPage[] = [
  { source: 'log', text: 'With the controller dark, the tow locks spring open. The Endurance flies on your wing, all the way home.' },
  { source: 'port', text: 'Returning ship, how many are aboard?' },
  { source: 'skipper', text: 'Twelve.' },
  { source: 'port', text: 'Send me their names.' },
];

// Each briefing after the first picks up at the previous boss's defeat.
// The cube IDs are archive keys, independent of the titles shown to pilots.
export const SECTORS: Sector[] = [
  {
    id: 1,
    name: 'THE YARD',
    music: 'overview',
    spaceKey: 'space',
    tint: 0xe8d4a8,
    brief: [
      { source: 'log', text: 'While on rescue watch, you receive a distress call from ANTARES Ship Yard. Beside you, Ren is awakened by the sound of her own voice.' },
      { source: 'recording', text: 'Mayday! My ship is badly damaged, but I can...see...yard lights. Send help *cough*' },
      { source: 'copilot', text: "Hear that cough? That's me...but six years ago!? You rescued me, remember?" },
      { source: 'pilot', text: 'Yeah, how could I forget?' },
      { source: 'pilot', text: 'Distress signal, if you can hear us, key your radio twice.' },
      { source: 'log', text: 'Two clicks cut across the recording.' },
      { source: 'copilot', text: "They're inside the yard. Get us past the Warden." },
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
        entry: { source: 'archive', text: 'Pilot recovered, one cracked rib. Ren asked for a copy of the call for her sister. The yard took a second copy for the insurance claim.' },
      },
      {
        id: 'keel-warden',
        wave: 4,
        title: 'BERTH NINE',
        entry: { source: 'dispatcher', text: 'The Endurance missed her arrival again. They told me to mark her out on a call, so I did. I left the light on for them.' },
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
      { source: 'log', text: 'With the Warden down, you trace the clicks to a missing rescue ship, the Endurance.' },
      { source: 'copilot', text: "The yard can sell an empty ship, but not an occupied one." },
      { source: 'log', text: 'The Endurance\'s last report listed twelve aboard. But before she could reach port, the yard seized her.' },
      { source: 'copilot', text: 'Look there, on the scrap belt. That ship is still marked empty.' },
      { source: 'pilot', text: 'We need to stop that cutter before it opens her cabin!' },
    ],
    waves: [
      { name: 'SPARKS', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'SPARKS2', formation: 'line', ships: ['gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'HOT WING', formation: 'stagger', ships: ['raider', 'raider', 'raider'] },
      { name: 'HOT WING2', formation: 'swarm', ships: ['raider', 'raider', 'raider'] },
      { name: 'SMELT LINE', formation: 'wall', ships: ['tank', 'gunner', 'gunner', 'tank'] },
      { name: 'SMELT LINE2', formation: 'wall', ships: ['tank', 'gunner', 'gunner', 'tank'] },
      { name: 'DIVE CUT', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider'] },
      { name: 'DIVE CUT', formation: 'wall', ships: ['raider', 'raider', 'raider', 'raider'] },
      { name: 'SLAG WALL', formation: 'wall', ships: ['tank', 'tank', 'tank'] },
      { name: 'SLAG WALL2', formation: 'line', ships: ['tank', 'tank', 'tank'] },
      { name: 'HULL CUTTER', formation: 'boss', ships: ['smelter'] },
    ],
    cubes: [
      {
        id: 'foundry-heat',
        wave: 2,
        title: 'MANIFEST WIPED',
        entry: { source: 'sales', text: 'The Endurance manifest says twelve passengers aboard. Before you send it to the port authority, strike those names. Here, use my stamp...' },
      },
      {
        id: 'foundry-smelter',
        wave: 4,
        title: 'NIGHT DELIVERY',
        entry: { source: 'steward', text: 'Someone put twelve blankets through the stores hatch. No delivery slip, just a note: "Please send them back when you get home."' },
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
      { source: 'log', text: 'As the cutter stops, a hand wipes frost off the cabin window of the Endurance. The crew is alive, but the tow locks still hold.' },
      { source: 'copilot', text: "There it is again, the same cough. They're playing my call on a loop to bring more rescuers here." },
      { source: 'pilot', text: "Let's silence the relay. If anyone else is out here, I want to hear them loud and clear." },
    ],
    waves: [
      { name: 'SHARDS', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'SHARDS2', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'MIRROR LINE', formation: 'pincer', ships: ['raider', 'gunner', 'gunner', 'raider'] },
      { name: 'MIRROR LINE', formation: 'pincer', ships: ['raider', 'gunner', 'gunner', 'raider'] },
      { name: 'HEAVY GLASS', formation: 'wall', ships: ['tank', 'raider', 'raider', 'tank'] },
      { name: 'HEAVY GLASS2', formation: 'swarm', ships: ['tank', 'raider', 'raider', 'tank'] },
      { name: 'PINWHEEL', formation: 'stagger', ships: ['gunner', 'gunner', 'gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'PINWHEEL2', formation: 'stagger', ships: ['gunner', 'gunner', 'gunner', 'gunner', 'gunner', 'gunner'] },
      { name: 'THE CUT', formation: 'stagger', ships: ['raider', 'tank', 'gunner', 'tank', 'raider'] },
      { name: 'THE CUT2', formation: 'stagger', ships: ['raider', 'tank', 'gunner', 'tank', 'raider'] },
      { name: 'RELAY GUARD', formation: 'boss', ships: ['mirror'] },
    ],
    cubes: [
      {
        id: 'glass-memo',
        wave: 1,
        title: 'BEACON REPAIR',
        entry: { source: 'mechanic', text: "They took our microphone, but left the tow beacon. I can reach its test key with a spoon handle. If another pilot answers, I'll tap over the call." },
      },
      {
        id: 'glass-knight',
        wave: 4,
        title: 'PLAYBACK SLIP',
        entry: { source: 'operator', text: 'The clean recording brought in no ships. Put the one with the cough back on.' },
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
      { source: 'log', text: 'In the quiet after the relay goes down, you hear a click. Then another, farther out.' },
      { source: 'copilot', text: "Different beacons. The other crews are alive." },
      { source: 'copilot', text: "...and it looks like every tow cable leads back to that carrier." },
      { source: 'pilot', text: 'Just the lock controller is left then. Let\'s take it out and leave the carrier whole.' },
    ],
    waves: [
      { name: 'OPENERS', formation: 'stagger', ships: ['gunner', 'raider', 'tank', 'raider', 'gunner'] },
      { name: 'OPENERS2', formation: 'stagger', ships: ['gunner', 'raider', 'tank', 'raider', 'gunner'] },
      { name: 'CORE SWARM', formation: 'swarm', ships: ['scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'CORE SWARM2', formation: 'swarm', ships: ['scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout', 'scout'] },
      { name: 'BATTERY', formation: 'wall', ships: ['tank', 'tank', 'tank', 'tank'] },
      { name: 'BATTERY2', formation: 'swarm', ships: ['tank', 'tank', 'tank', 'tank'] },
      { name: 'RAIDERS IN', formation: 'swarm', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'RAIDERS IN', formation: 'stagger', ships: ['raider', 'raider', 'raider', 'raider', 'raider'] },
      { name: 'LAST WATCH', formation: 'stagger', ships: ['tank', 'raider', 'gunner', 'raider', 'tank'] },
      { name: 'LAST WATCH2', formation: 'stagger', ships: ['tank', 'raider', 'gunner', 'raider', 'tank'] },
      { name: 'LOCK CONTROLLER', formation: 'boss', ships: ['core'] },
    ],
    cubes: [
      {
        id: 'core-log',
        wave: 3,
        title: 'TOW RECEIPTS',
        entry: { source: 'clerk', text: 'This month, eight rescue ships answered call 86. Eight towing fees, but not one return ticket.' },
      },
      {
        id: 'core-last',
        wave: 4,
        title: 'ROLL CALL',
        entry: { source: 'skipper', text: 'I wrote all twelve names inside the cabin hatch door. Mine is last. If the paper copy mysteriously goes missing, we still have that door.' },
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

/** Cubes from sector 1 through `sectorId`, for debug archive jumps. */
export function cubesThroughSector(sectorId: number): DataCubeDef[] {
  const end = Math.max(1, Math.min(SECTORS.length, Math.floor(sectorId)));
  return SECTORS.filter((sector) => sector.id <= end).flatMap((sector) => sector.cubes);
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