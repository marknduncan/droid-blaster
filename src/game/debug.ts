/**
 * Compile-time playtester gate.
 * Vite replaces `import.meta.env.DEV` with `true`/`false` at build time.
 * Keep it a const (not a function) so production builds can strip debug branches.
 * Guard `env` for Node importers such as Playwright.
 */
export const DEBUG_BUILD = import.meta.env?.DEV === true;

export const DEBUG_GOLD = 1000;
