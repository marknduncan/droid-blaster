const STORAGE_KEY = 'droid-blaster-high-scores';

export const HIGH_SCORE_SLOTS = 10;
export const INITIAL_LENGTH = 3;
export const INITIAL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' as const;

export type HighScoreEntry = {
  initials: string;
  score: number;
};

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map(normalizeEntry)
      .filter((entry): entry is HighScoreEntry => entry !== null)
      .sort(byScoreDesc)
      .slice(0, HIGH_SCORE_SLOTS);
  } catch {
    return [];
  }
}

export function qualifiesForHighScore(score: number): boolean {
  const value = Math.max(0, Math.floor(score));
  if (value <= 0) {
    return false;
  }
  const board = loadHighScores();
  if (board.length < HIGH_SCORE_SLOTS) {
    return true;
  }
  return value > board[board.length - 1].score;
}

export function submitHighScore(initials: string, score: number): HighScoreEntry[] {
  const entry: HighScoreEntry = {
    initials: normalizeInitials(initials),
    score: Math.max(0, Math.floor(score)),
  };
  if (entry.score <= 0) {
    return loadHighScores();
  }
  const next = [...loadHighScores(), entry].sort(byScoreDesc).slice(0, HIGH_SCORE_SLOTS);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or a native webview without storage still shows the in-memory board this session.
  }
  return next;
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
