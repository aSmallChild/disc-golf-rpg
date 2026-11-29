/**
 * Edge module: where the save file lives. localStorage for v1 (a save is a few KB per character);
 * the Promise-based interface lets IndexedDB replace it without touching callers.
 */
import { fail, ok, type Result } from '@dgrpg/course-format';
import { deserialise, type SaveFile, serialise } from '@dgrpg/save';

const KEY = 'dgrpg.save';

/** Undefined when nothing is saved yet. */
export const loadSave = async (): Promise<Result<SaveFile> | undefined> => {
  try {
    const text = localStorage.getItem(KEY);
    return text === null ? undefined : deserialise(text);
  } catch (error) {
    return fail(`Saves could not be read: ${error instanceof Error ? error.message : String(error)}`);
  }
};

export const writeSave = async (save: SaveFile): Promise<Result<true>> => {
  try {
    localStorage.setItem(KEY, serialise(save));
    return ok(true);
  } catch (error) {
    return fail(`Could not save: ${error instanceof Error ? error.message : String(error)}`);
  }
};

export const exportBlob = (save: SaveFile): Blob => new Blob([serialise(save)], { type: 'application/json' });

/** Triggers a browser download of the save file. */
export const downloadSave = (save: SaveFile): void => {
  const url = URL.createObjectURL(exportBlob(save));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'disc-golf-rpg-save.json';
  link.click();
  URL.revokeObjectURL(url);
};

export const importFile = async (file: File): Promise<Result<SaveFile>> => deserialise(await file.text());
