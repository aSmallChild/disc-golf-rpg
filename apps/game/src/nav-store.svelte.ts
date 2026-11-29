import { back, go, home, initialNav, type Nav, replace, type Screen } from './screens.ts';

/**
 * Thin runes holder around the pure router. Components read `navigation.current`
 * and call the functions; no routing rules live here.
 */
let nav = $state.raw<Nav>(initialNav);

export const navigation = {
  get current(): Screen {
    return nav.current;
  },
  get canGoBack(): boolean {
    return nav.history.length > 0;
  },
};

export const goTo = (screen: Screen): void => {
  nav = go(nav, screen);
};
export const replaceWith = (screen: Screen): void => {
  nav = replace(nav, screen);
};
export const goBack = (): void => {
  nav = back(nav);
};
export const goHome = (): void => {
  nav = home();
};
