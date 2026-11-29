<script lang="ts">
import type { Course } from '@dgrpg/course-format';
import { onMount } from 'svelte';
import { availableCourses, loadCourse } from './course-loader.ts';
import ScreenFrame from './ScreenFrame.svelte';

const {
  onBack,
  onPlay,
  lastCourseId,
  loadouts,
}: {
  onBack: () => void;
  onPlay: (courseId: string, secondLoadoutId: string | undefined) => void;
  /** Stored loadouts the character can bring as a second, toggleable one. */
  loadouts: readonly { readonly id: string; readonly name: string }[];
  lastCourseId: string | undefined;
} = $props();

type Entry =
  | { readonly id: string; readonly course: Course }
  | { readonly id: string; readonly errors: readonly string[] }
  | { readonly id: string };

let second = $state('');
let entries = $state.raw<readonly Entry[]>(availableCourses.map((id) => ({ id })));

const lengthOf = (course: Course): number =>
  Math.round(
    course.holes.reduce(
      (sum, hole) => sum + Math.hypot(hole.tee[0] - hole.basket[0], hole.tee[1] - hole.basket[1]),
      0,
    ),
  );

onMount(() => {
  let alive = true;
  void Promise.all(
    availableCourses.map(async (id): Promise<Entry> => {
      const result = await loadCourse(id);
      return result.ok ? { id, course: result.course } : { id, errors: result.errors };
    }),
  ).then((loaded) => {
    if (alive) entries = loaded;
  });
  return () => {
    alive = false;
  };
});
</script>

<ScreenFrame title="Choose a course" {onBack}>
  {#if loadouts.length > 0}
    <label class="second">
      Second loadout to bring
      <select bind:value={second}>
        <option value="">None</option>
        {#each loadouts as loadout (loadout.id)}<option value={loadout.id}>{loadout.name}</option>{/each}
      </select>
    </label>
    <p class="muted">Switch between your worn gear and this loadout during the round. Between holes you can change gear, from what you brought.</p>
  {/if}
  {#if availableCourses.length === 0}
    <p class="bad">No courses found in courses/.</p>
  {/if}
  <ul>
    {#each entries as entry (entry.id)}
      <li class="card">
        {#if 'course' in entry}
          <div>
            <strong>{entry.course.name}</strong>
            {#if entry.id === lastCourseId}<span class="muted"> · last played</span>{/if}
            <p class="muted">
              {entry.course.holes.length} holes · par {entry.course.holes.reduce((sum, hole) => sum + hole.par, 0)} ·
              {lengthOf(entry.course)} m
            </p>
          </div>
          <button type="button" class="btn" onclick={() => onPlay(entry.id, second || undefined)}>Play</button>
        {:else if 'errors' in entry}
          <div>
            <strong>{entry.id}</strong>
            <p class="bad">{entry.errors.join(' ')}</p>
          </div>
        {:else}
          <span class="muted">Loading {entry.id}…</span>
        {/if}
      </li>
    {/each}
  </ul>
</ScreenFrame>

<style>
  ul {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }

  p {
    margin: 0.2rem 0 0;
  }

  .second {
    display: block;
    margin-bottom: 0.4rem;
  }

  select {
    font: inherit;
    margin-left: 0.5rem;
    color: var(--ui-text);
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
    padding: 0.2rem 0.4rem;
  }
</style>
