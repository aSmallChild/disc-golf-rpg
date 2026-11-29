/**
 * The loaded save, held for components. Every change goes through a pure function over
 * `SaveFile` and is written straight away (autosave). No rules live here.
 */
import { emptySave, type SaveFile } from '@dgrpg/save';
import { loadSave, writeSave } from './storage.ts';

let current = $state.raw<SaveFile>(emptySave);
let ready = $state(false);
let problem = $state<string | undefined>(undefined);

export const profile = {
  get save(): SaveFile {
    return current;
  },
  get ready(): boolean {
    return ready;
  },
  /** Last load or write problem, shown in settings. */
  get problem(): string | undefined {
    return problem;
  },
};

export const initProfile = async (): Promise<void> => {
  const loaded = await loadSave();
  if (loaded?.ok) current = loaded.value;
  else if (loaded)
    problem = `Your save could not be opened and was left untouched: ${loaded.errors.join(' ')}`;
  ready = true;
};

const persist = async (save: SaveFile): Promise<void> => {
  const written = await writeSave(save);
  problem = written.ok ? undefined : written.errors.join(' ');
};

/** Applies a pure change to the save and autosaves it. */
export const updateSave = (change: (save: SaveFile) => SaveFile): void => {
  current = change(current);
  void persist(current);
};

/** Replaces the whole save, e.g. after an import. */
export const replaceSave = (save: SaveFile): void => {
  current = save;
  void persist(save);
};
