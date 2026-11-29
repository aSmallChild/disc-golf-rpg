<script lang="ts">
import { deleteLoadout, isDenied, renameLoadout, saveLoadout, usableLoadout } from '@dgrpg/career';
import { findSave, updateCharacterOf, updateEntry } from '@dgrpg/save';
import type { ItemSlot } from '@dgrpg/sim';
import { goBack } from './nav-store.svelte.ts';
import { profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import { catalogue, equip, itemEffects, unequip } from './sim-adapter.ts';

const { characterId }: { characterId: string } = $props();

const slots: readonly ItemSlot[] = ['head', 'eyes', 'hands', 'body', 'feet', 'bag'];

const entry = $derived(findSave(profile.save, characterId));
const character = $derived(entry?.character);
const itemOf = (id: string | undefined) => catalogue.find((item) => item.id === id);
const owned = $derived(
  (character?.inventory ?? []).flatMap((id) => catalogue.filter((item) => item.id === id)),
);

let selected = $state<string | undefined>(undefined);
let message = $state<string | undefined>(undefined);
let loadoutName = $state('');

const selectedItem = $derived(itemOf(selected));
const replacing = $derived(
  selectedItem && character ? itemOf(character.loadout[selectedItem.slot]) : undefined,
);

const onEquip = (id: string) => {
  if (!character) return;
  const result = equip(character, id);
  if ('allowed' in result) {
    message = result.why;
    return;
  }
  message = undefined;
  updateSave((save) => updateCharacterOf(save, characterId, () => result));
};

const onUnequip = (slot: ItemSlot) => {
  if (!character) return;
  updateSave((save) => updateCharacterOf(save, characterId, (c) => unequip(c, slot)));
};

const onSaveLoadout = () => {
  if (!entry || !character) return;
  const result = saveLoadout(entry.loadouts, loadoutName, character.loadout);
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  loadoutName = '';
  updateSave((save) => updateEntry(save, characterId, (e) => ({ ...e, loadouts: result })));
};

const onApply = (id: string) => {
  const stored = entry?.loadouts.find((candidate) => candidate.id === id);
  if (!stored || !character) return;
  const loadout = usableLoadout(stored.loadout, character.inventory);
  updateSave((save) => updateCharacterOf(save, characterId, (c) => ({ ...c, loadout })));
};

const onRename = (id: string, current: string) => {
  const next = window.prompt('Loadout name', current);
  if (next === null) return;
  updateSave((save) =>
    updateEntry(save, characterId, (e) => ({ ...e, loadouts: renameLoadout(e.loadouts, id, next) })),
  );
};

const onDelete = (id: string) => {
  updateSave((save) =>
    updateEntry(save, characterId, (e) => ({ ...e, loadouts: deleteLoadout(e.loadouts, id) })),
  );
};
</script>

<ScreenFrame title="Inventory" onBack={goBack}>
  {#if character && entry}
    <div class="layout">
      <section>
        <h2>Worn</h2>
        <ul class="slots">
          {#each slots as slot (slot)}
            {@const worn = itemOf(character.loadout[slot])}
            <li class="card">
              <span class="muted slot">{slot}</span>
              {#if worn}
                <span>{worn.name}</span>
                <button type="button" class="btn" onclick={() => onUnequip(slot)}>Take off</button>
              {:else}
                <span class="muted">empty</span>
              {/if}
            </li>
          {/each}
        </ul>

        <h2>Loadouts</h2>
        <ul class="loadouts">
          {#each entry.loadouts as stored (stored.id)}
            <li class="card">
              <span>{stored.name}</span>
              <span class="row">
                <button type="button" class="btn" onclick={() => onApply(stored.id)}>Wear</button>
                <button type="button" class="btn" onclick={() => onRename(stored.id, stored.name)}>Rename</button>
                <button type="button" class="btn" onclick={() => onDelete(stored.id)}>Delete</button>
              </span>
            </li>
          {/each}
        </ul>
        <form
          class="row"
          onsubmit={(event) => {
            event.preventDefault();
            onSaveLoadout();
          }}
        >
          <input bind:value={loadoutName} placeholder="Name this loadout" maxlength="24" />
          <button type="submit" class="btn">Save current</button>
        </form>
        <p class="muted">Change loadouts between rounds, not during one.</p>
      </section>

      <section>
        <h2>Owned</h2>
        {#if owned.length === 0}
          <p class="muted">Nothing yet. The shop sells gear.</p>
        {/if}
        <ul class="items">
          {#each owned as item (item.id)}
            <li class="card" class:picked={selected === item.id}>
              <button type="button" class="pick" onclick={() => (selected = item.id)} onfocus={() => (selected = item.id)}>
                <strong>{item.name}</strong> <span class="muted">{item.slot}</span>
              </button>
              {#if character.loadout[item.slot] === item.id}
                <span class="good">Worn</span>
              {:else}
                <button type="button" class="btn" onclick={() => onEquip(item.id)}>Wear</button>
              {/if}
            </li>
          {/each}
        </ul>

        {#if selectedItem}
          <div class="card compare" aria-live="polite">
            <h3>{selectedItem.name}</h3>
            <p class="muted">{selectedItem.description}</p>
            <ul>
              {#each itemEffects(selectedItem.id) as line (line)}<li>{line}</li>{/each}
            </ul>
            {#if replacing && replacing.id !== selectedItem.id}
              <p class="muted">Replaces {replacing.name}, which gives:</p>
              <ul>
                {#each itemEffects(replacing.id) as line (line)}<li>{line}</li>{/each}
              </ul>
            {/if}
          </div>
        {/if}
      </section>
    </div>
    {#if message}<p class="bad">{message}</p>{/if}
  {/if}
</ScreenFrame>

<style>
  .layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
  }

  h2 {
    font-size: 1.05rem;
    margin: 0 0 0.5rem;
  }

  h3 {
    margin: 0 0 0.25rem;
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0 0 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .compare ul {
    list-style: disc;
    padding-left: 1.2rem;
    margin: 0.25rem 0;
  }

  li.card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
  }

  .slot {
    min-width: 3.5rem;
  }

  .row {
    display: flex;
    gap: 0.4rem;
    align-items: center;
  }

  .pick {
    flex: 1;
    text-align: left;
    font: inherit;
    color: var(--ui-text);
    background: transparent;
    border: 0;
    cursor: pointer;
    padding: 0;
  }

  .picked {
    border-color: var(--ui-text);
  }

  input {
    font: inherit;
    padding: 0.3rem 0.5rem;
    color: var(--ui-text);
    background: transparent;
    border: 1px solid var(--ui-border);
  }
</style>
