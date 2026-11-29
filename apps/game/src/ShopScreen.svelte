<script lang="ts">
import { buy, isDenied, priceFor, sell, sellValue, stockFor } from '@dgrpg/career';
import { findSave, updateCharacterOf } from '@dgrpg/save';
import type { ItemSlot } from '@dgrpg/sim';
import { goBack } from './nav-store.svelte.ts';
import { profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import { catalogue, itemEffects } from './sim-adapter.ts';

const { characterId }: { characterId: string } = $props();

const slots: readonly ItemSlot[] = ['head', 'eyes', 'hands', 'body', 'feet', 'bag'];

const character = $derived(findSave(profile.save, characterId)?.character);
const stock = $derived(character ? stockFor(character, catalogue) : []);
const ownedItems = $derived(catalogue.filter((item) => character?.inventory.includes(item.id)));

let message = $state<string | undefined>(undefined);

const onBuy = (itemId: string) => {
  if (!character) return;
  const result = buy(character, itemId, stock);
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  updateSave((save) => updateCharacterOf(save, characterId, () => result));
};

const onSell = (itemId: string) => {
  if (!character) return;
  const result = sell(character, itemId, catalogue);
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  updateSave((save) => updateCharacterOf(save, characterId, () => result));
};
</script>

<ScreenFrame title="Shop" onBack={goBack}>
  {#if character}
    <p class="money"><strong>${character.money}</strong></p>
    {#each slots as slot (slot)}
      {@const forSale = catalogue.filter((item) => item.slot === slot && stock.some((line) => line.itemId === item.id))}
      {#if forSale.length > 0}
        <h2>{slot}</h2>
        <ul>
          {#each forSale as item (item.id)}
            {@const price = priceFor(character, item)}
            <li class="card">
              <div>
                <strong>{item.name}</strong>
                <p class="muted">{item.description}</p>
                <ul class="effects">
                  {#each itemEffects(item.id) as line (line)}<li>{line}</li>{/each}
                </ul>
              </div>
              <button type="button" class="btn" disabled={character.money < price} onclick={() => onBuy(item.id)}>
                Buy ${price}
              </button>
            </li>
          {/each}
        </ul>
      {/if}
    {/each}
    {#if stock.length === 0}<p class="muted">You own everything on offer.</p>{/if}

    {#if ownedItems.length > 0}
      <h2>Sell</h2>
      <ul>
        {#each ownedItems as item (item.id)}
          <li class="card">
            <span>{item.name}{character.loadout[item.slot] === item.id ? ' (worn)' : ''}</span>
            <button type="button" class="btn" onclick={() => onSell(item.id)}>Sell ${sellValue(item)}</button>
          </li>
        {/each}
      </ul>
    {/if}
    {#if message}<p class="bad">{message}</p>{/if}
    <p class="muted">Prices, the sell rate and starting money are placeholders.</p>
  {/if}
</ScreenFrame>

<style>
  h2 {
    font-size: 1.05rem;
    margin: 1rem 0 0.4rem;
    text-transform: capitalize;
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  li.card {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }

  p {
    margin: 0.2rem 0;
  }

  .effects {
    list-style: disc;
    padding-left: 1.2rem;
    gap: 0;
    font-size: 0.85rem;
  }

  .money {
    font-size: 1.1rem;
  }
</style>
