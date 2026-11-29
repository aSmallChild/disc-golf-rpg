<script lang="ts">
import ScreenFrame from './ScreenFrame.svelte';

type Entry = {
  readonly label: string;
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly run: () => void;
};

const { entries }: { entries: readonly Entry[] } = $props();

let navEl: HTMLElement | undefined = $state();

/** Arrow keys move focus between the enabled entries. Enter and Space use the native button. */
const onKey = (event: KeyboardEvent) => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const buttons = [...(navEl?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
  if (buttons.length === 0) return;
  event.preventDefault();
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const step = event.key === 'ArrowDown' ? 1 : -1;
  buttons[(at + step + buttons.length) % buttons.length]?.focus();
};
</script>

<svelte:window onkeydown={onKey} />

<ScreenFrame title="Disc Golf RPG" subtitle="Plan the shot. Roll the dice. Blame the tree.">
  <nav aria-label="Main menu" bind:this={navEl}>
    {#each entries as entry, index (entry.label)}
      <button type="button" disabled={entry.disabled} onclick={entry.run} style:--delay="{index * 45}ms">
        <span class="label">{entry.label}</span>
        {#if entry.hint}<small>{entry.hint}</small>{/if}
        <span class="arrow" aria-hidden="true">›</span>
      </button>
    {/each}
  </nav>
</ScreenFrame>

<style>
  nav {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-width: 28rem;
  }

  button {
    font: inherit;
    text-align: left;
    color: var(--ui-text);
    background: var(--surface);
    border: 1px solid var(--ui-border);
    border-left: 4px solid var(--accent);
    border-radius: var(--radius);
    box-shadow: var(--shadow);
    padding: 0.8rem 1rem;
    cursor: pointer;
    display: flex;
    align-items: baseline;
    gap: 1rem;
    animation: slide-in 0.28s ease-out both;
    animation-delay: var(--delay);
    transition:
      background 0.12s,
      transform 0.12s;
  }

  .label {
    font-family: var(--ui-font-display);
    font-size: 1.1rem;
    font-weight: 600;
  }

  small {
    flex: 1;
    color: var(--ui-muted);
    text-align: right;
  }

  .arrow {
    color: var(--accent);
    font-size: 1.3rem;
    line-height: 1;
    opacity: 0;
    transition:
      opacity 0.12s,
      transform 0.12s;
  }

  button:hover:not(:disabled),
  button:focus-visible {
    background: var(--surface-hover);
    transform: translateX(4px);
  }

  button:hover:not(:disabled) .arrow,
  button:focus-visible .arrow {
    opacity: 1;
    transform: translateX(2px);
  }

  button:disabled {
    color: var(--ui-muted);
    border-left-color: var(--ui-border);
    cursor: default;
    opacity: 0.55;
    box-shadow: none;
  }

  @keyframes slide-in {
    from {
      opacity: 0;
      transform: translateX(-10px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
</style>
