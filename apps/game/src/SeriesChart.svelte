<script lang="ts">
import { percent, type Tally } from '@dgrpg/career';

const {
  label,
  points,
}: {
  label: string;
  points: readonly { readonly date: string; readonly tally: Tally }[];
} = $props();

const width = 560;
const height = 180;
const pad = 28;

const usable = $derived(points.filter((point) => point.tally.attempts > 0));
const x = (index: number) =>
  usable.length <= 1 ? width / 2 : pad + (index * (width - pad * 2)) / (usable.length - 1);
const y = (value: number) => height - pad - (value / 100) * (height - pad * 2);
const path = $derived(
  usable
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index)},${y(percent(point.tally) ?? 0)}`)
    .join(' '),
);
</script>

<figure>
  <figcaption>{label} per day</figcaption>
  {#if usable.length === 0}
    <p class="muted">No data yet. Play a round.</p>
  {:else}
    <svg viewBox="0 0 {width} {height}" role="img" aria-label={label}>
      <line x1={pad} y1={y(0)} x2={width - pad} y2={y(0)} class="axis" />
      <line x1={pad} y1={y(100)} x2={width - pad} y2={y(100)} class="axis" />
      <text x="2" y={y(100) + 4}>100%</text>
      <text x="2" y={y(0) + 4}>0%</text>
      <path d={path} class="line" />
      {#each usable as point, index (point.date)}
        <circle cx={x(index)} cy={y(percent(point.tally) ?? 0)} r="4" class="dot">
          <title>{point.date}: {percent(point.tally)}% ({point.tally.made} of {point.tally.attempts})</title>
        </circle>
        {#if index === 0 || index === usable.length - 1}
          <text x={x(index)} y={height - 6} text-anchor="middle">{point.date}</text>
        {/if}
      {/each}
    </svg>
  {/if}
</figure>

<style>
  figure {
    margin: 0;
  }

  figcaption {
    margin-bottom: 0.4rem;
  }

  svg {
    width: 100%;
    max-width: 560px;
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
  }

  text {
    fill: var(--ui-muted);
    font-size: 10px;
  }

  .axis {
    stroke: var(--ui-border);
  }

  .line {
    fill: none;
    stroke: var(--ui-good);
    stroke-width: 2;
  }

  .dot {
    fill: var(--ui-text);
  }
</style>
