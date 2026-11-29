<script lang="ts">
import { percent, summarise } from '@dgrpg/career';
import { findSave } from '@dgrpg/save';

import { goBack, goTo } from './nav-store.svelte.ts';
import { profile } from './profile.svelte.ts';

import ScreenFrame from './ScreenFrame.svelte';
import { catalogue } from './sim-adapter.ts';

const { characterId }: { characterId: string } = $props();

const entry = $derived(findSave(profile.save, characterId));
const character = $derived(entry?.character);
const wearing = $derived(
  character
    ? Object.values(character.loadout).flatMap((id) => catalogue.filter((item) => item.id === id))
    : [],
);
const summary = $derived(entry ? summarise(entry.stats) : undefined);
const puttPercent = $derived(summary ? percent(summary.putts) : undefined);
const lastRound = $derived(entry?.stats.rounds.at(-1));
</script>

{#if character && entry}
  <ScreenFrame title={character.name} onBack={goBack}>
    <section class="card summary" aria-label="Summary">
      <p><span class="muted">Money</span> ${character.money}</p>
      <p><span class="muted">Skill points</span> {character.skillPoints} · {character.skills.length} skills learned</p>
      <p>
        <span class="muted">Wearing</span>
        {wearing.length > 0 ? wearing.map((item) => item.name).join(', ') : 'nothing'}
      </p>
      <p>
        <span class="muted">Last round</span>
        {#if lastRound}
          {lastRound.holes.reduce((sum, hole) => sum + hole.strokes, 0)} strokes on {lastRound.courseId}
        {:else}
          none yet
        {/if}
      </p>
      {#if summary}
        <p>
          <span class="muted">Record</span>
          {summary.rounds} rounds · {summary.birdies} birdies · putting
          {puttPercent === undefined ? 'no data yet' : `${puttPercent}%`}
        </p>
      {/if}
    </section>

    <nav aria-label="Character">
      {#if entry.game}
        <button type="button" class="btn" onclick={() => goTo({ kind: 'play', characterId, courseId: entry.game?.courseId ?? '', resume: true, secondLoadoutId: undefined })}>
          Resume round
        </button>
      {/if}
      <button type="button" class="btn" onclick={() => goTo({ kind: 'courses', characterId })}>Play a course</button>
      <button type="button" class="btn" onclick={() => goTo({ kind: 'skills', characterId })}>Skills</button>
      <button type="button" class="btn" onclick={() => goTo({ kind: 'inventory', characterId })}>Inventory</button>
      <button type="button" class="btn" onclick={() => goTo({ kind: 'shop', characterId })}>Shop</button>
      <button type="button" class="btn" onclick={() => goTo({ kind: 'stats', characterId })}>Stats</button>
      <button type="button" class="btn" onclick={() => goTo({ kind: 'career', characterId })}>Career</button>
    </nav>
  </ScreenFrame>
{:else}
  <ScreenFrame title="Character not found" onBack={goBack}>
    <p>That character is gone.</p>
  </ScreenFrame>
{/if}

<style>
  .summary p {
    margin: 0.2rem 0;
  }

  .summary .muted {
    display: inline-block;
    min-width: 7rem;
  }

  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 1rem;
  }
</style>
