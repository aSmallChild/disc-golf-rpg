<script lang="ts">
import { percent, series, summarise, type Tally } from '@dgrpg/career';
import { findSave } from '@dgrpg/save';
import { formatScore } from '@dgrpg/sim';
import { goBack } from './nav-store.svelte.ts';
import { profile } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';
import SeriesChart from './SeriesChart.svelte';

const { characterId }: { characterId: string } = $props();

const entry = $derived(findSave(profile.save, characterId));
const summary = $derived(entry ? summarise(entry.stats) : undefined);
const points = $derived(entry ? series(entry.stats) : []);

type View = 'all-time' | 'putting' | 'fairways';
let view = $state<View>('all-time');

const show = (tally: Tally): string => {
  const value = percent(tally);
  return value === undefined ? 'no data yet' : `${value}% (${tally.made} of ${tally.attempts})`;
};
</script>

<ScreenFrame title={entry ? `${entry.character.name}: stats` : 'Stats'} onBack={goBack}>
  {#if summary}
    <div class="tabs" role="tablist">
      <button type="button" role="tab" class="btn" aria-selected={view === 'all-time'} onclick={() => (view = 'all-time')}>All time</button>
      <button type="button" role="tab" class="btn" aria-selected={view === 'putting'} onclick={() => (view = 'putting')}>Putting over time</button>
      <button type="button" role="tab" class="btn" aria-selected={view === 'fairways'} onclick={() => (view = 'fairways')}>Fairways over time</button>
    </div>

    {#if view === 'all-time'}
      <section class="card">
        <h2>Sport</h2>
        <dl>
          <dt>Circle 1 putts</dt><dd>{show(summary.putts)}</dd>
          <dt>Fairway hits (tee shots)</dt><dd>{show(summary.fairways)}</dd>
          <dt>Rounds played</dt><dd>{summary.rounds}</dd>
          <dt>Best round</dt><dd>{summary.bestRelative === undefined ? 'no data yet' : formatScore(summary.bestRelative)}</dd>
        </dl>
      </section>
      <section class="card">
        <h2>Scores</h2>
        <dl>
          <dt>Aces</dt><dd>{summary.aces}</dd>
          <dt>Eagles or better</dt><dd>{summary.eagles}</dd>
          <dt>Birdies</dt><dd>{summary.birdies}</dd>
          <dt>Pars</dt><dd>{summary.pars}</dd>
          <dt>Bogeys</dt><dd>{summary.bogeys}</dd>
          <dt>Worse</dt><dd>{summary.worse}</dd>
          <dt>Picked up</dt><dd>{summary.pickedUp}</dd>
        </dl>
      </section>
      <p class="muted">
        Not tracked yet: circle 2 putts, luck versus skill, disc accounting and earnings. Each waits on an undecided rule.
      </p>
    {:else if view === 'putting'}
      <SeriesChart label="Circle 1 putts made" points={points.map((point) => ({ date: point.date, tally: point.putts }))} />
    {:else}
      <SeriesChart label="Fairway hits" points={points.map((point) => ({ date: point.date, tally: point.fairways }))} />
    {/if}
    <p class="muted">Days older than 7 days are condensed to a date.</p>
  {/if}
</ScreenFrame>

<style>
  .tabs {
    display: flex;
    gap: 0.4rem;
    margin-bottom: 1rem;
  }

  [aria-selected='true'] {
    border-color: var(--ui-text);
    background: var(--ui-active);
  }

  h2 {
    font-size: 1.05rem;
    margin: 0 0 0.4rem;
  }

  section {
    margin-bottom: 0.75rem;
  }

  dl {
    display: grid;
    grid-template-columns: 14rem 1fr;
    gap: 0.2rem 1rem;
    margin: 0;
  }

  dt {
    color: var(--ui-muted);
  }

  dd {
    margin: 0;
  }
</style>
