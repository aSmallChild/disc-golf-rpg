import { clampToHole, type Hole, type Vec2 } from '@dgrpg/course-format';
import {
  type BasketZone,
  basketZoneLeg,
  plannedPuttChance,
  plannedPuttReasons,
  resolvePlannedPutt,
} from './basket-zones.ts';
import { type ClockPreview, clockFor } from './clock.ts';
import { startComposure, swayComposure } from './composure.ts';
import { type Conditions, calmDay } from './conditions.ts';
import { discBulge, discById, heldDisc, throwWear, wearDisc } from './discs.ts';
import type { Reason, ThrowEvent } from './events.ts';
import type { FlightLeg } from './flight.ts';
import { distance2 } from './geometry.ts';
import type { RollEnv } from './modifiers.ts';
import { checkPlannedPutt, checkPlannedShot, type Refusal } from './planned.ts';
import type { Player, ShotHeight, ThrowLine, ThrowType } from './player.ts';
import { canPrep, hasPrep, type PrepId, prepById } from './prep.ts';
import { PUTT_RANGE, type PuttResolution, puttAimLeg, puttChance, puttReasons, resolvePutt } from './putt.ts';
import { createRng, type Rng, rollD100 } from './rng.ts';
import { landingRadius, resolveThrow, type ThrowStyle, throwChance, throwReasons } from './throw.ts';
import { clearOfTrunks, flyThroughTrees } from './trees.ts';
import { discTuning } from './tuning.ts';
import { windReadFade } from './weather.ts';

/** Plain, serialisable state for one player playing one hole. */
export type RoundState = {
  readonly hole: Hole;
  readonly player: Player;
  readonly lie: Vec2;
  readonly strokes: number;
  readonly status: 'playing' | 'holed';
  readonly rng: Rng;
  /** The weather on this hole. Always there; `calmDay` (fine, no wind) unless the course says otherwise. */
  readonly conditions: Conditions;
  /** Pre-shot actions done for the next throw (`prep.ts`). Cleared by every throw. */
  readonly prep?: readonly PrepId[];
  /** The uid of the disc in hand, from the bag. Stays until changed. Missing means the house disc. */
  readonly disc?: string;
  /** The composure meter, 0 to 100 (`composure.ts`). Missing in a save from before it existed. */
  readonly composure?: number;
};

/**
 * Actions are the same for humans and bots.
 * - Standard Shot: inside putt range it is a putt at the centre chains, so `target` is ignored there.
 * - Planned Shot: a point inside one of the hole's hand-drawn regions, with a chosen line, throw type, and height.
 * - Planned Putt: a basket zone, inside putt range.
 */
export type Action =
  | { readonly type: 'standard-shot'; readonly target: Vec2 }
  | {
      readonly type: 'planned-shot';
      readonly regionId: string;
      readonly target: Vec2;
      readonly line: ThrowLine;
      readonly throwType: ThrowType;
      readonly height: ShotHeight;
    }
  | { readonly type: 'planned-putt'; readonly zone: BasketZone }
  /** A pre-shot action with gear (chalk up, read the wind, range find). Costs AP, changes no stroke. */
  | { readonly type: 'prep'; readonly prep: PrepId }
  /** Takes a disc out of the bag (or the house disc with `undefined`). Free. */
  | { readonly type: 'select-disc'; readonly disc: string | undefined };

export type ShotKind = 'throw' | 'putt';

export const distanceToBasket = (state: RoundState): number => distance2(state.lie, state.hole.basket);

export const createRound = (
  hole: Hole,
  player: Player,
  seed: number,
  conditions: Conditions = calmDay,
): RoundState => ({
  hole,
  player,
  lie: hole.tee,
  strokes: 0,
  status: 'playing',
  rng: createRng(seed),
  conditions,
  composure: startComposure(player),
  // A thrower always has something in hand: the first disc in the bag.
  ...(player.discs?.[0] ? { disc: player.discs[0].uid } : {}),
});

/** What the roll modifiers may look at beyond the player: the hole and the weather. */
export const envOf = (state: RoundState): RollEnv => ({
  hole: state.hole,
  throwIndex: state.strokes,
  conditions: state.conditions,
  ...(state.prep ? { prep: state.prep } : {}),
  ...(state.disc ? { disc: state.disc } : {}),
  ...(state.composure !== undefined ? { composure: state.composure } : {}),
});

