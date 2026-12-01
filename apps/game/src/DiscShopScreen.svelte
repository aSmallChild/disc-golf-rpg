<script lang="ts">
import { buyDisc, copiesOf, discPriceFor, discSellValue, discsOf, isDenied, sellDisc } from '@dgrpg/career';
import { findSave, updateCharacterOf } from '@dgrpg/save';
import { Tween } from 'svelte/motion';
import { fly } from 'svelte/transition';
import { goBack } from './nav-store.svelte.ts';
import { profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import {
  beatIn,
  brands,
  carriedWeight,
  carryCapacity,
  type Disc,
  discById,
  discCatalogue,
  discEffects,
  stabilityOf,
  stabilityWord,
} from './sim-adapter.ts';

const { characterId }: { characterId: string } = $props();

const character = $derived(findSave(profile.save, characterId)?.character);
const carried = $derived(character ? carriedWeight(character) : 0);
const capacity = $derived(character ? carryCapacity(character) : 0);

// The counter eases to the new balance so a purchase is felt. Display only: the real value is in the save.
const shownMoney = new Tween(0, { duration: 350 });
$effect(() => {
  void shownMoney.set(character?.money ?? 0);
});

let message = $state<string | undefined>(undefined);
let flashId = $state<string | undefined>(undefined);

const settle = (id: string, result: ReturnType<typeof buyDisc>) => {
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  flashId = id;
  updateSave((save) => updateCharacterOf(save, characterId, () => result));
};

const onBuy = (id: string) => {
  if (character) settle(id, buyDisc(character, id));
};
const onSell = (uid: string) => {
  if (character) settle(uid, sellDisc(character, uid));
};

const bag = $derived(character ? discsOf(character) : []);

const flight = (disc: Disc) => `${disc.speed} / ${disc.glide} / ${disc.turn} / ${disc.fade}`;
const toneNote: Record<Disc['tone'], string> = {
  neutral: '',
  vice: 'a vice for a name',
  virtue: 'a virtue for a name',
  science: 'a sciency name',
};
</script>

<ScreenFrame
  title="Disc shop"
  subtitle="Every brand has a theme, and the theme changes how its discs throw."
  onBack={goBack}
>
  {#snippet aside()}
    <div class="purse" aria-label="Money">
      <span class="coin" aria-hidden="true">$</span>
      <strong>{Math.round(shownMoney.current)}</strong>
    </div>
  {/snippet}

  {#if character}
    <p class="muted bag">
      In your bag: {bag.length} · carrying {carried.toFixed(1)} of {capacity} kg
    </p>

    {#if bag.length > 0}
      <section class="brand">
        <header><h2>Your bag</h2></header>
        <p class="muted">Discs wear with every throw and a hard landing wears them more. A beaten-in disc grows understable, whatever the numbers on it say. You only learn how a disc really flies by throwing it.</p>
        <ul class="rows">
          {#each bag as owned (owned.uid)}
            {@const model = discById(owned.model)}
            {#if model}
              <li class="card row" class:flash={flashId === owned.uid}>
                <strong class="name">{model.name}</strong>
                <span class="slot">{model.type}</span>
                <span class="muted">
                  feels {stabilityWord(stabilityOf(model, owned.wear))} · beaten in {Math.round(beatIn(owned.wear) * 100)}%
                </span>
                <span class="grow"></span>
                <button type="button" class="btn" onclick={() => onSell(owned.uid)}>Sell ${discSellValue(owned)}</button>
              </li>
            {/if}
          {/each}
        </ul>
      </section>
    {/if}

    {#each brands as brand (brand.id)}
      <section class="brand">
        <header>
          <h2>{brand.name}</h2>
          <span class="theme">{brand.theme}</span>
          <span class="muted pun">a pun on {brand.pun}</span>
        </header>
        <p class="muted">{brand.blurb}</p>
        <ul class="grid">
          {#each discCatalogue.filter((disc) => disc.brand === brand.id) as disc (disc.id)}
            {@const price = discPriceFor(character, disc)}
            {@const copies = copiesOf(character, disc.id)}
            <li class="card item" class:flash={flashId === disc.id} in:fly={{ y: 8, duration: 200 }}>
              <div class="top">
                <span class="slot">{disc.type}</span>
                <strong class="name">{disc.name}</strong>
                <span class="numbers" title="speed / glide / turn / fade">{flight(disc)}</span>
              </div>
              {#if toneNote[disc.tone]}<p class="muted tone">{toneNote[disc.tone]}</p>{/if}
              <ul class="effects">
                {#each discEffects(disc.id) as line (line)}
                  <li>{line}</li>
                {/each}
              </ul>
              <button
                type="button"
                class="btn primary"
                disabled={character.money < price}
                onclick={() => onBuy(disc.id)}
              >
                {character.money >= price ? `Buy $${price}` : `$${price} (short by $${price - character.money})`}
                {#if copies > 0}<small>· you have {copies}</small>{/if}
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/each}

    {#if message}<p class="bad" role="alert">{message}</p>{/if}
    <p class="muted note">
      The flight numbers are a rough guide and never change. Prices, weights and every theme are placeholders. Name tones (vice, virtue, science) do nothing yet: they wait for Faith,
      Composure and Intelligence.
    </p>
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

  .bag {
    margin: 0 0 0.8rem;
  }

  .brand {
    margin-bottom: 1.4rem;
  }

  header {
    display: flex;
    align-items: baseline;
    gap: 0.7rem;
  }

  h2 {
    margin: 0;
    font-family: var(--ui-font-display);
    font-size: 1.2rem;
  }

  .theme {
    font-size: 0.75rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--accent-ink);
    background: var(--accent);
    border-radius: var(--radius-sm);
    padding: 0.05rem 0.5rem;
  }

  .pun {
    font-size: 0.8rem;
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

  .numbers {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
    color: var(--ui-muted);
  }

  .slot {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ui-text);
    border: 1px solid var(--ui-border);
    border-radius: var(--radius-sm);
    padding: 0.05rem 0.4rem;
  }

  .tone {
    margin: 0;
    font-size: 0.8rem;
    font-style: italic;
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

  .flash {
    animation: flash 0.7s ease-out;
  }

  .note {
    margin-top: 1rem;
    font-size: 0.85rem;
  }

  @keyframes flash {
    from {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgb(201 179 106 / 0.45);
    }
  }
</style>
