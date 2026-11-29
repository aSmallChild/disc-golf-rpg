import { describe, expect, it } from 'vitest';
import { back, go, home, initialNav, replace } from './screens.ts';

describe('screen router', () => {
  it('starts on the menu with no history', () => {
    expect(initialNav.current).toEqual({ kind: 'menu' });
    expect(initialNav.history).toEqual([]);
  });

  it('go pushes the current screen and back pops it', () => {
    const inCharacters = go(initialNav, { kind: 'characters' });
    const inLanding = go(inCharacters, { kind: 'landing', characterId: 'a' });
    expect(inLanding.history).toHaveLength(2);
    expect(back(inLanding).current).toEqual({ kind: 'characters' });
    expect(back(back(inLanding))).toEqual(initialNav);
  });

  it('back at the root stays on the menu', () => {
    expect(back(initialNav)).toEqual(initialNav);
  });

  it('replace keeps history', () => {
    const next = replace(go(initialNav, { kind: 'characters' }), { kind: 'settings' });
    expect(next.current).toEqual({ kind: 'settings' });
    expect(next.history).toEqual([{ kind: 'menu' }]);
  });

  it('go does not mutate the old value', () => {
    const before = go(initialNav, { kind: 'characters' });
    go(before, { kind: 'settings' });
    expect(before.history).toHaveLength(1);
  });

  it('home resets', () => {
    expect(home()).toEqual(initialNav);
  });
});
