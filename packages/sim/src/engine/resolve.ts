import type { AppliedEffect, Effect, HookName, Skipped, SourceType, TagMatch } from './effect.ts';
import { closureOf, type Tag, type TagTable } from './tags.ts';

/** Everything that is true right now, as a closed set of tags. Build it once per resolve. */
export type Situation = ReadonlySet<Tag>;

export const situationOf = (tags: Iterable<Tag>, table: TagTable): Situation => closureOf(tags, table);

/** First reason the match fails, or undefined when it holds. */
export const mismatch = (when: TagMatch, situation: Situation): string | undefined => {
  const missing = (when.all ?? []).find((tag) => !situation.has(tag));
  if (missing !== undefined) return `needs ${missing}`;
  const any = when.any ?? [];
  if (any.length > 0 && !any.some((tag) => situation.has(tag))) return `needs one of ${any.join(', ')}`;
  const blocked = (when.none ?? []).find((tag) => situation.has(tag));
  if (blocked !== undefined) return `blocked by ${blocked}`;
  return undefined;
};

/** Fixed so the breakdown reads the same every time: who you are first, then conditions. */
const sourceOrder: readonly SourceType[] = ['attribute', 'skill', 'gear', 'ground', 'weather', 'state'];

const byStableOrder = (a: Effect, b: Effect): number =>
  sourceOrder.indexOf(a.source.type) - sourceOrder.indexOf(b.source.type) || a.id.localeCompare(b.id);

/** The effect's numeric contribution to `stat`, or undefined when it targets something else. */
const contribution = (effect: Effect, statFamily: ReadonlySet<Tag>): number | undefined => {
  const { change } = effect;
  if (change.type !== 'add' && change.type !== 'scale') return undefined;
  // `chance` (an ancestor of `chance/putt`) targets every chance; `chance/putt` only putts.
  if (!statFamily.has(change.stat)) return undefined;
  return change.type === 'add' ? change.value : change.percent;
};

export type StatResult = {
  readonly value: number;
  readonly applied: readonly AppliedEffect[];
  readonly skipped: readonly Skipped[];
};

/**
 * Resolves one number. `stat` is the exact stat asked for (`chance/putt`); effects aimed at it or
 * at any ancestor apply. Order: add, then scale (summed, applied once), then clamp.
 */
export const resolveStat = (
  effects: readonly Effect[],
  situation: Situation,
  stat: Tag,
  base: number,
  table: TagTable,
  clamp?: { readonly min?: number; readonly max?: number },
): StatResult => {
  const statFamily = closureOf([stat], table);
  const candidates = effects.filter((effect) => effect.hook === 'modify').toSorted(byStableOrder);

  const considered = candidates.map((effect) => {
    const value = contribution(effect, statFamily);
    if (value === undefined) return { effect, value: undefined, why: 'aimed at another stat' };
    return { effect, value, why: mismatch(effect.when, situation) };
  });

  const matched = considered.flatMap((entry) =>
    entry.value !== undefined && entry.why === undefined
      ? [{ effect: entry.effect, value: entry.value }]
      : [],
  );

  // Stack groups: the strongest effect per group and kind wins, the rest are reported as skipped.
  const strongest = new Map<string, AppliedEffect>();
  const groupKey = (applied: AppliedEffect) => `${applied.effect.stackGroup}|${applied.effect.change.type}`;
  matched.forEach((applied) => {
    if (applied.effect.stackGroup === undefined) return;
    const current = strongest.get(groupKey(applied));
    if (!current || Math.abs(applied.value) > Math.abs(current.value))
      strongest.set(groupKey(applied), applied);
  });
  const applied = matched.filter(
    (entry) => entry.effect.stackGroup === undefined || strongest.get(groupKey(entry)) === entry,
  );
  const superseded = matched.filter((entry) => !applied.includes(entry));

  const sum = (type: 'add' | 'scale') =>
    applied.reduce((total, entry) => (entry.effect.change.type === type ? total + entry.value : total), 0);
  const unclamped = (base + sum('add')) * (1 + sum('scale') / 100);
  const value = Math.min(
    clamp?.max ?? Number.POSITIVE_INFINITY,
    Math.max(clamp?.min ?? Number.NEGATIVE_INFINITY, unclamped),
  );

  const skipped: readonly Skipped[] = [
    ...considered.flatMap((entry) =>
      entry.why !== undefined && entry.value !== undefined
        ? [{ effect: entry.effect, reason: entry.why }]
        : [],
    ),
    ...superseded.map((entry) => ({
      effect: entry.effect,
      reason: `same group "${entry.effect.stackGroup}" has a stronger effect`,
    })),
  ];
  return { value, applied, skipped };
};

/** Whether anything has unlocked `what` (for the `available` hook). Unlocks are all-or-nothing. */
export const isUnlocked = (
  effects: readonly Effect[],
  situation: Situation,
  what: Tag,
  table: TagTable,
): boolean => {
  const family = closureOf([what], table);
  return effects.some(
    (effect) =>
      effect.hook === 'available' &&
      effect.change.type === 'unlock' &&
      family.has(effect.change.what) &&
      mismatch(effect.when, situation) === undefined,
  );
};

/** The state changes of every matching `after` effect, in stable order. The reducer applies them. */
export const afterChanges = (effects: readonly Effect[], situation: Situation): readonly AppliedEffect[] =>
  effects
    .filter((effect) => effect.hook === ('after' satisfies HookName) && effect.change.type === 'emit')
    .toSorted(byStableOrder)
    .filter((effect) => mismatch(effect.when, situation) === undefined)
    .map((effect) => ({ effect, value: 1 }));
