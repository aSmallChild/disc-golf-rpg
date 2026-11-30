import { type PrepId, prepById, prepCost } from './prep.ts';
import type { Action, ShotKind } from './round.ts';
import { clockTuning as tune } from './tuning.ts';

/**
 * The shot clock as action points (`ideas/shot-clock.md`): 1 AP is a second, a throw has 30.
 * Every action has a cost from one table, so a Big Brained Shot can be priced above a Standard Shot
 * (planning takes time) and later pre-shot actions, skills, nerves and tilt can add or remove cost
 * without touching the rules for throwing.
 */

export const AP_PER_THROW = tune.perThrow;

/** One line of the cost, for the breakdown (same idea as a chance `Reason`). */
export type ApCost = { readonly source: string; readonly ap: number };

/** The cost of an action. Later sources (skills, Composure, nerves, tilt) add lines here. */
export const apCostsOf = (action: Action, kind: ShotKind): readonly ApCost[] => {
  switch (action.type) {
    case 'standard-shot':
      return kind === 'putt'
        ? [{ source: 'Standard putt', ap: tune.standardPutt }]
        : [{ source: 'Standard Shot', ap: tune.standardThrow }];
    case 'planned-shot':
      return [{ source: 'Big Brained Shot (planning takes time)', ap: tune.plannedThrow }];
    case 'select-disc':
      return [];
    case 'prep':
      return [{ source: prepById(action.prep)?.label ?? action.prep, ap: prepById(action.prep)?.ap ?? 0 }];
    case 'planned-putt':
      return action.zone === 'layup'
        ? [{ source: 'Lay up', ap: tune.layup }]
        : [{ source: 'Big Brained Putt (planning takes time)', ap: tune.plannedPutt }];
  }
};

export const totalAp = (costs: readonly ApCost[]): number => costs.reduce((sum, cost) => sum + cost.ap, 0);

export type ClockPreview = {
  readonly costs: readonly ApCost[];
  readonly cost: number;
  /** AP already spent this turn on pre-shot actions. */
  readonly spent: number;
  readonly budget: number;
  readonly remaining: number;
  /** More than the budget: today nothing can cost this much, but prep actions will. */
  readonly over: boolean;
};

export const clockFor = (action: Action, kind: ShotKind, done: readonly PrepId[] = []): ClockPreview => {
  const costs = apCostsOf(action, kind);
  const cost = totalAp(costs);
  const spent = prepCost(done);
  const remaining = AP_PER_THROW - spent - cost;
  return { costs, cost, spent, budget: AP_PER_THROW, remaining, over: remaining < 0 };
};
