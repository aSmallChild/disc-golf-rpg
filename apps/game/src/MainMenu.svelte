<script lang="ts">
import ScreenFrame from './ScreenFrame.svelte';

type Entry = {
  readonly label: string;
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly run: () => void;
};

const { entries }: { entries: readonly Entry[] } = $props();
</script>

<ScreenFrame title="Disc Golf RPG">
  <nav aria-label="Main menu">
    {#each entries as entry (entry.label)}
      <button type="button" disabled={entry.disabled} onclick={entry.run}>
        <span>{entry.label}</span>
        {#if entry.hint}<small>{entry.hint}</small>{/if}
      </button>
    {/each}
  </nav>
</ScreenFrame>

<style>
  nav {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    max-width: 22rem;
  }

  button {
    font: inherit;
    text-align: left;
    color: var(--ui-text);
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
    padding: 0.7rem 1rem;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    gap: 1rem;
  }

  button:hover:not(:disabled),
  button:focus-visible {
    background: var(--ui-active);
    border-color: var(--ui-text);
    outline: none;
  }

  button:disabled {
    color: var(--ui-muted);
    cursor: default;
    opacity: 0.6;
  }

  small {
    color: var(--ui-muted);
  }
</style>