export const shotKind = (state: RoundState): ShotKind =>
  distanceToBasket(state) <= PUTT_RANGE ? 'putt' : 'throw';

/** What an allowed action will actually do. */
type Plan =
  | { readonly kind: 'throw'; readonly target: Vec2; readonly style: ThrowStyle }
  | { readonly kind: 'putt' }
  | { readonly kind: 'planned-putt'; readonly zone: BasketZone }
  | { readonly kind: 'prep'; readonly prep: PrepId }
  | { readonly kind: 'select-disc'; readonly disc: string | undefined };

const planAction = (state: RoundState, action: Action): Plan | Refusal => {
  const { hole, lie } = state;
  switch (action.type) {
    case 'standard-shot':
      return shotKind(state) === 'putt'
        ? { kind: 'putt' }
        : { kind: 'throw', target: action.target, style: { kind: 'standard' } };
    case 'planned-shot': {
      const check = checkPlannedShot(hole, lie, action.regionId, action.target);
      return check.allowed
        ? {
            kind: 'throw',
            target: action.target,
            style: {
              kind: 'planned',
              region: check.region,
              line: action.line,
              throwType: action.throwType,
              height: action.height,
            },
          }
        : check;
    }
    case 'planned-putt': {
      const check = checkPlannedPutt(hole, lie);
      return check.allowed ? { kind: 'planned-putt', zone: action.zone } : check;
    }
    case 'select-disc':
      return action.disc === undefined ||
        (state.player.discs ?? []).some((owned) => owned.uid === action.disc)
        ? { kind: 'select-disc', disc: action.disc }
        : { allowed: false, why: 'That disc is not in your bag.' };
    case 'prep': {
      const spec = prepById(action.prep);
      if (!spec) return { allowed: false, why: 'There is no such action.' };
      if (!canPrep(state.player, action.prep))
        return { allowed: false, why: `${spec.label} needs your ${spec.item.replace('-', ' ')} on.` };
      if (hasPrep(state.prep, action.prep))
        return { allowed: false, why: `You already did that: ${spec.label}.` };
      return { kind: 'prep', prep: action.prep };
    }
  }
};

const isRefusal = (plan: Plan | Refusal): plan is Refusal => 'allowed' in plan;

/** Any action, if it fits in the time left this throw (`clock.ts`). */
const planFor = (state: RoundState, action: Action): Plan | Refusal => {
  const plan = planAction(state, action);
  if (isRefusal(plan)) return plan;
  const clock = clockFor(action, shotKind(state), state.prep);
  return clock.over
    ? {
        allowed: false,
        why: `Out of time: ${clock.cost} AP needed, ${clock.budget - clock.spent} AP left this throw.`,
      }
    : plan;
};

/** Whether the action is legal right now, and if not, why (for the UI). */
export const checkAction = (state: RoundState, action: Action): { readonly allowed: true } | Refusal => {
  const plan = planFor(state, action);
  return isRefusal(plan) ? plan : { allowed: true };
};

/** The modifiers shown before the shot, from the same functions the shot uses. Empty if not allowed. */
export const previewReasons = (state: RoundState, action: Action): readonly Reason[] => {
  const plan = planFor(state, action);
  if (isRefusal(plan)) return [];
  const { player, lie, hole } = state;
  switch (plan.kind) {
    case 'putt':
      return puttReasons(player, lie, hole.basket, envOf(state));
    case 'planned-putt':
      return plannedPuttReasons(player, lie, hole.basket, plan.zone, envOf(state));
    case 'throw':
      return throwReasons(player, lie, plan.target, plan.style, envOf(state));
    case 'prep':
    case 'select-disc':
      return [];
  }
};

/** Success chance shown before the shot. Undefined if the action is not allowed. */
/** The AP the action would cost this turn and what is left of the budget. */
export const previewClock = (state: RoundState, action: Action): ClockPreview =>
  clockFor(action, shotKind(state), state.prep);

/**
 * The circle the throw may land in, in metres, once a Range find has been done. Undefined before that,
 * for putts, and for an action that is not allowed.
 */
