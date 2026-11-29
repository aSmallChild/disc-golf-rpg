<script lang="ts">
import type { Snippet } from 'svelte';

const {
  title,
  onBack,
  children,
}: {
  title: string;
  /** Omit on the root screen. */
  onBack?: (() => void) | undefined;
  children: Snippet;
} = $props();

const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && onBack) onBack();
};
</script>

<svelte:window onkeydown={onKey} />

<main class="frame">
  <header>
    {#if onBack}
      <button type="button" class="back" onclick={onBack}>← Back</button>
    {/if}
    <h1>{title}</h1>
  </header>
  <div class="content">{@render children()}</div>
</main>

<style>
  .frame {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    padding: 1.5rem 2rem;
    background: var(--menu-bg);
    overflow-y: auto;
  }

  header {
    display: flex;
    align-items: baseline;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  h1 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 600;
  }

  .content {
    max-width: 56rem;
    width: 100%;
  }

  .back {
    font: inherit;
    color: var(--ui-text);
    background: transparent;
    border: 1px solid var(--ui-border);
    padding: 0.2rem 0.7rem;
    cursor: pointer;
  }

  .back:focus-visible {
    outline: 2px solid var(--ui-focus);
  }
</style>
