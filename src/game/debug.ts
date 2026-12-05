const STORAGE_KEY = 'antares-debug';

/** Playtester gate. `?debug=1` sticks; `?debug=0` clears. Local Vite also enables it. */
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
    // Private mode still allows the DEV path below.
  }
  return isDebugEnabled();
}

export function isDebugEnabled(): boolean {
  if (import.meta.env.DEV) {
    return true;
  }
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setDebugEnabled(on: boolean): void {
  try {
    if (on) {
      localStorage.setItem(STORAGE_KEY, '1');
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // In-memory menus still refresh from isDebugEnabled() callers.
  }
}

export function debugLabel(): string {
  return isDebugEnabled() ? 'ON' : 'OFF';
}

export const DEBUG_GOLD = 1000;
