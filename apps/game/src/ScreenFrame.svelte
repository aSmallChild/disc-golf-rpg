<script lang="ts">
import type { Snippet } from 'svelte';

const {
  title,
  subtitle,
  onBack,
  aside,
  children,
}: {
  title: string;
  subtitle?: string | undefined;
  /** Omit on the root screen. */
  onBack?: (() => void) | undefined;
  /** Right side of the header (money, status chips). */
  aside?: Snippet | undefined;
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
      <button type="button" class="back" onclick={onBack} aria-label="Back">←</button>
    {/if}
    <div class="titles">
      <h1>{title}</h1>
      {#if subtitle}<p class="subtitle">{subtitle}</p>{/if}
    </div>
    {#if aside}<div class="aside">{@render aside()}</div>{/if}
  </header>
  <div class="content">{@render children()}</div>
</main>

<style>
  /* Dusk-fairway backdrop: two soft lights over a deep green-grey, plus faint contour lines. */
  .frame {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 1.5rem 2rem 2rem;
    overflow-y: auto;
    background:
      radial-gradient(ellipse 60% 40% at 15% 0%, rgb(143 168 106 / 0.16), transparent 70%),
      radial-gradient(ellipse 50% 40% at 95% 100%, rgb(201 179 106 / 0.1), transparent 70%),
      repeating-radial-gradient(circle at 80% 120%, transparent 0 46px, rgb(230 226 214 / 0.035) 46px 48px),
      linear-gradient(180deg, var(--menu-bg-lift), var(--menu-bg-deep));
  }

  header {
    display: flex;
    align-items: center;
    gap: 1rem;
    width: 100%;
    max-width: 56rem;
    margin-bottom: 1.25rem;
    padding-bottom: 0.9rem;
    border-bottom: 1px solid rgb(230 226 214 / 0.14);
  }

  .titles {
    flex: 1;
    min-width: 0;
  }

  h1 {
    margin: 0;
    font-family: var(--ui-font-display);
    font-size: 1.7rem;
    font-weight: 700;
    letter-spacing: 0.01em;
  }

  .subtitle {
    margin: 0.15rem 0 0;
    color: var(--ui-muted);
    font-size: 0.9rem;
  }

  .aside {
    flex: none;
  }

  .content {
    width: 100%;
    max-width: 56rem;
    animation: rise 0.22s ease-out;
  }

  .back {
    flex: none;
    width: 2.2rem;
    height: 2.2rem;
    font: inherit;
    font-size: 1.1rem;
    color: var(--ui-text);
    background: var(--surface);
    border: 1px solid var(--ui-border);
    border-radius: 50%;
    cursor: pointer;
    transition: background 0.12s;
  }

  .back:hover {
    background: var(--surface-hover);
  }

  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(6px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
</style>
