<script lang="ts">
import { type HoleResult, resultLabel, totalScore } from '@dgrpg/career';
import { formatScore } from '@dgrpg/sim';

const { results }: { results: readonly HoleResult[] } = $props();
const total = $derived(totalScore(results));
</script>

<table>
  <thead>
    <tr><th>Hole</th><th>Par</th><th>Strokes</th><th></th></tr>
  </thead>
  <tbody>
    {#each results as result, index (result.holeId)}
      <tr>
        <td>{index + 1}</td>
        <td>{result.par}</td>
        <td>{result.strokes}</td>
        <td class:good={result.strokes < result.par} class:bad={result.strokes > result.par}>
          {result.pickedUp ? 'Picked up' : resultLabel(result)}
        </td>
      </tr>
    {/each}
  </tbody>
  <tfoot>
    <tr>
      <td>Total</td><td>{total.par}</td><td>{total.strokes}</td><td>{formatScore(total.relative)}</td>
    </tr>
  </tfoot>
</table>

<style>
  table {
    border-collapse: collapse;
    font-size: 0.9rem;
  }

  th,
  td {
    text-align: left;
    padding: 0.15rem 0.8rem 0.15rem 0;
  }

  th {
    color: var(--ui-muted);
    font-weight: 400;
  }

  tfoot td {
    border-top: 1px solid var(--ui-border);
    font-weight: 600;
  }

  .good {
    color: var(--ui-good);
  }

  .bad {
    color: var(--ui-bad);
  }
</style>
