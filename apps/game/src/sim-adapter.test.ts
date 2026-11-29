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

describe('sim adapter (fixtures match the contract shape)', () => {
  it('skill requirements point at real nodes', () => {
    const ids = new Set(skillTree.map((node) => node.id));
    for (const node of skillTree) for (const required of node.requires) expect(ids.has(required)).toBe(true);
  });

  it('buys a skill, spends points, and refuses a locked or unaffordable one', () => {
    const bought = buySkill(sam, 'putt-practice');
    expect('allowed' in bought).toBe(false);
    expect(canBuySkill(sam, 'big-brained-putt')).toMatchObject({ allowed: false });
    expect(canBuySkill({ ...sam, skillPoints: 0 }, 'putt-practice')).toMatchObject({ allowed: false });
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

  it('skills and gear change the player the sim sees', () => {
    const base = playerFromCharacter(sam);
    const skilled = buySkill(sam, 'putt-practice');
    if ('allowed' in skilled) throw new Error(skilled.why);
    expect(playerFromCharacter(skilled).skills.putting).toBe(base.skills.putting - 1);
    expect(base.plannedShots).toEqual([]);
  });
});