export const previewLanding = (state: RoundState, action: Action): number | undefined => {
  const plan = planFor(state, action);
  if (isRefusal(plan) || plan.kind !== 'throw' || !hasPrep(state.prep, 'range-find')) return undefined;
  return landingRadius(state.player, state.lie, plan.target, plan.style, envOf(state));
};

/**
 * How far the line bows sideways in metres (+ = right) because of a wind read, for drawing the aim line.
 * Zero without a read, or for a putt.
 */
/**
 * How far the disc in hand bows the line on its own, in metres (+ = right), for drawing the aim line:
 * an overstable disc fades at the end, an understable one turns over, a stable one flies straight.
 */
export const previewDiscBow = (state: RoundState, action: Action): number => {
  const plan = planFor(state, action);
  const held = heldDisc(state.player, state.disc);
  if (isRefusal(plan) || plan.kind !== 'throw' || !held) return 0;
  const mirror = plan.style.kind === 'planned' && plan.style.throwType === 'forehand' ? -1 : 1;
  return discBulge(held.stability) * mirror * distance2(state.lie, plan.target);
};

export const previewWindBow = (state: RoundState, action: Action): number => {
  const plan = planFor(state, action);
  if (isRefusal(plan) || plan.kind !== 'throw') return 0;
  const { conditions, hole, lie, prep } = state;
  return windReadFade(conditions, hole, lie, plan.target, state.strokes, prep) * distance2(lie, plan.target);
};

export const previewChance = (state: RoundState, action: Action): number | undefined => {
  const plan = planFor(state, action);
  if (isRefusal(plan)) return undefined;
  const { player, lie, hole } = state;
  switch (plan.kind) {
    case 'putt':
      return puttChance(player, lie, hole.basket, envOf(state));
    case 'planned-putt':
      return plannedPuttChance(player, lie, hole.basket, plan.zone, envOf(state));
    case 'throw':
      return throwChance(player, lie, plan.target, plan.style, envOf(state));
    case 'prep':
    case 'select-disc':
      return undefined;
  }
};

/**
 * Putts fly through trees too. The trees are checked along the line the putt
 * aims for before the putt is rolled: a branch or trunk in the way decides the
 * putt on its own, and leaves it passes through are reported alongside it.
 */
const puttPastTrees = (
  state: RoundState,
  aim: FlightLeg,
  resolve: (rng: Rng) => PuttResolution,
): PuttResolution => {
  const air = flyThroughTrees(state.hole, state.player, aim, state.rng, undefined, envOf(state));
  if (air.interrupted) {
    const lie = clearOfTrunks(state.hole, clampToHole(state.hole, air.end, 0));
    return {
      events: [
        ...air.events,
        { type: 'message', text: 'Never had a chance at the chains.' },
        { type: 'lie', point: lie },
      ],
      holed: false,
      lie,
      rng: air.rng,
    };
  }
  const putt = resolve(air.rng);
  // Leaves it slipped through come right after the putt's own roll.
  const notes = air.events.filter((event) => event.type !== 'move');
  const [first, ...rest] = putt.events;
  return { ...putt, events: first ? [first, ...notes, ...rest] : notes };
};

const afterPutt = (state: RoundState, putt: PuttResolution) => ({
  state: {
    ...state,
    lie: putt.lie,
    strokes: state.strokes + 1,
    status: putt.holed ? ('holed' as const) : ('playing' as const),
    rng: putt.rng,
    prep: [],
  },
  events: putt.events,
});

/**
 * The throw wears the disc in hand: a little for every throw, more for a tree, much more for a hard landing
 * (`throwWear`). The player in the new state carries the wear, and the app saves it back to the character.
 */
const wearHeldDisc = (
  before: RoundState,
  action: Action,
  result: { readonly state: RoundState; readonly events: readonly ThrowEvent[] },
): { readonly state: RoundState; readonly events: readonly ThrowEvent[] } => {
  const held = heldDisc(before.player, before.disc);
  if (!held || action.type === 'prep' || action.type === 'select-disc') return result;
  const putting =
    action.type === 'planned-putt' || (action.type === 'standard-shot' && shotKind(before) === 'putt');
  const contacts = result.events.filter((event) => event.type === 'contact').length;
  const wear = putting
    ? { amount: discTuning.wearPerPutt + contacts * discTuning.wearPerContact, note: false }
    : throwWear(before.hole, result.state.lie, contacts);
  const note: readonly ThrowEvent[] = wear.note
    ? [{ type: 'message', text: `That one scratched up the ${held.model.name}.` }]
    : [];
  return {
    state: { ...result.state, player: wearDisc(result.state.player, before.disc, wear.amount) },
    events: [...result.events, ...note],
  };
};

