<script lang="ts">
import { strokeCap } from '@dgrpg/career';
import { type Hole, regionAt, regionCentre, type Vec2 } from '@dgrpg/course-format';
import type { CameraViewName } from '@dgrpg/renderer';
import {
  type Action,
  apCostsOf,
  apply,
  type BasketZone,
  basketZoneBlurb,
  basketZoneContact,
  basketZoneLabel,
  basketZones,
  canPrep,
  checkAction,
  composureBand,
  describeConditionsAt,
  describeDistance,
  discEffects,
  distanceToBasket,
  heldDisc,
  holeResultLabel,
  lineBulge,
  lineLabels,
  type PrepId,
  perceptionWith,
  preps,
  previewChance,
  previewClock,
  previewDiscBow,
  previewLanding,
  previewReasons,
  previewWindBow,
  type RoundState,
  type ShotHeight,
  shotHeightLabels,
  shotHeights,
  shotKind,
  stabilityWord,
  type ThrowEvent,
  type ThrowLine,
  type ThrowType,
  throwLines,
  throwTypeLabels,
  throwTypes,
  totalAp,
} from '@dgrpg/sim';
import { untrack } from 'svelte';
import { fade, fly } from 'svelte/transition';
import GameCanvas from './GameCanvas.svelte';
import Reasons from './Reasons.svelte';

const {
  courseName,
  holeNumber,
  holeCount,
  hole,
  initial,
  onRound,
  onShot,
  onNext,
  nextLabel,
}: {
  courseName: string;
  holeNumber: number;
  holeCount: number;
  hole: Hole;
  /** The round to show: a fresh hole, or one carried over from before a course reload. */
  initial: RoundState;
  onRound: (round: RoundState) => void;
  /** After a throw's playback: the round before and after, for stats. */
  onShot?: ((before: RoundState, after: RoundState) => void) | undefined;
  /** Moves on once the hole is over. */
  onNext: () => void;
  nextLabel: string;
} = $props();

const views: readonly { readonly name: CameraViewName; readonly label: string }[] = [
  { name: 'overview', label: 'Overview' },
  { name: 'lie', label: 'Disc' },
  { name: 'basket', label: 'Basket' },
];

type Mode = 'standard' | 'planned';
type PuttChoice = BasketZone | 'standard';
type Screen = { readonly x: number; readonly y: number };

let canvas: GameCanvas | undefined = $state();
// The parent owns the game and remounts this screen per hole, so the prop only seeds the round.
let round = $state.raw(untrack(() => initial));
const player = $derived(round.player);
let mode = $state<Mode>('standard');
let line = $state<ThrowLine>('straight');
let throwType = $state<ThrowType>('backhand');
let height = $state<ShotHeight>('normal');
/** Standard Shot target. */
let target = $state.raw<Vec2 | undefined>(undefined);
/** Planned Shot choice: a region and the clicked point inside it. */
let planned = $state.raw<{ readonly regionId: string; readonly target: Vec2 } | undefined>(undefined);
let puttChoice = $state<PuttChoice>('standard');
let hoveredPutt = $state<PuttChoice | undefined>(undefined);
let hover = $state.raw<{ readonly point: Vec2; readonly screen: Screen } | undefined>(undefined);
let lastEvents = $state.raw<readonly ThrowEvent[]>([]);
let throwing = $state(false);

const kind = $derived(shotKind(round));
const playing = $derived(round.status === 'playing' && !throwing);
const planning = $derived(mode === 'planned' && kind === 'throw');
const distanceTo = (point: Vec2) => Math.round(Math.hypot(point[0] - round.lie[0], point[1] - round.lie[1]));

/** e.g. "Backhand hyzer, low ceiling". */
const shapeLabel = $derived(
  `${throwTypeLabels[throwType]} ${lineLabels[line].toLowerCase()}${height === 'low' ? ', low ceiling' : ''}`,
);

const puttAction = (choice: PuttChoice): Action =>
  choice === 'standard'
    ? { type: 'standard-shot', target: hole.basket }
    : { type: 'planned-putt', zone: choice };
