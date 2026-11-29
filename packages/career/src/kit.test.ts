import { describe, expect, it } from 'vitest';
import { isDenied } from './characters.ts';
import { canToggle, kitLoadout, makeKit, toggleKit, wearInKit } from './kit.ts';

const slotOf = (id: string) =>
  ({ cap: 'head', shades: 'eyes', hood: 'head' })[id] as 'head' | 'eyes' | undefined;

describe('round kit', () => {
  const kit = makeKit({ head: 'cap' }, { eyes: 'shades', head: 'hood' });

  it('brings the items of both loadouts', () => {
    expect([...kit.brought].sort()).toEqual(['cap', 'hood', 'shades']);
    expect(kitLoadout(kit)).toEqual({ head: 'cap' });
  });

  it('toggles between the two loadouts and back', () => {
    const other = toggleKit(kit);
    expect(kitLoadout(other)).toEqual({ eyes: 'shades', head: 'hood' });
    expect(toggleKit(other)).toEqual(kit);
  });

  it('a single loadout cannot toggle', () => {
    const single = makeKit({ head: 'cap' });
    expect(canToggle(single)).toBe(false);
    expect(toggleKit(single)).toBe(single);
  });

  it('lets the player change gear from the bag only, in the right slot', () => {
    const swapped = wearInKit(kit, 'head', 'hood', slotOf);
    if (isDenied(swapped)) throw new Error(swapped.why);
    expect(kitLoadout(swapped).head).toBe('hood');
    expect(isDenied(wearInKit(kit, 'head', 'spikes', slotOf))).toBe(true);
    expect(isDenied(wearInKit(kit, 'eyes', 'cap', slotOf))).toBe(true);
  });

  it('can empty a slot and leaves the other loadout alone', () => {
    const emptied = wearInKit(kit, 'head', undefined, slotOf);
    if (isDenied(emptied)) throw new Error(emptied.why);
    expect(kitLoadout(emptied)).toEqual({});
    expect(emptied.loadouts[1]).toEqual(kit.loadouts[1]);
  });
});
