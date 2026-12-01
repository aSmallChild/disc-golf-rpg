<script lang="ts">
import {
  advanceHole,
  type GameProgress,
  type GameState,
  holeIsOver,
  kitLoadout,
  type RoundKit,
  restoreGame,
  startGame,
  toggleKit,
  toProgress,
  totalScore,
  wearInKit,
  withComposure,
  withConditions,
  withPlayer,
  withRound,
} from '@dgrpg/career';
import type { Course } from '@dgrpg/course-format';
import { formatScore, type ItemSlot, type Loadout, type Player, type RoundState } from '@dgrpg/sim';
import { onMount, untrack } from 'svelte';
import CheatPanel from './CheatPanel.svelte';
import { cheatMode } from './cheat-mode.svelte.ts';
import { availableCourses, loadCourse, watchCourses } from './course-loader.ts';
import HoleScreen from './HoleScreen.svelte';
import KitPanel from './KitPanel.svelte';
import Scorecard from './Scorecard.svelte';
import ScreenFrame from './ScreenFrame.svelte';
import {
  type Character,
  type Conditions,
  catalogue,
  playerFromCharacter,
  testerCharacter,
} from './sim-adapter.ts';

const {
  initialCourseId,
  player,
  resume,
  onExit,
  onProgress,
  onFinished,
  onShot,
  eventMode = false,
  kit: initialKit,
  playerFor,
  character: baseCharacter,
}: {
  initialCourseId: string | undefined;
  player: Player;
  /** A saved round to pick up, when its course still fits. */
  resume?: GameProgress | undefined;
  onExit: () => void;
  /** Called whenever the game changes, for autosave. */
  onProgress?: (game: GameState) => void;
  /** Called once when the last hole is done. */
  onFinished?: (game: GameState) => void;
  /** After each throw, for stats. */
  onShot?: ((before: RoundState, after: RoundState) => void) | undefined;
  /** A career event round: no restart, and the exit goes back to the career screen. */
  eventMode?: boolean;
  /** Gear brought onto the course. Without it the round has no gear controls. */
  kit?: RoundKit | undefined;
  /** Builds the sim player for a worn loadout. */
  playerFor?: ((loadout: Loadout) => Player) | undefined;
  /** The character playing, as the starting point for the cheat panel. Quick rounds have none. */
  character?: Character | undefined;
} = $props();

// The picker can switch course, so the prop only seeds it.
let courseId = $state(untrack(() => initialCourseId) ?? availableCourses[0] ?? '');
let game = $state.raw<GameState | undefined>(undefined);
let loading = $state(true);
/** Why the last load failed. The previous good course stays on screen while this is shown. */
let errors = $state.raw<readonly string[]>(
  availableCourses.length === 0 ? ['No courses found in courses/.'] : [],
);
let showCard = $state(false);
let kit = $state.raw<RoundKit | undefined>(untrack(() => initialKit));
/** Bumped on a gear change so the hole screen picks up the new player. */
let gearVersion = $state(0);
let notice = $state<string | undefined>(undefined);
let resumeOnce = untrack(() => resume);

let latestLoad = 0;

/** What the cheat panel edits. It starts from the real character, or the tester for a quick round. */
let cheatCharacter = $state.raw<Character>(untrack(() => baseCharacter) ?? testerCharacter);

const cheatCharacterChanged = (next: Character) => {
  cheatCharacter = next;
  if (game) game = withPlayer(game, playerFromCharacter(next));
};

const cheatComposureChanged = (next: number) => {
  if (game) game = withComposure(game, next);
};

const cheatConditionsChanged = (next: Conditions) => {
  if (game) game = withConditions(game, next);
};

/** The one place the clock is read: a fresh seed per game. */
const freshSeed = () => Date.now() >>> 0;

const begin = (course: Course): GameState => startGame(course, player, freshSeed());

