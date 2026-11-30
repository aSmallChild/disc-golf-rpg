/**
 * Whether the cheat panel is available. Off by default. Turned on in Settings, or by opening the
 * game with `?cheats` in the address. Edge module: it reads and writes localStorage.
 */
const KEY = 'dgrpg.cheats';

const read = (): boolean => {
  try {
    if (new URLSearchParams(location.search).has('cheats')) {
      localStorage.setItem(KEY, '1');
      return true;
    }
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

let on = $state(read());

export const cheatMode = {
  get on(): boolean {
    return on;
  },
  set(next: boolean): void {
    on = next;
    try {
      if (next) localStorage.setItem(KEY, '1');
      else localStorage.removeItem(KEY);
    } catch {
      // Storage unavailable: the choice lasts until reload.
    }
  },
};
