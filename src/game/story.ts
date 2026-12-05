import type { PortraitId } from './Trixels/portraits';

// Past Ren is the blue recording. Present Ren sits beside you in full color.
export const SOURCES = {
  log: { name: 'Flight log', portrait: null },
  recording: { name: 'Ren / recorded call', portrait: 'ren-recording' },
  copilot: { name: 'Ren / copilot', portrait: 'ren' },
  pilot: { name: 'You / rescue pilot', portrait: 'pilot' },
  port: { name: 'Port control', portrait: 'port' },
  skipper: { name: 'Endurance skipper', portrait: 'skipper' },
  dispatcher: { name: 'Night dispatcher', portrait: 'dispatcher' },
  steward: { name: 'Endurance steward', portrait: 'steward' },
  mechanic: { name: 'Endurance mechanic', portrait: 'mechanic' },
  operator: { name: 'Relay operator', portrait: 'operator' },
  clerk: { name: 'Dispatch clerk', portrait: 'clerk' },
  archive: { name: 'Port archive', portrait: 'archive' },
  sales: { name: 'Sales desk', portrait: 'sales' },
} as const satisfies Record<string, { name: string; portrait: PortraitId | null }>;

export type StoryPage = { source: keyof typeof SOURCES; text: string };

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
