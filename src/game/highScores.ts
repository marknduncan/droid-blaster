export const HIGH_SCORE_SLOTS = 10;
export const INITIAL_LENGTH = 3;
export const INITIAL_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' as const;

/**
 * Laravel API on the Statamic host (same origin when the game is at /antares/).
 * Override with VITE_API_BASE (e.g. https://markduncan.me) for Capacitor / local proxy.
 */
const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) || '').replace(/\/$/, '');

export const HIGH_SCORES_PATH = '/api/antares/high-scores';
export const HIGH_SCORE_SESSION_PATH = '/api/antares/high-scores/session';

export type HighScoreEntry = {
  initials: string;
  score: number;
};

let cachedBoard: HighScoreEntry[] = [];
let sessionToken: string | null = null;

export function loadHighScores(): HighScoreEntry[] {
  return cachedBoard.slice();
}

export async function refreshHighScores(): Promise<HighScoreEntry[]> {
  try {
    const response = await apiFetch(HIGH_SCORES_PATH);
    if (!response.ok) {
      return cachedBoard.slice();
    }
    cachedBoard = parseBoard(await response.json());
  } catch {
    // Offline / API not installed yet — keep last board.
  }
  return cachedBoard.slice();
}

/** Claim a one-time Laravel session token before a run can post a score. */
export async function claimHighScoreSession(): Promise<string | null> {
  try {
    const response = await apiFetch(HIGH_SCORE_SESSION_PATH, { method: 'POST', body: '{}' });
    if (!response.ok) {
      sessionToken = null;
      return null;
    }
    const payload = (await response.json()) as { token?: unknown };
    sessionToken = typeof payload.token === 'string' ? payload.token : null;
    return sessionToken;
  } catch {
    sessionToken = null;
    return null;
  }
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

  let token = sessionToken;
  if (!token) {
    token = await claimHighScoreSession();
  }
  if (!token) {
    return cachedBoard.slice();
  }

  try {
    const response = await apiFetch(HIGH_SCORES_PATH, {
      method: 'POST',
      body: JSON.stringify({
        token,
        initials: entry.initials,
        score: entry.score,
      }),
    });
    sessionToken = null;
    if (response.ok) {
      cachedBoard = parseBoard(await response.json());
    }
  } catch {
    sessionToken = null;
  }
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

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

/** Standard same-origin JSON call to the Laravel API. */
async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(apiUrl(path), {
    credentials: 'same-origin',
    ...init,
    headers,
  });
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
