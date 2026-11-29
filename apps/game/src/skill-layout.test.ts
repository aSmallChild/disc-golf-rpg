import { describe, expect, it } from 'vitest';
import { skillTree } from './sim-adapter.ts';
import { skillColumns } from './skill-layout.ts';

describe('skillColumns', () => {
  it('places roots first and children after their requirements', () => {
    const columns = skillColumns([
      { id: 'a', requires: [] },
      { id: 'b', requires: ['a'] },
      { id: 'c', requires: ['a', 'b'] },
      { id: 'd', requires: [] },
    ]);
    expect(columns).toEqual([['a', 'd'], ['b'], ['c']]);
  });

  it('survives a requirement cycle and an empty tree', () => {
    expect(skillColumns([{ id: 'a', requires: ['a'] }]).flat()).toEqual(['a']);
    expect(skillColumns([])).toEqual([]);
  });

  it('lays out the fixture tree with every node exactly once', () => {
    expect(skillColumns(skillTree).flat().sort()).toEqual(skillTree.map((node) => node.id).sort());
  });
});
