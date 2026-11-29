import { newCharacter } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import {
  buySkill,
  canBuySkill,
  catalogue,
  equip,
  itemEffects,
  playerFromCharacter,
  skillTree,
  unequip,
} from './sim-adapter.ts';

const sam = { ...newCharacter('sam', 'Sam'), skillPoints: 3 };

describe('sim adapter (the screens see the real sim)', () => {
  it('skill requirements point at real nodes', () => {
    const ids = new Set(skillTree.map((node) => node.id));
    for (const node of skillTree) for (const required of node.requires) expect(ids.has(required)).toBe(true);
  });

  it('buys a skill, spends points, and refuses a locked or unaffordable one', () => {
    const bought = buySkill(sam, 'putting-1');
    expect('allowed' in bought).toBe(false);
    expect(canBuySkill(sam, 'planned-drive')).toMatchObject({ allowed: false });
    expect(canBuySkill({ ...sam, skillPoints: 0 }, 'putting-1')).toMatchObject({ allowed: false });
    expect(canBuySkill(sam, 'putting-1')).toEqual({ ok: true });
  });

  it('every catalogue item has effect lines', () => {
    for (const item of catalogue) expect(itemEffects(item.id).length).toBeGreaterThan(0);
  });

  it('equips owned items into their slot and unequips', () => {
    const owner = { ...sam, inventory: ['chalk-bag'] };
    const worn = equip(owner, 'chalk-bag');
    expect('allowed' in worn).toBe(false);
    if ('allowed' in worn) return;
    expect(worn.loadout.bag).toBe('chalk-bag');
    expect(unequip(worn, 'bag').loadout).toEqual({});
    expect(equip(sam, 'chalk-bag')).toMatchObject({ allowed: false });
  });

  it('skills change the player the sim sees', () => {
    const base = playerFromCharacter(sam);
    const skilled = buySkill(sam, 'putting-1');
    if ('allowed' in skilled) throw new Error(skilled.why);
    expect(playerFromCharacter(skilled).skills.putting).toBe(base.skills.putting - 1);
    expect(base.plannedShots).toEqual([]);
  });
});
