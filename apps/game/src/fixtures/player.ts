/**
 * FIXTURE for path A's `playerFromCharacter` (`a1-modifiers-and-character.md`).
 * Maps skills and gear to the sim's placeholder `Player`, so the menus change real odds.
 */
import { beginner, type Character, type PlannedShotKind, type Player } from '@dgrpg/sim';
import { fixtureItems } from './catalogue.ts';

const clampScore = (n: number): number => Math.max(-3, Math.min(3, n));

const has = (character: Character, id: string): boolean => character.skills.includes(id);

export const playerFromCharacter = (character: Character): Player => {
  const worn = Object.values(character.loadout).flatMap((id) =>
    fixtureItems.filter((item) => item.id === id),
  );
  const shift = (key: 'driving' | 'putting' | 'luck'): number =>
    worn.reduce((sum, item) => sum + (item.skillShift[key] ?? 0), 0);
  const plannedShots: readonly PlannedShotKind[] = [
    ...(has(character, 'big-brained-putt') ? (['putt'] as const) : []),
    ...(has(character, 'big-brained-upshot') ? (['upshot'] as const) : []),
    ...(has(character, 'big-brained-drive') ? (['drive'] as const) : []),
  ];
  return {
    ...beginner,
    name: character.name,
    skills: {
      driving: clampScore(
        beginner.skills.driving - (has(character, 'drive-practice') ? 1 : 0) + shift('driving'),
      ),
      putting: clampScore(
        beginner.skills.putting - (has(character, 'putt-practice') ? 1 : 0) + shift('putting'),
      ),
    },
    luck: clampScore(beginner.luck + shift('luck')),
    maxRange: 90 + character.attributes.arm * 10,
    plannedShots,
    lines: [
      'straight',
      ...(has(character, 'hyzer') ? (['hyzer'] as const) : []),
      ...(has(character, 'forehand') ? (['anhyzer'] as const) : []),
    ],
    throwTypes: ['backhand', ...(has(character, 'forehand') ? (['forehand'] as const) : [])],
    shotHeights: ['normal', ...(has(character, 'low-ceiling') ? (['low'] as const) : [])],
  };
};
