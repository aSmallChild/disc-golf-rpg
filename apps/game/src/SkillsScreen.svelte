<script lang="ts">
import { findSave, updateCharacterOf } from '@dgrpg/save';
import { goBack } from './nav-store.svelte.ts';
import { profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import { buySkill, canBuySkill, type SkillNode, skillTree } from './sim-adapter.ts';
import { skillColumns } from './skill-layout.ts';

const { characterId }: { characterId: string } = $props();

const character = $derived(findSave(profile.save, characterId)?.character);
const columns = $derived(skillColumns(skillTree));
const nodeOf = (id: string): SkillNode | undefined => skillTree.find((node) => node.id === id);

type State =
  | { readonly kind: 'owned' }
  | { readonly kind: 'buyable' }
  | { readonly kind: 'locked'; readonly why: string };

const stateOf = (id: string): State => {
  if (!character) return { kind: 'locked', why: 'No character.' };
  if (character.skills.includes(id)) return { kind: 'owned' };
  const check = canBuySkill(character, id);
  return check === true ? { kind: 'buyable' } : { kind: 'locked', why: check.why };
};

let message = $state<string | undefined>(undefined);

const buy = (id: string) => {
  if (!character) return;
  const result = buySkill(character, id);
  if ('allowed' in result) {
    message = result.why;
    return;
  }
  message = undefined;
  updateSave((save) => updateCharacterOf(save, characterId, () => result));
};
</script>

<ScreenFrame title="Skills" onBack={goBack}>
  {#if character}
    <p class="points"><strong>{character.skillPoints}</strong> skill points</p>
    <div class="tree">
      {#each columns as column, index (index)}
        <div class="column">
          {#each column as id (id)}
            {@const node = nodeOf(id)}
            {@const state = stateOf(id)}
            {#if node}
              <button
                type="button"
                class="node card"
                class:owned={state.kind === 'owned'}
                class:buyable={state.kind === 'buyable'}
                class:locked={state.kind === 'locked'}
                aria-disabled={state.kind !== 'buyable'}
                title={state.kind === 'locked' ? state.why : node.description}
                onclick={() => state.kind === 'buyable' && buy(id)}
              >
                <strong>{node.name}</strong>
                <span class="muted">{node.kind === 'unlock' ? 'Unlock' : 'Chance'} · {node.cost} pt</span>
                <span class="desc">{node.description}</span>
                {#if state.kind === 'owned'}<span class="good">Learned</span>{/if}
                {#if state.kind === 'locked'}<span class="muted">{state.why}</span>{/if}
                {#if state.kind === 'buyable'}<span class="good">Click to learn</span>{/if}
              </button>
            {/if}
          {/each}
        </div>
      {/each}
    </div>
    {#if message}<p class="bad">{message}</p>{/if}
    <p class="muted">Skill points and costs are placeholders until the skill tree is reviewed.</p>
  {/if}
</ScreenFrame>

<style>
  .tree {
    display: flex;
    gap: 1rem;
    align-items: flex-start;
  }

  .column {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    width: 14rem;
  }

  .node {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    text-align: left;
    font: inherit;
    color: var(--ui-text);
    cursor: pointer;
  }

  .node.locked {
    opacity: 0.6;
    cursor: default;
  }

  .node.owned {
    border-color: var(--ui-good);
    cursor: default;
  }

  .node.buyable:hover,
  .node:focus-visible {
    border-color: var(--ui-text);
    outline: none;
  }

  .desc {
    font-size: 0.85rem;
  }

  .points {
    font-size: 1.1rem;
  }
</style>
