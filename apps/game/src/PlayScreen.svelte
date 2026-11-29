<script lang="ts">
import { type Course, holeSize, type Vec2 } from '@dgrpg/course-format';
import type { RoundState } from '@dgrpg/sim';
import { onMount, untrack } from 'svelte';
import { availableCourses, loadCourse, watchCourses } from './course-loader.ts';
import HoleScreen from './HoleScreen.svelte';

const {
  initialCourseId,
  onExit,
}: {
  initialCourseId: string | undefined;
  onExit: () => void;
} = $props();

// The picker below can switch course, so the prop only seeds it.
let courseId = $state(untrack(() => initialCourseId) ?? availableCourses[0] ?? '');
let course = $state.raw<Course | undefined>(undefined);
let holeIndex = $state(0);
let loading = $state(true);
/** Why the last load failed. The previous good course stays on screen while this is shown. */
let errors = $state.raw<readonly string[]>(
  availableCourses.length === 0 ? ['No courses found in courses/.'] : [],
);
/** Handed to the next hole screen so a reload keeps the lie. */
let resume = $state.raw<RoundState | undefined>(undefined);

// Plain variables: nothing renders from these.
let lastRound: RoundState | undefined;
let latestLoad = 0;

const hole = $derived(course?.holes[holeIndex]);

const inside = (round: RoundState, [x, z]: Vec2) => {
  const [width, depth] = holeSize(round.hole);
  return x >= 0 && x <= width && z >= 0 && z <= depth;
};

/** Loads a course. `reload` keeps the current hole and lie, when the edited hole still has them. */
const open = async (id: string, reload: boolean) => {
  const ticket = ++latestLoad;
  loading = true;
  const result = await loadCourse(id);
  // An older, slower load must not overwrite a newer one.
  if (ticket !== latestLoad) return;
  loading = false;
  if (!result.ok) {
    errors = result.errors;
    return;
  }
  errors = [];
  const currentId = reload ? hole?.id : undefined;
  const index = Math.max(
    0,
    result.course.holes.findIndex((candidate) => candidate.id === currentId),
  );
  const next = result.course.holes[index];
  const previous = lastRound;
  resume =
    reload &&
    next &&
    previous &&
    previous.hole.id === next.id &&
    inside({ ...previous, hole: next }, previous.lie)
      ? { ...previous, hole: next }
      : undefined;
  course = result.course;
  holeIndex = index;
};

const chooseCourse = (id: string) => {
  courseId = id;
  lastRound = undefined;
  void open(id, false);
};

const chooseHole = (index: number) => {
  holeIndex = index;
  resume = undefined;
  lastRound = undefined;
};

onMount(() => {
  if (courseId) void open(courseId, false);
  return watchCourses(() => void open(courseId, true));
});
</script>

{#if course && hole}
  {#key hole}
    <HoleScreen
      courseName={course.name}
      {hole}
      {resume}
      onRound={(round) => {
        lastRound = round;
      }}
    />
  {/key}
{/if}

<aside class="menu">
  <button type="button" onclick={onExit}>← Menu</button>
  {#if availableCourses.length > 1}
    <label>
      Course
      <select value={courseId} onchange={(event) => chooseCourse(event.currentTarget.value)}>
        {#each availableCourses as id (id)}
          <option value={id}>{id}</option>
        {/each}
      </select>
    </label>
  {/if}
  {#if course && course.holes.length > 1}
    <div class="holes" role="group" aria-label="Hole">
      {#each course.holes as option, index (option.id)}
        <button type="button" class:active={index === holeIndex} onclick={() => chooseHole(index)}>
          {index + 1}
        </button>
      {/each}
    </div>
  {/if}
  {#if loading && !course}
    <p class="hint">Loading course…</p>
  {/if}
  {#if errors.length > 0}
    <div class="problems">
      <h2>Could not load “{courseId}”</h2>
      <ul>
        {#each errors as message (message)}
          <li>{message}</li>
        {/each}
      </ul>
      {#if course}
        <p class="hint">Still showing the last version that loaded. Fix the file and save.</p>
      {/if}
    </div>
  {/if}
</aside>

<style>
  .menu {
    position: absolute;
    left: 1rem;
    bottom: 1rem;
    max-width: 28rem;
    max-height: 40%;
    overflow-y: auto;
    padding: 0.5rem 0.75rem;
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
    border-radius: 4px;
  }

  .menu:empty {
    display: none;
  }

  label {
    display: block;
    font-size: 0.85rem;
    color: var(--ui-muted);
  }

  select,
  button {
    font: inherit;
    color: var(--ui-text);
    background: transparent;
    border: 1px solid var(--ui-border);
    padding: 0.2rem 0.6rem;
    cursor: pointer;
  }

  select {
    margin-left: 0.5rem;
    background: var(--ui-bg);
  }

  .holes {
    display: flex;
    gap: 0.25rem;
    margin-top: 0.5rem;
  }

  button.active {
    background: var(--ui-active);
    border-color: var(--ui-text);
  }

  .problems h2 {
    margin: 0 0 0.25rem;
    font-size: 1rem;
    color: var(--ui-bad);
  }

  .problems ul {
    margin: 0;
    padding-left: 1.2rem;
    font-size: 0.85rem;
  }

  .hint {
    margin: 0.25rem 0 0;
    font-size: 0.8rem;
    color: var(--ui-muted);
  }
</style>
