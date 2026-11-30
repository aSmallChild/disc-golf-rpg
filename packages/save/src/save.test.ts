import { applyInGame, emptyStats, type GameState, restoreGame, startGame, toProgress } from '@dgrpg/career';
import { flatCourse } from '@dgrpg/career/fixtures';
import { beginner, newCharacter } from '@dgrpg/sim';
import { describe, expect, it } from 'vitest';
import {
  type CharacterSave,
  deserialise,
  emptySave,
  findSave,
  putSave,
  removeSave,
  SAVE_VERSION,
  type SaveFile,
  serialise,
  withLast,
} from './index.ts';

const sam: CharacterSave = { character: newCharacter('sam', 'Sam'), stats: emptyStats, loadouts: [] };

const sample: SaveFile = withLast(putSave(emptySave, sam), 'sam', 'test-meadow');

describe('save file', () => {
  it('round trips', () => {
    const result = deserialise(serialise(sample));
    expect(result).toEqual({ ok: true, value: sample });
  });

  it('gives readable errors for broken files', () => {
    expect(deserialise('{nope')).toMatchObject({ ok: false });
    expect(deserialise('[]')).toMatchObject({ ok: false });
    const noVersion = deserialise('{"characters":[]}');
    expect(noVersion.ok).toBe(false);
    const bad = deserialise(JSON.stringify({ saveVersion: 1, characters: [{ character: { id: 'x' } }] }));
    expect(bad.ok ? [] : bad.errors.join(' ')).toContain('characters[0].character.name');
  });

  it('gives a character with no bag the old disc every new one finds, and keeps a real bag', () => {
    const { discs: _bag, ...oldCharacter } = newCharacter('old', 'Old');
    const noBag = deserialise(
      JSON.stringify({ saveVersion: 1, characters: [{ character: oldCharacter, stats: {}, loadouts: [] }] }),
    );
    expect(noBag.ok && noBag.value.characters[0]?.character.discs).toEqual([
      { uid: 'unmarked-mid-1', model: 'unmarked-mid', wear: 0 },
    ]);
    const worn = { uid: 'dash-1', model: 'dash', wear: 12.5 };
    const kept = deserialise(
      JSON.stringify({
        saveVersion: 1,
        characters: [{ character: { ...oldCharacter, discs: [worn] }, stats: {}, loadouts: [] }],
      }),
    );
    expect(kept.ok && kept.value.characters[0]?.character.discs).toEqual([worn]);
  });

  it('turns discs saved as plain ids into unworn discs, one per id', () => {
    const { discs: _bag, ...oldCharacter } = newCharacter('old', 'Old');
    const migrated = deserialise(
      JSON.stringify({
        saveVersion: 1,
        characters: [
          { character: { ...oldCharacter, discs: ['dash', 'dash', 'faith'] }, stats: {}, loadouts: [] },
        ],
      }),
    );
    expect(migrated.ok && migrated.value.characters[0]?.character.discs?.map((disc) => disc.uid)).toEqual([
      'dash-1',
      'dash-2',
      'faith-1',
    ]);
  });

  it('refuses a future version and says so', () => {
    const result = deserialise(JSON.stringify({ saveVersion: SAVE_VERSION + 1, characters: [] }));
    expect(result.ok ? '' : result.errors.join(' ')).toContain('newer than this game');
  });

  it('fills slices that older files lacked', () => {
    const lean = { saveVersion: 1, characters: [{ character: sam.character }] };
    const result = deserialise(JSON.stringify(lean));
    expect(result.ok && result.value.characters[0]).toMatchObject({ stats: emptyStats, loadouts: [] });
  });

  it('puts, finds and removes saves without mutating', () => {
    const two = putSave(sample, { ...sam, character: newCharacter('alex', 'Alex') });
    expect(sample.characters).toHaveLength(1);
    expect(two.characters).toHaveLength(2);
    expect(findSave(two, 'alex')?.character.name).toBe('Alex');
    const gone = removeSave(two, 'sam');
    expect(gone.characters.map((entry) => entry.character.id)).toEqual(['alex']);
    expect(gone.lastCharacterId).toBeUndefined();
  });

  it('resumes a saved game with identical events to an uninterrupted one', () => {
    const course = flatCourse(2);
    const action = { type: 'standard-shot', target: course.holes[0]?.basket ?? [0, 0] } as const;
    const play = (game: GameState, shots: number): { game: GameState; events: unknown[] } => {
      let current = game;
      const events: unknown[] = [];
      for (let i = 0; i < shots; i++) {
        const step = applyInGame(current, action);
        current = step.game;
        events.push(step.events);
      }
      return { game: current, events };
    };
    const straight = play(startGame(course, beginner, 11), 3);

    const first = play(startGame(course, beginner, 11), 1);
    const saved = deserialise(serialise(putSave(emptySave, { ...sam, game: toProgress(first.game) })));
    const progress = saved.ok ? saved.value.characters[0]?.game : undefined;
    const restored = progress && restoreGame(course, progress);
    expect(restored).toBeTruthy();
    const rest = play(restored as GameState, 2);
    expect([...first.events, ...rest.events]).toEqual(straight.events);
  });
});
