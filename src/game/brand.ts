/** Display name only. Keep the existing app and storage identifiers. */
export const GAME_TITLE = 'ANTARES';

export const HOW_TO_TITLE = 'HOW TO PLAY';

export const HOW_TO_CONTROLS_DESKTOP = [
  'ARROWS MOVE.',
  'A TURNS THE VIEW.',
  'SPACE FIRES.',
  'ESC PAUSES.',
];

export const HOW_TO_CONTROLS_MOBILE = [
  'DRAG LEFT TO MOVE.',
  'HOLD RIGHT TO FIRE.',
  'TAP PAUSE TO PAUSE.',
  'TURN THE PHONE TO FLIP VIEW.',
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
  'SPEND GOLD ON HULLS GUNS AND WINGS.',
  'WINGS ARE HANGAR GEAR ONLY.',
];

/** Pixel font is A-Z 0-9 . - ! so keep lines in that set. */
export const COMPANY_NAME = 'SUPER SIMPLE GAMES';

export const COPYRIGHT_LINE = `COPYRIGHT 2026 ${COMPANY_NAME}`;

export const CREDITS_LINES = [
  COPYRIGHT_LINE,
  'MUSIC BY JUHANI JUNKALA',
  'RETRO GAME MUSIC PACK',
  'CC0 PUBLIC DOMAIN',
];