/** Loads a course. `reload` keeps the hole, lie and rng when the edited hole still has them. */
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
  const previous = game;
  const saved = resumeOnce;
  resumeOnce = undefined;
  const restored = reload && previous ? restoreGame(result.course, toProgress(previous)) : undefined;
  const fromSave = saved ? restoreGame(result.course, saved) : undefined;
  if (saved && !fromSave)
    notice = 'The course changed, so the saved round was dropped. Your character is kept.';
  game = restored ?? fromSave ?? begin(result.course);
  if (!restored) onProgress?.(game);
};

const chooseCourse = (id: string) => {
  courseId = id;
  game = undefined;
  void open(id, false);
};

const restart = () => {
  if (game) game = begin(game.course);
  showCard = false;
};

const applyKit = (next: RoundKit) => {
  kit = next;
  if (game && playerFor) game = withPlayer(game, playerFor(kitLoadout(next)));
  gearVersion += 1;
};

const wear = (slot: ItemSlot, itemId: string | undefined) => {
  if (!kit) return;
  const slotOf = (id: string) => catalogue.find((item) => item.id === id)?.slot;
  const result = wearInKit(kit, slot, itemId, slotOf);
  if ('allowed' in result) notice = result.why;
  else applyKit(result);
};

const next = () => {
  if (!game) return;
  const advanced = advanceHole(game);
  game = advanced;
  onProgress?.(advanced);
  if (advanced.status === 'finished') onFinished?.(advanced);
};

onMount(() => {
  if (courseId) void open(courseId, false);
  return watchCourses(() => void open(courseId, true));
});

const current = $derived(game);
const finished = $derived(current?.status === 'finished');
const lastHole = $derived(current ? current.holeIndex === current.course.holes.length - 1 : false);
const total = $derived(current ? totalScore(current.scorecard) : undefined);
</script>

{#if current && !finished}
  {#key current.course}
    {#key `${current.holeIndex}:${gearVersion}`}
      <HoleScreen
        courseName={current.course.name}
        holeNumber={current.holeIndex + 1}
        holeCount={current.course.holes.length}
        hole={current.round.hole}
        initial={current.round}
        nextLabel={lastHole ? 'Finish round' : 'Next hole'}
        {onShot}
        onNext={next}
        onRound={(round) => {
          if (!game) return;
          game = withRound(game, round);
          onProgress?.(game);
        }}
      />
    {/key}
  {/key}
{/if}

{#if current && finished && total}
  <ScreenFrame title={`${current.course.name}: round complete`} onBack={onExit}>
    <p class="final">
      {total.strokes} strokes on par {total.par}: <strong>{formatScore(total.relative)}</strong>
    </p>
    <Scorecard results={current.scorecard} />
    <div class="actions">
      {#if !eventMode}<button type="button" onclick={restart}>Play again</button>{/if}
      <button type="button" onclick={onExit}>{eventMode ? 'Back to career' : 'Menu'}</button>
    </div>
  </ScreenFrame>
{:else}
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
    {#if current && current.scorecard.length > 0}
      <button type="button" onclick={() => (showCard = !showCard)}>
        Scorecard {formatScore(total?.relative ?? 0)}
      </button>
      {#if showCard}<Scorecard results={current.scorecard} />{/if}
    {/if}
    {#if kit}
      <KitPanel {kit} canEdit={current ? holeIsOver(current) : false} onToggle={() => kit && applyKit(toggleKit(kit))} onWear={wear} />
    {/if}
    {#if notice}<p class="hint">{notice}</p>{/if}
    {#if cheatMode.on && current}
      <CheatPanel
        character={cheatCharacter}
        conditions={current.round.conditions}
        onCharacter={cheatCharacterChanged}
        composure={current.round.composure}
        onComposure={cheatComposureChanged}
        onConditions={cheatConditionsChanged}
      />
    {/if}
    {#if loading && !current}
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
        {#if current}
          <p class="hint">Still showing the last version that loaded. Fix the file and save.</p>
        {/if}
      </div>
    {/if}
  </aside>
{/if}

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

  .final {
    font-size: 1.1rem;
  }

  .actions {
    display: flex;
    gap: 0.5rem;
    margin-top: 1rem;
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
