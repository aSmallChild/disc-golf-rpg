<script lang="ts">
import type { Course } from '@dgrpg/course-format';
import { onMount } from 'svelte';
import { availableCourses, loadCourse } from './course-loader.ts';
import ScreenFrame from './ScreenFrame.svelte';

const {
  onBack,
  onPlay,
  lastCourseId,
}: {
  onBack: () => void;
  onPlay: (courseId: string) => void;
  lastCourseId: string | undefined;
} = $props();

type Entry =
  | { readonly id: string; readonly course: Course }
  | { readonly id: string; readonly errors: readonly string[] }
  | { readonly id: string };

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
          <button type="button" class="btn" onclick={() => onPlay(entry.id)}>Play</button>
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
</style>
