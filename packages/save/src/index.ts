/**
 * Versioned save file (`plans/notes/local-saves.md`). Pure: text in, `Result` out.
 * Storage (localStorage, download, upload) is in `apps/game/src/storage.ts`.
 * Lives in its own package, not `packages/sim`, because path A owns sim during the two-path work.
 */
import type { Career, GameProgress, NamedLoadout, StatsState } from '@dgrpg/career';
import { emptyStats } from '@dgrpg/career';
import { fail, ok, type Result } from '@dgrpg/course-format';
import { type Character, normaliseDiscs, starterDiscs } from '@dgrpg/sim';

export const SAVE_VERSION = 1;

export type CharacterSave = {
  readonly character: Character;
  readonly stats: StatsState;
  readonly loadouts: readonly NamedLoadout[];
  /** A round in progress. Stores the course id and lie, not the course. */
  readonly game?: GameProgress;
  /** Career progress, once the character starts one. */
  readonly career?: Career;
};

export type SaveFile = {
  readonly saveVersion: typeof SAVE_VERSION;
  readonly lastCharacterId?: string;
  readonly lastCourseId?: string;
  readonly characters: readonly CharacterSave[];
};

export const emptySave: SaveFile = { saveVersion: SAVE_VERSION, characters: [] };

export const serialise = (save: SaveFile): string => JSON.stringify(save);

type Raw = Readonly<Record<string, unknown>>;

const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * One step per version: `migrations[n]` turns a version n save into a version n + 1 save.
 * Empty while version 1 is the only one.
 */
const migrations: Readonly<Record<number, (raw: Raw) => Raw>> = {};

/** Brings a raw save up to `SAVE_VERSION`. Newer files are refused, never mangled. */
export const migrateSave = (raw: unknown): Result<Raw> => {
  if (!isRecord(raw)) return fail('The save file must be a JSON object.');
  const version = raw.saveVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return fail('The save file has no valid saveVersion.');
  }
  if (version > SAVE_VERSION) {
    return fail(
      `This save is version ${version}, newer than this game understands (latest is ${SAVE_VERSION}). Update the game to open it.`,
    );
  }
  const step = (current: Raw, from: number): Result<Raw> => {
    if (from === SAVE_VERSION) return ok(current);
    const migration = migrations[from];
    return migration
      ? step({ ...migration(current), saveVersion: from + 1 }, from + 1)
      : fail(`No migration from save version ${from}.`);
  };
  return step(raw, version);
};

const stringList = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

/** Only checks what would crash the game. Unknown extra fields pass through untouched. */
const checkCharacter = (value: unknown, index: number): readonly string[] => {
  const where = `characters[${index}]`;
  if (!isRecord(value) || !isRecord(value.character)) return [`${where} has no character.`];
  const c = value.character;
  const problems = [
    typeof c.id === 'string' && c.id !== '' ? '' : `${where}.character.id must be text.`,
    typeof c.name === 'string' ? '' : `${where}.character.name must be text.`,
    typeof c.money === 'number' ? '' : `${where}.character.money must be a number.`,
    typeof c.skillPoints === 'number' ? '' : `${where}.character.skillPoints must be a number.`,
    stringList(c.skills) ? '' : `${where}.character.skills must be a list of ids.`,
    stringList(c.inventory) ? '' : `${where}.character.inventory must be a list of ids.`,
    isRecord(c.loadout) ? '' : `${where}.character.loadout must be an object.`,
    isRecord(c.attributes) && Object.values(c.attributes).every((n) => typeof n === 'number')
      ? ''
      : `${where}.character.attributes must be numbers.`,
  ];
  return problems.filter((problem) => problem !== '');
};

/**
 * Discs were plain ids before they could wear, and characters before discs have none. Plain ids become unworn
 * discs, and a character with no bag at all gets the old stable midrange every new character finds.
 */
const withDiscs = (character: Character): Character => ({
  ...character,
  discs: character.discs === undefined ? starterDiscs : normaliseDiscs(character.discs),
});

export const deserialise = (text: string): Result<SaveFile> => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return fail(`The save file is not valid JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  const migrated = migrateSave(parsed);
  if (!migrated.ok) return migrated;
  const raw = migrated.value;
  if (!Array.isArray(raw.characters)) return fail('The save file has no characters list.');
  const errors = raw.characters.flatMap(checkCharacter);
  if (errors.length > 0) return fail(...errors);
  const characters = (raw.characters as readonly Raw[]).map(
    (entry): CharacterSave => ({
      ...(entry as unknown as CharacterSave),
      character: withDiscs((entry as unknown as CharacterSave).character),
      // Fields added after a save was written fall back to empty.
      stats: isRecord(entry.stats) ? { ...emptyStats, ...(entry.stats as Partial<StatsState>) } : emptyStats,
      loadouts: Array.isArray(entry.loadouts) ? (entry.loadouts as readonly NamedLoadout[]) : [],
    }),
  );
  return ok({
    saveVersion: SAVE_VERSION,
    ...(typeof raw.lastCharacterId === 'string' ? { lastCharacterId: raw.lastCharacterId } : {}),
    ...(typeof raw.lastCourseId === 'string' ? { lastCourseId: raw.lastCourseId } : {}),
    characters,
  });
};

/** Finds a character's save by id. */
export const findSave = (save: SaveFile, characterId: string): CharacterSave | undefined =>
  save.characters.find((entry) => entry.character.id === characterId);

/** Replaces a character's save, or adds it. */
export const putSave = (save: SaveFile, entry: CharacterSave): SaveFile => ({
  ...save,
  characters: save.characters.some((existing) => existing.character.id === entry.character.id)
    ? save.characters.map((existing) => (existing.character.id === entry.character.id ? entry : existing))
    : [...save.characters, entry],
});

export const removeSave = (save: SaveFile, characterId: string): SaveFile => {
  const { lastCharacterId, ...rest } = save;
  return {
    ...rest,
    ...(lastCharacterId && lastCharacterId !== characterId ? { lastCharacterId } : {}),
    characters: save.characters.filter((entry) => entry.character.id !== characterId),
  };
};

export const withLast = (save: SaveFile, characterId: string, courseId?: string): SaveFile => ({
  ...save,
  lastCharacterId: characterId,
  ...(courseId ? { lastCourseId: courseId } : {}),
});

export * from './roster.ts';
