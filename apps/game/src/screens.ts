/**
 * Which screen the app shows. Pure: the Svelte store in `nav-store.svelte.ts` only holds the value.
 * Screens carry just ids, never game objects, so a screen can be rebuilt from a save.
 */
export type Screen =
  | { readonly kind: 'menu' }
  | { readonly kind: 'characters' }
  | { readonly kind: 'landing'; readonly characterId: string }
  | { readonly kind: 'courses'; readonly characterId: string | undefined }
  | {
      readonly kind: 'play';
      readonly characterId: string | undefined;
      readonly courseId: string;
      /** Pick up the character's saved round instead of starting a new one. */
      readonly resume: boolean;
      /** A stored loadout to bring as the second, toggleable one. */
      readonly secondLoadoutId: string | undefined;
    }
  | { readonly kind: 'event-round'; readonly characterId: string; readonly courseId: string }
  | { readonly kind: 'skills'; readonly characterId: string }
  | { readonly kind: 'inventory'; readonly characterId: string }
  | { readonly kind: 'shop'; readonly characterId: string }
  | { readonly kind: 'disc-shop'; readonly characterId: string }
  | { readonly kind: 'stats'; readonly characterId: string }
  | { readonly kind: 'career'; readonly characterId: string }
  | { readonly kind: 'settings' };

export type Nav = {
  readonly current: Screen;
  /** Screens we came from, most recent last. */
  readonly history: readonly Screen[];
};

export const initialNav: Nav = { current: { kind: 'menu' }, history: [] };

export const go = (nav: Nav, screen: Screen): Nav => ({
  current: screen,
  history: [...nav.history, nav.current],
});

/** Replaces the current screen without adding history, e.g. after a character is deleted. */
export const replace = (nav: Nav, screen: Screen): Nav => ({ ...nav, current: screen });

/** Goes to the previous screen. At the root it stays on the menu. */
export const back = (nav: Nav): Nav => {
  const previous = nav.history.at(-1);
  return previous ? { current: previous, history: nav.history.slice(0, -1) } : initialNav;
};

/** Back to the main menu, forgetting history. */
export const home = (): Nav => initialNav;
