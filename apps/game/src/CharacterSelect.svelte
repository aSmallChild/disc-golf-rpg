<script lang="ts">
import { isDenied } from '@dgrpg/career';
import { addCharacter, deleteCharacter } from '@dgrpg/save';
import { profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';

const {
  onBack,
  onOpen,
}: {
  onBack: () => void;
  onOpen: (characterId: string) => void;
} = $props();

let name = $state('');
let problem = $state<string | undefined>(undefined);
/** Deleting needs a second click on the same character. */
let confirming = $state<string | undefined>(undefined);

const create = (event: SubmitEvent) => {
  event.preventDefault();
  const added = addCharacter(profile.save, name);
  if (isDenied(added)) {
    problem = added.why;
    return;
  }
  problem = undefined;
  name = '';
  updateSave(() => added.save);
  onOpen(added.created.id);
};

const remove = (id: string) => {
  if (confirming !== id) {
    confirming = id;
    return;
  }
  confirming = undefined;
  updateSave((save) => deleteCharacter(save, id));
};
</script>

<ScreenFrame title="Characters" {onBack}>
  {#if profile.save.characters.length === 0}
    <p class="muted">No characters yet. Make one to start.</p>
  {/if}
  <ul>
    {#each profile.save.characters as entry (entry.character.id)}
      <li class="card">
        <button type="button" class="btn open" onclick={() => onOpen(entry.character.id)}>
          <strong>{entry.character.name}</strong>
          <span class="muted">
            ${entry.character.money} · {entry.character.skills.length} skills
            {entry.game ? ' · round in progress' : ''}
          </span>
        </button>
        <button type="button" class="btn" onclick={() => remove(entry.character.id)}>
          {confirming === entry.character.id ? 'Really delete?' : 'Delete'}
        </button>
      </li>
    {/each}
  </ul>

  <form class="card" onsubmit={create}>
    <label>
      New character
      <input bind:value={name} maxlength="24" placeholder="Name" />
    </label>
    <button type="submit" class="btn">Create</button>
    {#if problem}<span class="bad">{problem}</span>{/if}
  </form>
</ScreenFrame>

<style>
  ul {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  li {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    justify-content: space-between;
  }

  .open {
    flex: 1;
    display: flex;
    gap: 1rem;
    justify-content: space-between;
    text-align: left;
  }

  form {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    flex-wrap: wrap;
  }

  input {
    font: inherit;
    margin-left: 0.5rem;
    padding: 0.3rem 0.5rem;
    color: var(--ui-text);
    background: transparent;
    border: 1px solid var(--ui-border);
  }

  input:focus-visible {
    outline: 2px solid var(--ui-focus);
  }
</style>
