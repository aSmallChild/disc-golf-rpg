<script lang="ts">
import {
  applyPayout,
  type Career,
  divisionById,
  endSeason,
  enterEvent,
  finishEvent,
  isDenied,
  type LeaderboardRow,
  nextEvent,
  playerRelative,
  roundsLeft,
  seasonEvents,
  seasonOver,
  startCareer,
} from '@dgrpg/career';
import { findSave, updateEntry } from '@dgrpg/save';
import { formatScore } from '@dgrpg/sim';
import { availableCourses } from './course-loader.ts';
import { goBack, goTo } from './nav-store.svelte.ts';
import { profile, updateSave } from './profile.svelte.ts';
import ScreenFrame from './ScreenFrame.svelte';

const { characterId }: { characterId: string } = $props();

const entry = $derived(findSave(profile.save, characterId));
const character = $derived(entry?.character);
const career = $derived(entry?.career);
const division = $derived(career ? divisionById(career.divisionId) : undefined);
const event = $derived(career ? nextEvent(career) : undefined);

let message = $state<string | undefined>(undefined);
/** The leaderboard of the event just finished. Not saved: only the placing is. */
let board = $state.raw<readonly LeaderboardRow[] | undefined>(undefined);

const change = (next: Career, money?: number) =>
  updateSave((save) =>
    updateEntry(save, characterId, (e) => ({
      ...e,
      career: next,
      character: money === undefined ? e.character : { ...e.character, money },
    })),
  );

/** The clock is read here, at the edge, only to pick a career seed. */
const begin = () => change(startCareer(characterId, Date.now() >>> 0));

const enter = () => {
  if (!career || !character) return;
  const result = enterEvent(career, character);
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  board = undefined;
  change(result.career, result.character.money);
};

const finish = () => {
  if (!career || !character) return;
  const result = finishEvent(career, character.name);
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  board = result.board;
  change(result.career, applyPayout(character, result.payout).money);
};

const nextSeason = () => {
  if (!career) return;
  const result = endSeason(career);
  if (isDenied(result)) {
    message = result.why;
    return;
  }
  message = undefined;
  board = undefined;
  change(result);
};

const playRound = () => {
  if (!event) return;
  const courseId = availableCourses[event.courseSlot % Math.max(1, availableCourses.length)] ?? '';
  goTo({ kind: 'event-round', characterId, courseId });
};
</script>

<ScreenFrame title="Career" onBack={goBack}>
  <p class="muted">
    Prototype: bots are simulated from a score model, not played out. Divisions, fees and prizes are placeholders.
  </p>
  {#if !career || !division}
    <p>Start a career to enter events, win prize money and move up divisions.</p>
    <button type="button" class="btn" onclick={begin}>Start a career</button>
  {:else}
    <section class="card">
      <h2>{division.name} · season {career.seasonIndex + 1}</h2>
      <p>
        Season points {career.seasonPoints}
        {#if division.promoteAt !== undefined}
          <span class="muted"> (promotion at {division.promoteAt})</span>
        {/if}
        · Money ${character?.money ?? 0}
      </p>
    </section>

    <ol class="events">
      {#each seasonEvents(career.divisionId) as item (item.index)}
        {@const result = career.results.find((r) => r.seasonIndex === career.seasonIndex && r.eventIndex === item.index)}
        <li class="card" class:current={event?.index === item.index}>
          <span>{item.name} <span class="muted">· {item.rounds} rounds</span></span>
          {#if result}
            <span class="good">{result.place} of {result.fieldSize} · ${result.payout} · {result.points} pts</span>
          {:else if event?.index === item.index}
            <span class="muted">Next</span>
          {/if}
        </li>
      {/each}
    </ol>

    {#if event}
      {#if !career.entered}
        <button type="button" class="btn" onclick={enter}>Enter {event.name} (${division.entryFee})</button>
      {:else if roundsLeft(career) > 0}
        <p>
          Round {career.roundScores.length + 1} of {event.rounds}
          {#if career.roundScores.length > 0}
            · so far {formatScore(playerRelative(career))}
          {/if}
        </p>
        <button type="button" class="btn" onclick={playRound}>Play round</button>
      {:else}
        <p>All rounds played: {formatScore(playerRelative(career))}.</p>
        <button type="button" class="btn" onclick={finish}>Finish event</button>
      {/if}
    {:else if seasonOver(career)}
      <p>Season complete.</p>
      <button type="button" class="btn" onclick={nextSeason}>Start next season</button>
    {/if}

    {#if board}
      <h2>Leaderboard</h2>
      <table>
        <tbody>
          {#each board as row, index (index)}
            <tr class:me={row.isPlayer}>
              <td>{index + 1}</td><td>{row.name}</td><td>{formatScore(row.relative)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
    {#if message}<p class="bad">{message}</p>{/if}
  {/if}
</ScreenFrame>

<style>
  h2 {
    font-size: 1.05rem;
    margin: 0 0 0.3rem;
  }

  .events {
    list-style: none;
    padding: 0;
    margin: 0.75rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .events li {
    display: flex;
    justify-content: space-between;
  }

  .current {
    border-color: var(--ui-text);
  }

  table {
    border-collapse: collapse;
    margin-top: 0.4rem;
  }

  td {
    padding: 0.1rem 1rem 0.1rem 0;
  }

  .me {
    color: var(--ui-good);
    font-weight: 600;
  }
</style>
