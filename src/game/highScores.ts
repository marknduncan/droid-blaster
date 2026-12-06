export const HIGH_SCORE_SLOTS = 10;
export const INITIAL_LENGTH = 3;
export const INITIAL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' as const;

/** Same folder as the game build (`/antares/scores.php` when hosted). */
export const HIGH_SCORE_URL = (import.meta.env.VITE_HIGH_SCORE_URL as string | undefined) || 'scores.php';

export type HighScoreEntry = {
  initials: string;
  score: number;
};

let cachedBoard: HighScoreEntry[] = [];

export function loadHighScores(): HighScoreEntry[] {
  return cachedBoard.slice();
}

export async function refreshHighScores(): Promise<HighScoreEntry[]> {
  try {
    const response = await fetch(HIGH_SCORE_URL, { cache: 'no-store' });
    if (!response.ok) {
      return cachedBoard.slice();
    }
    cachedBoard = parseBoard(await response.json());
  } catch {
    // Offline / local Vite without scores.php — keep whatever we last had.
  }
  return cachedBoard.slice();
}

export function qualifiesForHighScore(score: number): boolean {
  const value = Math.max(0, Math.floor(score));
  if (value <= 0) {
    return false;
  }
  if (cachedBoard.length < HIGH_SCORE_SLOTS) {
    return true;
  }
  return value > cachedBoard[cachedBoard.length - 1].score;
}

export async function submitHighScore(initials: string, score: number): Promise<HighScoreEntry[]> {
  const entry: HighScoreEntry = {
    initials: normalizeInitials(initials),
    score: Math.max(0, Math.floor(score)),
  };
  if (entry.score <= 0) {
    return cachedBoard.slice();
  }
  try {
    const response = await fetch(HIGH_SCORE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (response.ok) {
      cachedBoard = parseBoard(await response.json());
      return cachedBoard.slice();
    }
  } catch {
    // Fall through to optimistic local merge for this session only.
  }
  cachedBoard = [...cachedBoard, entry].sort(byScoreDesc).slice(0, HIGH_SCORE_SLOTS);
  return cachedBoard.slice();
}

export function formatHighScoreLine(rank: number, entry: HighScoreEntry): string {
  const place = String(rank).padStart(2, ' ');
  const points = String(entry.score).padStart(6, ' ');
  return `${place}. ${entry.initials}  ${points}`;
}

export function cycleInitialChar(char: string, direction: -1 | 1): string {
  const current = char.toUpperCase();
  const index = INITIAL_CHARS.indexOf(current as (typeof INITIAL_CHARS)[number]);
  const from = index >= 0 ? index : 0;
  const next = (from + direction + INITIAL_CHARS.length) % INITIAL_CHARS.length;
  return INITIAL_CHARS[next];
}

export function normalizeInitials(value: string): string {
  const cleaned = value
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, INITIAL_LENGTH);
  return cleaned.padEnd(INITIAL_LENGTH, 'A');
}

function parseBoard(value: unknown): HighScoreEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map(normalizeEntry)
    .filter((entry): entry is HighScoreEntry => entry !== null)
    .sort(byScoreDesc)
    .slice(0, HIGH_SCORE_SLOTS);
}

function normalizeEntry(value: unknown): HighScoreEntry | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const row = value as Partial<HighScoreEntry>;
  if (typeof row.score !== 'number' || Number.isNaN(row.score)) {
    return null;
  }
  if (typeof row.initials !== 'string') {
    return null;
  }
  return {
    initials: normalizeInitials(row.initials),
    score: Math.max(0, Math.floor(row.score)),
  };
}

function byScoreDesc(a: HighScoreEntry, b: HighScoreEntry): number {
  return b.score - a.score;
}