const plannedAt = (regionId: string, point: Vec2, shape: ThrowLine = line): Action => ({
  type: 'planned-shot',
  regionId,
  target: point,
  line: shape,
  throwType,
  height,
});

const action = $derived.by((): Action | undefined => {
  if (kind === 'putt') return puttAction(puttChoice);
  if (mode === 'planned') return planned && plannedAt(planned.regionId, planned.target);
  return target && { type: 'standard-shot', target };
});
const chance = $derived(action ? previewChance(round, action) : undefined);
const clock = $derived(action ? previewClock(round, action) : undefined);
/** The circle the throw may land in, drawn once the rangefinder has been used. */
const landing = $derived(action ? previewLanding(round, action) : undefined);
/** Distances are a guess until a Range find. */
const said = (metres: number) => describeDistance(metres, round.player, round.prep);
/** What each kind of shot would cost, for the buttons. Costs do not depend on the aim. */
const standardAp = $derived(totalAp(apCostsOf({ type: 'standard-shot', target: round.lie }, kind)));
const plannedAp = $derived(
  totalAp(
    apCostsOf(
      kind === 'putt'
        ? { type: 'planned-putt', zone: 'centre-chains' }
        : {
            type: 'planned-shot',
            regionId: '',
            target: round.lie,
            line: 'straight',
            throwType: 'backhand',
            height: 'normal',
          },
      kind,
    ),
  ),
);
const apOf = (choice: PuttChoice) =>
  totalAp(
    apCostsOf(
      choice === 'standard'
        ? { type: 'standard-shot', target: round.lie }
        : { type: 'planned-putt', zone: choice },
      'putt',
    ),
  );
const aimPoint = $derived(
  kind === 'putt' ? hole.basket : action?.type === 'standard-shot' ? target : planned?.target,
);
/** Planned Shots preview their line's curve; Standard Shots are drawn straight. */
const aimFade = $derived(
  (planning && planned ? lineBulge(line, throwType) * distanceTo(planned.target) : 0) +
    // The disc in hand bows the line on its own: overstable fades, understable turns over.
    (action ? previewDiscBow(round, action) : 0) +
    // A wind read bows the line into the crosswind for whatever shot is picked.
    (action ? previewWindBow(round, action) : 0),
);

/** Regions the player can't plan into from here, judged at each region's centre. */
const locked = $derived(
  hole.regions
    .filter((region) => !checkAction(round, plannedAt(region.id, regionCentre(region), 'straight')).allowed)
    .map((region) => region.id),
);

const hoveredRegion = $derived(planning && hover ? regionAt(hole, hover.point) : undefined);
const hoverInfo = $derived.by(() => {
  if (!hover || !hoveredRegion) return undefined;
  const hovered = plannedAt(hoveredRegion.id, hover.point);
  const verdict = checkAction(round, hovered);
  return {
    region: hoveredRegion,
    screen: hover.screen,
    distance: said(distanceTo(hover.point)),
    why: verdict.allowed ? undefined : verdict.why,
    chance: previewChance(round, hovered),
    reasons: previewReasons(round, hovered),
  };
});

const zonesCheck = $derived(checkAction(round, { type: 'planned-putt', zone: 'centre-chains' }));
const puttShown = $derived(hoveredPutt ?? puttChoice);
const puttLabel = (choice: PuttChoice) => (choice === 'standard' ? 'Standard putt' : basketZoneLabel(choice));

/** Every roll and message from the last shot, in the order they happened. */
const story = $derived(lastEvents.filter((event) => event.type === 'check' || event.type === 'message'));
/** What moved the composure meter after the last throw. */
const composureLines = $derived(
  lastEvents.flatMap((event) => (event.type === 'composure' ? event.changes : [])),
);
const meter = $derived(round.composure);
const meterBand = $derived(meter === undefined ? undefined : composureBand(meter));
const canThrow = $derived(playing && action !== undefined && chance !== undefined);
const plannedName = $derived(
  planned && hole.regions.find((region) => region.id === planned?.regionId)?.label,
);

