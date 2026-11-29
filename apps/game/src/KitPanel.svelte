<script lang="ts">
import { canToggle, kitLoadout, type RoundKit } from '@dgrpg/career';
import type { ItemSlot } from '@dgrpg/sim';
import { catalogue } from './sim-adapter.ts';

const {
  kit,
  canEdit,
  onToggle,
  onWear,
}: {
  kit: RoundKit;
  /** Gear can be changed between holes only. */
  canEdit: boolean;
  onToggle: () => void;
  onWear: (slot: ItemSlot, itemId: string | undefined) => void;
} = $props();

let open = $state(false);

const slots: readonly ItemSlot[] = ['head', 'eyes', 'hands', 'body', 'feet', 'bag'];
const worn = $derived(kitLoadout(kit));
const nameOf = (id: string | undefined) => catalogue.find((item) => item.id === id)?.name ?? 'nothing';
const broughtFor = (slot: ItemSlot) =>
  catalogue.filter((item) => item.slot === slot && kit.brought.includes(item.id));
</script>

<div class="kit">
  {#if canToggle(kit)}
    <button type="button" onclick={onToggle}>Switch loadout ({kit.active + 1} of {kit.loadouts.length})</button>
  {/if}
  <button type="button" onclick={() => (open = !open)}>Gear</button>
  {#if open}
    <ul>
      {#each slots as slot (slot)}
        {@const options = broughtFor(slot)}
        {#if options.length > 0 || worn[slot]}
          <li>
            <span class="slot">{slot}</span>
            {#if canEdit}
              <select value={worn[slot] ?? ''} onchange={(event) => onWear(slot, event.currentTarget.value || undefined)}>
                <option value="">nothing</option>
                {#each options as item (item.id)}<option value={item.id}>{item.name}</option>{/each}
              </select>
            {:else}
              <span>{nameOf(worn[slot])}</span>
            {/if}
          </li>
        {/if}
      {/each}
    </ul>
    <p class="hint">{canEdit ? 'Only gear you brought is here.' : 'Gear changes wait until the hole is done.'}</p>
  {/if}
</div>

<style>
  .kit {
    margin-top: 0.4rem;
  }

  button,
  select {
    font: inherit;
    color: var(--ui-text);
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
    padding: 0.2rem 0.6rem;
    cursor: pointer;
    margin-right: 0.3rem;
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0.4rem 0 0;
  }

  .slot {
    display: inline-block;
    min-width: 3.5rem;
    color: var(--ui-muted);
  }

  .hint {
    margin: 0.25rem 0 0;
    font-size: 0.8rem;
    color: var(--ui-muted);
  }
</style>
