import { getDb } from './db/index';
import { broadcast } from './websocket/index';

/**
 * The death counter: one number, kept in settings so it survives restarts.
 * Counted by the global hotkey (main/death-hotkey.ts) or /api/deaths (the buttons under Overlays & Alerts).
 */
const KEY = 'death_count';

export function deathCount(): number {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(KEY) as { value: string } | undefined;
  return Number(row?.value) || 0;
}

/** Counts up, or down to correct a slip — never below zero. */
export function addDeaths(by: number): number {
  return setDeaths(Math.max(0, deathCount() + by));
}

/** Back to zero, for a new game. */
export function resetDeaths(): number {
  return setDeaths(0);
}

function setDeaths(count: number): number {
  getDb().prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(KEY, String(count));
  broadcast('deaths-changed', { count });
  return count;
}
