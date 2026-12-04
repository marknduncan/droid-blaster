/** On-screen name. Stand-in until we pick a real one. Package and app ids stay droid-blaster. */
export const GAME_TITLE = 'Droid Blaster';

export const HOW_TO_TITLE = 'HOW TO PLAY';

export const HOW_TO_CONTROLS = [
  'ARROWS MOVE.',
  'A TURNS THE VIEW.',
  'SPACE FIRES.',
  'ESC PAUSES.',
];

export const HOW_TO_DROPS = [
  { icon: 'rapid', line: 'RAPID. FASTER SHOTS.' },
  { icon: 'shield', line: 'SHIELD. SOAKS ENEMY FIRE.' },
  { icon: 'spread', line: 'SPREAD. THREE SHOTS.' },
  { icon: 'heart', line: 'HEART. EXTRA HEART SLOT.' },
  { icon: 'gold', line: 'GOLD. SPEND IT IN HANGAR.' },
  { icon: 'cube', line: 'CUBE. STORY LOGS IN DATA.' },
] as const;

export const HOW_TO_SHOP = [
  'HANGAR OPENS BETWEEN WORLDS.',
  'SPEND GOLD ON GUN POWER.',
  'BUY SPREAD SHIELD MAGNET HEARTS.',
];

/** Pixel font is A-Z 0-9 . - ! so keep lines in that set. */
export const CREDITS_LINES = [
  'MUSIC BY JUHANI JUNKALA',
  'RETRO GAME MUSIC PACK',
  'CC0 PUBLIC DOMAIN',
  'TITLE KEEL FOUNDRY GLASS CORE',
];
