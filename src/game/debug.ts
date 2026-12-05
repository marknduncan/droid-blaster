/** Playtester tools only exist in Vite DEV (`npm run dev`). Production builds never expose them. */
export function isDebugEnabled(): boolean {
  return Boolean(import.meta.env.DEV);
}

export const DEBUG_GOLD = 1000;
