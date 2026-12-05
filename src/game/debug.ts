const STORAGE_KEY = 'antares-debug';

/**
 * Playtester gate.
 * - `?debug=1` sticks on
 * - `?debug=0` sticks off (even under `npm run dev`)
 * - unset: on in Vite DEV, off in production / preview builds
 */
export function syncDebugFromUrl(): boolean {
  try {
    const flag = new URLSearchParams(window.location.search).get('debug');
    if (flag === '1' || flag === 'true') {
      setDebugEnabled(true);
      return true;
    }
    if (flag === '0' || flag === 'false') {
      setDebugEnabled(false);
      return false;
    }
  } catch {
    // Private mode still allows the DEV default below.
  }
  return isDebugEnabled();
}

export function isDebugEnabled(): boolean {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === '1') {
      return true;
    }
    if (stored === '0') {
      return false;
    }
  } catch {
    // Fall through to the build default.
  }
  return Boolean(import.meta.env.DEV);
}

export function setDebugEnabled(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
  } catch {
    // In-memory menus still refresh from isDebugEnabled() callers.
  }
}

export function debugLabel(): string {
  return isDebugEnabled() ? 'ON' : 'OFF';
}

export const DEBUG_GOLD = 1000;