// The shell can swap the player or the weather under a running hole (cheats, gear). Follow it without remounting.
$effect(() => {
  const { player: outside, conditions } = initial;
  untrack(() => {
    if (
      outside !== round.player ||
      conditions !== round.conditions ||
      initial.composure !== round.composure
    ) {
      // A disc taken out of the bag cannot stay in hand.
      const { disc, ...rest } = round;
      const kept =
        disc !== undefined && (outside.discs ?? []).some((owned) => owned.uid === disc) ? { disc } : {};
      round = {
        ...rest,
        ...kept,
        player: outside,
        conditions,
        ...(initial.composure !== undefined ? { composure: initial.composure } : {}),
      };
    }
  });
});

// Weather you can see (rain, wind lines) follows the round's conditions and what the player notices.
$effect(() => {
  canvas?.setWeather(round.conditions, perceptionWith(round.player, round.prep));
});

// Tell the course shell where the disc is, so a reload can put it back.
// Only `round` may be a dependency: the callback reads and writes the shell's `game`, and tracking
// that made this effect re-run about 1000 times (Svelte's loop limit) on every hole load.
$effect(() => {
  const current = round;
  untrack(() => onRound(current));
});

// A new scene (course reload or next hole) starts at the tee: put the disc where the round says.
let restored = false;
$effect(() => {
  if (!canvas || restored) return;
  restored = true;
  untrack(() => {
    if (round.status !== 'holed') canvas?.setLie(round.lie);
    canvas?.showView(round.status === 'holed' ? 'basket' : 'lie', round.lie);
  });
});

// Keep the aim marker, putt zone marker, and regions in sync with the choice and the lie.
$effect(() => {
  if (!throwing)
    canvas?.setAim(round.lie, round.status === 'playing' ? aimPoint : undefined, aimFade, landing);
});
$effect(() => {
  const showZone = playing && kind === 'putt' && puttShown !== 'standard';
  canvas?.setPuttZone(showZone ? basketZoneContact(hole, round.lie, puttShown) : undefined);
});
$effect(() => {
  canvas?.showRegions({
    visible: planning && playing,
    hovered: hoveredRegion?.id,
    selected: planned?.regionId,
    locked,
  });
});

const setMode = (next: Mode) => {
  mode = next;
  target = undefined;
  planned = undefined;
};

const choosePutt = (choice: PuttChoice) => {
  puttChoice = choice;
  // The zone marker is tiny, so look at the basket while choosing.
  if (choice !== 'standard') canvas?.showView('basket', round.lie);
};

const onGroundHover = (point: Vec2 | undefined, screen: Screen) => {
  hover = point ? { point, screen } : undefined;
};

const onGroundClick = (point: Vec2) => {
  if (!playing || kind === 'putt') return;
  if (mode === 'standard') {
    target = point;
    return;
  }
  const region = regionAt(hole, point);
  // Locked regions only explain themselves (in the tooltip); they can't be picked.
  planned =
    region && checkAction(round, plannedAt(region.id, point)).allowed
      ? { regionId: region.id, target: point }
      : undefined;
};

/** The discs in the bag, and the one in hand. */
const bag = $derived(
  (round.player.discs ?? []).flatMap((owned) => {
    const held = heldDisc(round.player, owned.uid);
    return held ? [held] : [];
  }),
);
const inHand = $derived(round.disc);
const inHeld = $derived(heldDisc(round.player, round.disc));
const pickDisc = (uid: string) => {
  const result = apply(round, { type: 'select-disc', disc: uid === '' ? undefined : uid });
  round = result.state;
};

/** Pre-shot actions the worn gear allows. */
const availablePreps = $derived(preps.filter((spec) => canPrep(round.player, spec.id)));
const doPrep = (id: PrepId) => {
  const result = apply(round, { type: 'prep', prep: id });
  round = result.state;
  lastEvents = result.events;
};

