import type { PortraitId } from './Trixels/portraits';

// Portraits only confirm an identity when the story does. Ren's face belongs
// to the old call. The seat beside you claims her name, so it stays a "?".
export const SOURCES = {
  log: { name: 'Flight log', portrait: null },
  recording: { name: 'Ren / recorded call', portrait: 'ren-recording' },
  copilot: { name: '? / copilot', portrait: 'unknown' },
  pilot: { name: 'You / rescue pilot', portrait: 'pilot' },
  port: { name: 'Port control', portrait: 'port' },
  skipper: { name: 'Linnet skipper', portrait: 'skipper' },
  dispatcher: { name: 'Night dispatcher', portrait: 'dispatcher' },
  steward: { name: 'Linnet steward', portrait: 'steward' },
  mechanic: { name: 'Linnet mechanic', portrait: 'mechanic' },
  operator: { name: 'Relay operator', portrait: 'operator' },
  clerk: { name: 'Dispatch clerk', portrait: 'clerk' },
  archive: { name: 'Port archive', portrait: 'archive' },
  sales: { name: 'Sales desk', portrait: 'sales' },
} as const satisfies Record<string, { name: string; portrait: PortraitId | null }>;

export type StoryPage = { source: keyof typeof SOURCES; text: string };

/** Confirmed faces only. Uncertain or claimed names use unknown or none. */
export function portraitFor(source: keyof typeof SOURCES): PortraitId | null {
  return SOURCES[source].portrait;
}

// Balance short paragraphs across the same number of rows as a greedy wrap.
// This avoids leaving the last word alone without shrinking the type.
export function wrapStory(page: StoryPage): string[] {
  const words = page.text.split(/\s+/);
  const split = (width: number) => {
    const rows: string[] = [];
    for (const word of words) {
      const last = rows.length - 1;
      if (last < 0 || rows[last].length + 1 + word.length > width) rows.push(word);
      else rows[last] += ` ${word}`;
    }
    return rows;
  };
  const maxWidth = page.source === 'log' ? 52 : 39;
  let best = split(maxWidth);
  for (let width = maxWidth - 1; width >= Math.ceil(page.text.length / best.length); width--) {
    const rows = split(width);
    if (rows.length > best.length) break;
    best = rows;
  }
  return best;
}