/** What the throw did to the meter: how it came off, what was in hand, the weather. */
const swayAfter = (
  before: RoundState,
  action: Action,
  result: { readonly state: RoundState; readonly events: readonly ThrowEvent[] },
): { readonly state: RoundState; readonly events: readonly ThrowEvent[] } => {
  if (action.type === 'prep' || action.type === 'select-disc') return result;
  const held = heldDisc(before.player, before.disc);
  const { level, changes } = swayComposure(
    before.composure ?? startComposure(before.player),
    {
      events: result.events,
      tone: held ? discById(held.owned.model)?.tone : undefined,
      conditions: before.conditions,
    },
    before.player,
  );
  if (changes.length === 0 && level === before.composure) return result;
  return {
    state: { ...result.state, composure: level },
    events: changes.length > 0 ? [...result.events, { type: 'composure', level, changes }] : result.events,
  };
};

/** The core step: `apply(state, action) -> { state, events }`. Never mutates `state`. */
export const apply = (
  state: RoundState,
  action: Action,
): { readonly state: RoundState; readonly events: readonly ThrowEvent[] } => {
  const result = applyAction(state, action);
  return result.state === state ? result : swayAfter(state, action, wearHeldDisc(state, action, result));
};

const applyAction = (
  state: RoundState,
  action: Action,
): { readonly state: RoundState; readonly events: readonly ThrowEvent[] } => {
  if (state.status !== 'playing') return { state, events: [] };
  const plan = planFor(state, action);
  if (isRefusal(plan)) return { state, events: [] };
  const { hole, player, lie, rng } = state;

  switch (plan.kind) {
    case 'select-disc': {
      const { disc: _old, ...rest } = state;
      return { state: plan.disc === undefined ? rest : { ...rest, disc: plan.disc }, events: [] };
    }
    case 'prep': {
      const spec = prepById(plan.prep);
      return {
        state: { ...state, prep: [...(state.prep ?? []), plan.prep] },
        events: spec ? [{ type: 'message', text: spec.message }] : [],
      };
    }
    case 'putt':
      return afterPutt(
        state,
        puttPastTrees(state, puttAimLeg(hole, lie), (next) =>
          resolvePutt(hole, player, lie, next, envOf(state)),
        ),
      );
    case 'planned-putt':
      return afterPutt(
        state,
        puttPastTrees(state, basketZoneLeg(hole, lie, plan.zone), (next) =>
          resolvePlannedPutt(hole, player, lie, plan.zone, next, envOf(state)),
        ),
      );
    case 'throw': {
      const shot = resolveThrow(hole, player, lie, plan.target, rng, plan.style, envOf(state));
      const after: RoundState = {
        ...state,
        // Out of bounds: one penalty stroke, replay from the previous lie.
        lie: shot.lie ?? lie,
        strokes: state.strokes + (shot.lie ? 1 : 2),
        rng: shot.rng,
        prep: [],
      };
      const held = heldDisc(player, state.disc);
      if (shot.lie !== undefined || !held) return { state: after, events: shot.events };
      // Out of bounds, the disc in hand may be gone for good (`ideas/disc-loss-and-economy.md`).
      const [roll, nextRng] = rollD100(shot.rng);
      if (roll > discTuning.lossChanceOutOfBounds * 100)
        return { state: { ...after, rng: nextRng }, events: shot.events };
      const remaining = (player.discs ?? []).filter((owned) => owned.uid !== held.owned.uid);
      const { disc: _lost, ...rest } = after;
      return {
        state: {
          ...rest,
          rng: nextRng,
          player: { ...player, discs: remaining },
          ...(remaining[0] ? { disc: remaining[0].uid } : {}),
        },
        events: [
          ...shot.events,
          {
            type: 'message',
            text: `Your ${held.model.name} is gone for good. Nobody will be calling you about that one.`,
          },
        ],
      };
    }
  }
};
