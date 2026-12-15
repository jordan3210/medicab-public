import "server-only";

// Protection contre les essais de mots de passe en série (service accessible sur Internet).
// En mémoire : suffisant pour une seule instance (Render gratuit, PC du cabinet).
const MAX = 5;
const WINDOW = 15 * 60 * 1000;
const fails = new Map<string, { n: number; until: number }>();

export function isLocked(key: string) {
  const f = fails.get(key);
  if (!f) return 0;
  if (f.until && f.until > Date.now()) return Math.ceil((f.until - Date.now()) / 60000);
  if (f.until && f.until <= Date.now()) fails.delete(key);
  return 0;
}

export function recordFailure(key: string) {
  const f = fails.get(key) ?? { n: 0, until: 0 };
  f.n += 1;
  if (f.n >= MAX) { f.until = Date.now() + WINDOW; f.n = 0; }
  fails.set(key, f);
}

export function clearFailures(key: string) {
  fails.delete(key);
}