const doThrow = async () => {
  if (!canThrow || !action) return;
  const result = apply(round, action);
  throwing = true;
  lastEvents = [];
  canvas?.setAim(round.lie, undefined);
  await canvas?.play(result.events);
  const before = round;
  round = result.state;
  onShot?.(before, result.state);
  lastEvents = result.events;
  target = undefined;
  planned = undefined;
  puttChoice = 'standard';
  hoveredPutt = undefined;
  throwing = false;
  // A holed disc stays where the putt left it: in the tray.
  if (round.status !== 'holed') canvas?.setLie(round.lie);
  canvas?.showView(round.status === 'holed' ? 'basket' : 'lie', round.lie);
};

const capped = $derived(round.status === 'playing' && round.strokes >= strokeCap(hole.par));
</script>

<GameCanvas bind:this={canvas} {hole} {onGroundClick} {onGroundHover} />

<aside class="panel">
  <h1>{courseName}</h1>
  <p>Hole {holeNumber} of {holeCount} · Par {hole.par} · Strokes {round.strokes}</p>
  {#if meter !== undefined && meterBand}
    <div
      class="composure"
      title="Composure: how steady you are. It moves with what happens, changes every release and putt, and carries over between holes."
    >
      <span>Composure {Math.round(meter)} · {meterBand.word}</span>
      <span class="bar"><span class="fill" class:low={meter < 30} style:width="{meter}%"></span></span>
    </div>
    {#each composureLines as line (line.label)}
      <p class="hint">Composure {line.amount > 0 ? '+' : ''}{line.amount}: {line.label}</p>
    {/each}
  {/if}
  <p>{said(distanceToBasket(round))} to the basket</p>
  <p class="hint">{describeConditionsAt(round.conditions, perceptionWith(round.player, round.prep))}</p>

  <div class="row" role="group" aria-label="Camera view">
    {#each views as view (view.name)}
      <button type="button" onclick={() => canvas?.showView(view.name, round.lie)}>
        {view.label}
      </button>
    {/each}
  </div>
  <p class="hint">Drag to orbit · right-drag or WASD/arrows to pan · scroll to zoom</p>

  {#if playing && bag.length > 0}
    <label class="disc-pick">
      Disc
      <select value={inHand ?? ''} onchange={(event) => pickDisc(event.currentTarget.value)}>
        {#each bag as held (held.owned.uid)}
          <option value={held.owned.uid}>
            {held.model.name} · {held.model.type} · {held.model.speed}/{held.model.glide}/{held.flight.turn}/{held.flight.fade} · feels {stabilityWord(held.stability)}
          </option>
        {/each}
      </select>
    </label>
    {#if inHeld}
      <p class="hint">{discEffects(inHeld.model.id, inHeld.owned.wear, true).join(' · ')}</p>
    {/if}
  {/if}

  {#if playing && availablePreps.length > 0}
    <div class="row" role="group" aria-label="Before the throw">
      {#each availablePreps as spec (spec.id)}
        {@const done = round.prep?.includes(spec.id) ?? false}
        {@const verdict = checkAction(round, { type: 'prep', prep: spec.id })}
        <button
          type="button"
          class:active={done}
          disabled={!verdict.allowed}
          title={verdict.allowed ? spec.blurb : verdict.why}
          onclick={() => doPrep(spec.id)}
        >
          {spec.label} <small>{done ? 'done' : `${spec.ap} AP`}</small>
        </button>
      {/each}
    </div>
  {/if}

  {#if round.status === 'holed'}
    <p class="result" in:fly={{ y: 8, duration: 250 }}>
      Holed in {round.strokes}: <strong>{holeResultLabel(round.strokes, hole.par)}</strong>
    </p>
    <button type="button" onclick={onNext}>{nextLabel}</button>
  {:else if capped && !throwing}
    <!-- Stroke cap: a suggestion in round-loop.md, pending the user's answer. -->
    <p class="result bad" in:fly={{ y: 8, duration: 250 }}>
      {round.strokes} strokes. That is enough for one hole: pick up and walk on.
    </p>
    <button type="button" onclick={onNext}>{nextLabel}</button>
  {:else if throwing}
    <p class="status">Disc in the air…</p>
  {:else if kind === 'putt'}
    <p class="status">Inside circle 1.</p>
    <div class="choices" role="group" aria-label="Putt">
      <button
        type="button"
        class:active={puttChoice === 'standard'}
        onclick={() => choosePutt('standard')}
        onpointerenter={() => (hoveredPutt = 'standard')}
        onpointerleave={() => (hoveredPutt = undefined)}
      >
        <span>Standard putt <small>{apOf('standard')} AP</small></span><span>{previewChance(round, puttAction('standard'))}%</span>
      </button>
      {#if zonesCheck.allowed}
        {#each basketZones as zone (zone)}
          <button
            type="button"
            class:active={puttChoice === zone}
            onclick={() => choosePutt(zone)}
            onpointerenter={() => (hoveredPutt = zone)}
            onpointerleave={() => (hoveredPutt = undefined)}
          >
            <span>{basketZoneLabel(zone)} <small>{apOf(zone)} AP</small></span><span>{previewChance(round, puttAction(zone))}%</span>
          </button>
        {/each}
      {:else}
        <p class="hint">Big Brained Putt: {zonesCheck.why}</p>
      {/if}
    </div>
    <div class="preview">
      <h3>{puttLabel(puttShown)}</h3>
      {#if puttShown !== 'standard'}
        <p class="hint">{basketZoneBlurb(puttShown)}</p>
      {/if}
      <Reasons
        reasons={previewReasons(round, puttAction(puttShown))}
        chance={previewChance(round, puttAction(puttShown))}
      />
    </div>
    <button type="button" onclick={doThrow} disabled={!canThrow}>Putt: {puttLabel(puttChoice)}</button>
  {:else}
    <div class="row" role="group" aria-label="Shot">
      <button type="button" class:active={mode === 'standard'} onclick={() => setMode('standard')}>
        Standard Shot <small>{standardAp} AP</small>
      </button>
      <button type="button" class:active={mode === 'planned'} onclick={() => setMode('planned')}>
        Big Brained Shot <small>{plannedAp} AP</small>
      </button>
    </div>
    {#if mode === 'planned'}
      <div class="row" role="group" aria-label="Throw type">
        {#each throwTypes as type (type)}
          <button
            type="button"
            class:active={throwType === type}
            onclick={() => (throwType = type)}
          >
            {throwTypeLabels[type]}{#if type !== 'backhand' && !player.throwTypes.includes(type)}<small> untrained</small>{/if}
          </button>
        {/each}
      </div>
      <div class="row" role="group" aria-label="Height">
        {#each shotHeights as option (option)}
          <button
            type="button"
            class:active={height === option}
            onclick={() => (height = option)}
          >
            {shotHeightLabels[option]}{#if option !== 'normal' && !player.shotHeights.includes(option)}<small> untrained</small>{/if}
          </button>
        {/each}
      </div>
      <div class="row" role="group" aria-label="Line">
        {#each throwLines as shape (shape)}
          <button
            type="button"
            class:active={line === shape}
            onclick={() => (line = shape)}
          >
            {lineLabels[shape]}{#if shape !== 'straight' && !player.lines.includes(shape)}<small> untrained</small>{/if}
          </button>
        {/each}
      </div>
    {/if}
    {#if mode === 'standard' && target}
      <p class="status">Standard Shot, {said(distanceTo(target))}: clean release {chance}%{#if clock} · {clock.spent + clock.cost} of {clock.budget} AP, {clock.remaining} left{/if}</p>
      <button type="button" onclick={doThrow} disabled={!canThrow}>Throw</button>
    {:else if mode === 'standard'}
      <p class="status">Click the ground to aim.</p>
    {:else if planned}
      <p class="status">
        {shapeLabel} into {plannedName}, {said(distanceTo(planned.target))}: clean release {chance}%{#if clock} · {clock.spent + clock.cost} of {clock.budget} AP, {clock.remaining} left{/if}
      </p>
      <button type="button" onclick={doThrow} disabled={!canThrow}>Throw</button>
    {:else}
      <p class="status">Hover a region to weigh it up, click inside it to pick your spot.</p>
    {/if}
  {/if}
</aside>

{#if hoverInfo}
  <div class="tooltip" style:left="{hoverInfo.screen.x + 18}px" style:top="{hoverInfo.screen.y + 18}px">
    <h3>{hoverInfo.region.label} · {hoverInfo.distance} · {shapeLabel}</h3>
    {#if hoverInfo.why}
      <p class="bad">{hoverInfo.why}</p>
    {:else}
      <Reasons reasons={hoverInfo.reasons} totalLabel="Clean release" chance={hoverInfo.chance} />
    {/if}
  </div>
{/if}

{#if story.length > 0}
  <aside class="breakdown" in:fade={{ duration: 200 }}>
    {#each story as event, index (index)}
      {#if event.type === 'check'}
        <h2 class:later={index > 0}>{event.label}: {event.outcome}</h2>
        <Reasons reasons={event.reasons} chance={event.chance} roll={event.roll} success={event.success} />
      {:else if event.type === 'message'}
        <p class="message">{event.text}</p>
      {/if}
    {/each}
  </aside>
{/if}

<style>
  .panel,
  .breakdown {
    position: absolute;
    padding: 0.75rem 1rem;
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
    border-radius: 4px;
  }

  .panel {
    top: 1rem;
    left: 1rem;
    min-width: 14rem;
    max-width: 20rem;
    max-height: calc(100% - 2rem);
    overflow-y: auto;
  }

  .breakdown {
    top: 1rem;
    right: 1rem;
    min-width: 16rem;
    max-width: 22rem;
    max-height: calc(100% - 2rem);
    overflow-y: auto;
  }

  h1 {
    margin: 0 0 0.25rem;
    font-size: 1.1rem;
  }

  h2 {
    margin: 0 0 0.5rem;
    font-size: 1rem;
  }

  h2.later {
    margin-top: 0.75rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--ui-border);
  }

  h3 {
    margin: 0 0 0.35rem;
    font-size: 0.9rem;
  }

  p {
    margin: 0.25rem 0;
    color: var(--ui-muted);
  }

  .hint {
    font-size: 0.8rem;
  }

  .composure {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    margin: 0.2rem 0 0.4rem;
    font-size: 0.85rem;
  }

  .bar {
    display: block;
    height: 0.45rem;
    border: 1px solid var(--ui-border);
    border-radius: 999px;
    overflow: hidden;
  }

  .fill {
    display: block;
    height: 100%;
    background: var(--ui-good);
    transition: width 0.4s ease;
  }

  .fill.low {
    background: var(--ui-bad);
  }

  .status,
  .result,
  .message {
    color: var(--ui-text);
  }

  .message {
    margin-top: 0.5rem;
    font-style: italic;
  }

  .bad {
    color: var(--ui-bad);
  }

  button {
    margin-top: 0.5rem;
    font: inherit;
    color: var(--ui-text);
    background: transparent;
    border: 1px solid var(--ui-border);
    padding: 0.25rem 0.75rem;
    cursor: pointer;
  }

  button:disabled {
    opacity: 0.5;
    cursor: default;
  }

  button.active {
    background: var(--ui-active);
    border-color: var(--ui-text);
  }

  .row {
    display: flex;
    gap: 0.25rem;
    margin-top: 0.5rem;
  }

  .row button {
    margin-top: 0;
  }

  .choices {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    margin-top: 0.5rem;
  }

  .choices button {
    margin-top: 0;
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    font-variant-numeric: tabular-nums;
  }

  .preview {
    margin-top: 0.6rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--ui-border);
    font-size: 0.9rem;
  }

  .tooltip {
    position: absolute;
    pointer-events: none;
    max-width: 18rem;
    padding: 0.5rem 0.75rem;
    background: var(--ui-bg);
    border: 1px solid var(--ui-border);
    border-radius: 4px;
    font-size: 0.85rem;
  }
</style>
