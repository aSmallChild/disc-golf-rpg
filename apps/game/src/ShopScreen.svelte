<script lang="ts">
import { buy, isDenied, priceFor, sell, sellValue, stockFor } from '@dgrpg/career';
import { findSave, updateCharacterOf } from '@dgrpg/save';
import type { ItemSlot } from '@dgrpg/sim';
import { Tween } from 'svelte/motion';
import { fly } from 'svelte/transition';
import { goBack, goTo } from './nav-store.svelte.ts';
import { profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import { catalogue, itemEffects } from './sim-adapter.ts';

const { characterId }: { characterId: string } = $props();

const slots: readonly ItemSlot[] = ['head', 'eyes', 'hands', 'body', 'feet', 'bag'];

type Tab = 'buy' | 'sell';
let tab = $state<Tab>('buy');
let slotFilter = $state<ItemSlot | 'all'>('all');

const character = $derived(findSave(profile.save, characterId)?.character);
const stock = $derived(character ? stockFor(character, catalogue) : []);
const ownedItems = $derived(catalogue.filter((item) => character?.inventory.includes(item.id)));
const forSale = $derived(
  catalogue.filter(
    (item) =>
      stock.some((line) => line.itemId === item.id) && (slotFilter === 'all' || item.slot === slotFilter),
  ),
);
const slotsInStock = $derived(
  slots.filter((slot) =>
    catalogue.some((item) => item.slot === slot && stock.some((l) => l.itemId === item.id)),
  ),
);

// The counter eases to the new balance so a purchase is felt. Display only: the real value is in the save.
const shownMoney = new Tween(0, { duration: 350 });
$effect(() => {
  void shownMoney.set(character?.money ?? 0);
});

let message = $state<string | undefined>(undefined);
/** The item bought or sold last, for the short highlight. */
let flashId = $state<string | undefined>(undefined);

const settle = (itemId: string, result: ReturnType<typeof buy>) => {
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  flashId = itemId;
  updateSave((save) => updateCharacterOf(save, characterId, () => result));
};

const onBuy = (itemId: string) => {
  if (character) settle(itemId, buy(character, itemId, stock));
};

const onSell = (itemId: string) => {
  if (character) settle(itemId, sell(character, itemId, catalogue));
};

/** Effect lines come as text; the last one is the trade-off and gets its own style. */
const isTradeOff = (line: string) => line.startsWith('Trade-off:');
</script>

<ScreenFrame title="Shop" subtitle="Everything here does something. Most of it costs you something too." onBack={goBack}>
  {#snippet aside()}
    <div class="purse" aria-label="Money">
      <span class="coin" aria-hidden="true">$</span>
      <strong>{Math.round(shownMoney.current)}</strong>
    </div>
  {/snippet}

  {#if character}
    <p class="discs-link">
      <button type="button" class="btn" onclick={() => goTo({ kind: 'disc-shop', characterId })}>Disc shop</button>
      <span class="muted">Discs from six brands, each with a theme.</span>
    </p>
    <div class="tabs" role="tablist">
      <button type="button" role="tab" aria-selected={tab === 'buy'} class:on={tab === 'buy'} onclick={() => (tab = 'buy')}>
        Buy <span class="count">{stock.length}</span>
      </button>
      <button type="button" role="tab" aria-selected={tab === 'sell'} class:on={tab === 'sell'} onclick={() => (tab = 'sell')}>
        Sell <span class="count">{ownedItems.length}</span>
      </button>
    </div>

    {#if tab === 'buy'}
      {#if slotsInStock.length > 1}
        <div class="chips" aria-label="Filter by slot">
          <button type="button" class="chip" class:on={slotFilter === 'all'} onclick={() => (slotFilter = 'all')}>All</button>
          {#each slotsInStock as slot (slot)}
            <button type="button" class="chip" class:on={slotFilter === slot} onclick={() => (slotFilter = slot)}>{slot}</button>
          {/each}
        </div>
      {/if}

      <ul class="grid">
        {#each forSale as item (item.id)}
          {@const price = priceFor(character, item)}
          {@const affordable = character.money >= price}
          <li class="card item" class:flash={flashId === item.id} in:fly={{ y: 8, duration: 200 }}>
            <div class="top">
              <span class="slot">{item.slot}</span>
              <strong class="name">{item.name}</strong>
            </div>
            <p class="muted desc">{item.description}</p>
            <ul class="effects">
              {#each itemEffects(item.id) as line (line)}
                <li class:tradeoff={isTradeOff(line)}>{line}</li>
              {/each}
            </ul>
            <button type="button" class="btn primary buy" disabled={!affordable} onclick={() => onBuy(item.id)}>
              {affordable ? `Buy $${price}` : `$${price} (short by $${price - character.money})`}
            </button>
          </li>
        {/each}
      </ul>
      {#if stock.length === 0}<p class="muted empty">You own everything on offer.</p>{/if}
    {:else}
      <ul class="rows">
        {#each ownedItems as item (item.id)}
          <li class="card row" class:flash={flashId === item.id} in:fly={{ y: 8, duration: 200 }}>
            <span class="slot">{item.slot}</span>
            <span class="name">{item.name}</span>
            {#if character.loadout[item.slot] === item.id}<span class="worn">worn</span>{/if}
            <span class="grow"></span>
            <button type="button" class="btn" onclick={() => onSell(item.id)}>Sell ${sellValue(item)}</button>
          </li>
        {/each}
      </ul>
      {#if ownedItems.length === 0}<p class="muted empty">Nothing to sell yet.</p>{/if}
    {/if}

    {#if message}<p class="bad" role="alert">{message}</p>{/if}
    <p class="muted note">Prices, the sell rate and starting money are placeholders.</p>
  {/if}
</ScreenFrame>

<style>
  .purse {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.3rem 0.9rem 0.3rem 0.4rem;
    background: var(--menu-bg-deep);
    border: 1px solid var(--accent);
    border-radius: 999px;
    font-family: var(--ui-font-display);
    font-size: 1.15rem;
    font-variant-numeric: tabular-nums;
  }

  .coin {
    display: grid;
    place-items: center;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 50%;
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 700;
  }

  .discs-link {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    margin: 0 0 0.9rem;
  }

  .tabs {
    display: flex;
    gap: 0.4rem;
    margin-bottom: 0.9rem;
  }

  .tabs button {
    font: inherit;
    font-family: var(--ui-font-display);
    color: var(--ui-muted);
    background: transparent;
    border: 0;
    border-bottom: 2px solid transparent;
    padding: 0.35rem 0.9rem;
    cursor: pointer;
  }

  .tabs button.on {
    color: var(--ui-text);
    border-bottom-color: var(--accent);
  }

  .count {
    margin-left: 0.3rem;
    padding: 0 0.4rem;
    border-radius: 999px;
    background: var(--ui-active);
    font-size: 0.8rem;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.9rem;
  }

  .chip {
    font: inherit;
    font-size: 0.85rem;
    text-transform: capitalize;
    color: var(--ui-text);
    background: transparent;
    border: 1px solid var(--ui-border);
    border-radius: 999px;
    padding: 0.15rem 0.8rem;
    cursor: pointer;
  }

  .chip.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
    gap: 0.8rem;
  }

  .item {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .top {
    display: flex;
    align-items: baseline;
    gap: 0.6rem;
  }

  .name {
    font-family: var(--ui-font-display);
    font-size: 1.05rem;
  }

  .slot {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--accent-ink);
    background: var(--accent);
    border-radius: var(--radius-sm);
    padding: 0.05rem 0.4rem;
  }

  .desc {
    margin: 0;
    font-size: 0.9rem;
  }

  .effects {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    flex: 1;
    font-size: 0.85rem;
  }

  .effects li {
    padding-left: 0.6rem;
    border-left: 2px solid var(--ui-good);
  }

  .effects li.tradeoff {
    color: var(--ui-bad);
    border-left-color: var(--ui-bad);
  }

  .buy {
    margin-top: 0.3rem;
  }

  .rows {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 0.7rem;
  }

  .grow {
    flex: 1;
  }

  .worn {
    font-size: 0.8rem;
    color: var(--ui-good);
    border: 1px solid var(--ui-good);
    border-radius: 999px;
    padding: 0 0.5rem;
  }

  .flash {
    animation: flash 0.7s ease-out;
  }

  .empty,
  .note {
    margin-top: 1rem;
  }

  .note {
    font-size: 0.85rem;
  }

  @keyframes flash {
    from {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgb(201 179 106 / 0.45);
    }
  }
</style>
