<script lang="ts">
import { cheatMode } from './cheat-mode.svelte.ts';
import { profile, replaceSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import { downloadSave, importFile } from './storage.ts';

const { onBack }: { onBack: () => void } = $props();

let message = $state<string | undefined>(undefined);

const onPick = async (event: Event & { currentTarget: HTMLInputElement }) => {
  const file = event.currentTarget.files?.[0];
  if (!file) return;
  const result = await importFile(file);
  if (result.ok) {
    replaceSave(result.value);
    message = `Imported ${result.value.characters.length} character(s).`;
  } else {
    message = `Import failed: ${result.errors.join(' ')}`;
  }
  event.currentTarget.value = '';
};
</script>

<ScreenFrame title="Settings" {onBack}>
  <h2>Save file</h2>
  <p class="hint">Saves live in this browser only. Export one to keep a copy or move it elsewhere.</p>
  <div class="row">
    <button type="button" onclick={() => downloadSave(profile.save)}>Export save</button>
    <label class="import">
      Import save
      <input type="file" accept="application/json,.json" onchange={onPick} />
    </label>
  </div>
  <p class="hint">Importing replaces everything saved in this browser.</p>
  {#if message}<p>{message}</p>{/if}

  <h2>Testing</h2>
  <label class="cheat">
    <input type="checkbox" checked={cheatMode.on} onchange={(event) => cheatMode.set(event.currentTarget.checked)} />
    Cheats: show the cheat panel while playing (edit attributes, skills, gear and weather)
  </label>
  <p class="hint">Also on whenever the game is opened with <code>?cheats</code> in the address.</p>
  {#if profile.problem}<p class="bad">{profile.problem}</p>{/if}
</ScreenFrame>

<style>
  h2 {
    font-size: 1.1rem;
    margin: 0 0 0.25rem;
  }

  .row {
    display: flex;
    gap: 0.75rem;
    align-items: center;
  }

  button,
  .import {
    font: inherit;
    color: var(--ui-text);
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
    padding: 0.35rem 0.8rem;
    cursor: pointer;
  }

  .import input {
    margin-left: 0.5rem;
  }

  .hint {
    color: var(--ui-muted);
    font-size: 0.85rem;
  }

  .bad {
    color: var(--ui-bad);
  }
</style>
