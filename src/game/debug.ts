/**
 * Compile-time playtester gate.
 * Vite replaces this with `true` in `npm run dev` and `false` in `npm run build`.
 * Keep it a const (not a function) so production builds can strip debug branches.
 */
export const DEBUG_BUILD = import.meta.env.DEV;

export const DEBUG_GOLD = 1000;
