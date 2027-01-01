import { globalShortcut } from 'electron';
import { addDeaths } from '../server/deaths';

// A held key repeats; only a fresh press counts.
const REPEAT_MS = 600;

function onPress(accelerator: string, by: 1 | -1): void {
  let last = 0;
  const ok = globalShortcut.register(accelerator, () => {
    const now = Date.now();
    const fresh = now - last > REPEAT_MS;
    last = now;
    if (fresh) addDeaths(by);
  });
  if (!ok) console.warn(`[Deaths] ${accelerator} is taken by another program — hotkey off`);
}

/** F9 counts a death, Shift+F9 takes one back — also while the game has focus. */
export function registerDeathHotkeys(): void {
  onPress('F9', 1);
  onPress('Shift+F9', -1);
}
