import { describe, expect, it } from 'vitest';
import { rangeAdjustment } from './attributes.ts';
import type { newCharacter } from './character.ts';
import { beginnerCharacter, playerFromCharacter } from './character-player.ts';
import {
  type ComposureInputs,
  composureBand,
  recoverComposure,
  startComposure,
  swayComposure,
} from './composure.ts';
import { calmDay } from './conditions.ts';
import type { ThrowEvent } from './events.ts';
import type { Player } from './player.ts';
import { type Action, apply, createRound, previewChance, previewReasons, type RoundState } from './round.ts';
import { flatHole } from './test-hole.ts';

const withAttributes = (attributes: Partial<ReturnType<typeof newCharacter>['attributes']>): Player =>
  playerFromCharacter({
    ...beginnerCharacter,
    attributes: { ...beginnerCharacter.attributes, ...attributes },
  });

const throwAt: Action = { type: 'standard-shot', target: [30, 90] };
const atLevel = (level: number, player: Player = playerFromCharacter(beginnerCharacter)): RoundState => ({
  ...createRound(flatHole(), player, 1),
  composure: level,
});

const check = (outcome: string, success: boolean, label = 'Release'): ThrowEvent => ({
  type: 'check',
  label,
  chance: 50,
  roll: 50,
  outcome,
  success,
  reasons: [],
});

const inputs = (events: readonly ThrowEvent[], extra: Partial<ComposureInputs> = {}): ComposureInputs => ({
  events,
  tone: undefined,
  conditions: calmDay,
  ...extra,
});

describe('where the meter starts', () => {
  it('is steady for an ordinary player, calmer with more Composure, and never below a floor', () => {
    expect(startComposure(withAttributes({}))).toBe(70);
    expect(startComposure(withAttributes({ composure: 5 }))).toBe(85);
    expect(startComposure(withAttributes({ composure: 0 }))).toBe(60);
    expect(startComposure(withAttributes({ composure: 10 }))).toBe(100);
    expect(startComposure({ ...withAttributes({}), composure: -50 })).toBe(30);
  });

  it('every new round starts at the player start', () => {
    expect(createRound(flatHole(), withAttributes({ composure: 5 }), 1).composure).toBe(85);
  });
});

describe('what the meter does to a shot', () => {
  const chance = (level: number, player?: Player) => previewChance(atLevel(level, player), throwAt) ?? 0;

  it('a steady player is untouched, a calm one gains a little, a rattled one loses more', () => {
    expect(chance(60)).toBe(chance(70));
    expect(chance(90) - chance(60)).toBe(2);
    expect(chance(60) - chance(40)).toBe(3);
    expect(chance(60) - chance(20)).toBe(6);
    expect(chance(60) - chance(5)).toBe(10);
    // The bad side is bigger than the good side, like a bogey against a birdie.
    expect(chance(60) - chance(20)).toBeGreaterThan(chance(90) - chance(60));
  });

  it('shows in the breakdown, with the number and the word', () => {
    const names = previewReasons(atLevel(20), throwAt).map((reason) => reason.source);
    expect(names).toContain('Composure 20 (rattled)');
    expect(previewReasons(atLevel(60), throwAt).some((reason) => reason.source.startsWith('Composure'))).toBe(
      false,
    );
  });

  it('widens the spread when low, and tightens it when calm', () => {
    expect(composureBand(20).scatter).toBeGreaterThan(0);
    expect(composureBand(90).scatter).toBeLessThan(0);
  });

  it('a lay-up ignores it: playing safe is how you stay out of trouble', () => {
    const putt: Action = { type: 'planned-putt', zone: 'layup' };
    const near = (level: number) => ({ ...atLevel(level), lie: [30, 26] as const });
    expect(previewChance(near(5), putt)).toBe(previewChance(near(95), putt));
  });

  it('Touch steadies a low meter: more Touch loses less, less Touch loses more', () => {
    const lost = (touch: number) =>
      chance(60, withAttributes({ touch })) - chance(20, withAttributes({ touch }));
    expect(lost(5)).toBeLessThan(lost(2));
    expect(lost(0)).toBeGreaterThan(lost(2));
    const names = previewReasons(atLevel(20, withAttributes({ touch: 5 })), throwAt).map(
      (reason) => reason.source,
    );
    expect(names.some((name) => name.includes('Touch steadies it'))).toBe(true);
  });
});

describe('what sways it', () => {
  const player = withAttributes({});
  const sway = (
    events: readonly ThrowEvent[],
    extra: Partial<ComposureInputs> = {},
    p: Player = player,
    level = 70,
  ) => swayComposure(level, inputs(events, extra), p);

  it('how the throw came off', () => {
    expect(sway([check('Clean release', true)]).level).toBe(72);
    expect(sway([check('Wobbly release', false)]).level).toBe(68);
    expect(sway([check('Shanked it', false)]).level).toBe(64);
    expect(sway([check('Missed', false, 'Putt')]).level).toBe(64);
    expect(sway([{ type: 'holed' }]).level).toBe(75);
    expect(sway([{ type: 'out-of-bounds', replayFrom: [0, 0] }]).level).toBe(60);
    expect(sway([check('Laid up', true, 'Big Brained Putt: Lay up')]).level).toBe(73);
  });

  it('what is in hand: a vice name winds you up, a virtue calms you', () => {
    expect(sway([], { tone: 'vice' }).level).toBe(68);
    expect(sway([], { tone: 'virtue' }).level).toBe(72);
    expect(sway([], { tone: 'neutral' }).level).toBe(70);
  });

  it('the weather: rain wears you down, more when heavy, and so does the dark', () => {
    expect(sway([], { conditions: { ...calmDay, rain: 1 } }).level).toBe(69);
    expect(sway([], { conditions: { ...calmDay, rain: 2 } }).level).toBe(68);
    expect(sway([], { conditions: { ...calmDay, timeOfDay: 'night' } }).level).toBe(69);
  });

  it('reports each change by name, and leaves out what rounds to nothing', () => {
    const result = sway([check('Shanked it', false)], { tone: 'vice' });
    expect(result.changes.map((change) => change.label)).toEqual(['a shank', 'a disc with an angry name']);
    expect(sway([]).changes).toEqual([]);
  });

  it('Composure takes the sting out of bad things and lifts good things a little more', () => {
    const steady = withAttributes({ composure: 5 });
    expect(sway([check('Shanked it', false)], {}, steady).level).toBe(70 - 4);
    expect(sway([{ type: 'holed' }], {}, steady).level).toBe(70 + 6);
    const jumpy = withAttributes({ composure: 0 });
    expect(sway([check('Shanked it', false)], {}, jumpy).level).toBe(70 - 7);
  });

  it('stays between 0 and 100', () => {
    expect(sway([{ type: 'holed' }], {}, player, 99).level).toBe(100);
    expect(sway([{ type: 'out-of-bounds', replayFrom: [0, 0] }], {}, player, 4).level).toBe(0);
  });

  it('a throw moves it in the round and writes the change in the log', () => {
    const stormy = { ...createRound(flatHole(), player, 3, { ...calmDay, rain: 2 }) };
    const result = apply(stormy, throwAt);
    const event = result.events.find((entry) => entry.type === 'composure');
    expect(event?.type === 'composure' && event.changes.map((change) => change.label)).toContain('the rain');
    expect(result.state.composure).toBe(event?.type === 'composure' ? event.level : -1);
    expect(result.state.composure).not.toBe(stormy.composure);
  });
});

describe('between holes', () => {
  it('comes back toward the start, never past it, and keeps a hot streak', () => {
    const player = withAttributes({});
    expect(recoverComposure(20, player)).toBe(30);
    expect(recoverComposure(65, player)).toBe(70);
    expect(recoverComposure(90, player)).toBe(90);
    expect(recoverComposure(20, withAttributes({ composure: 5 }))).toBe(36);
  });
});

describe('Strength and Touch', () => {
  it('Strength adds range, less than Arm', () => {
    const strong = { ...beginnerCharacter, attributes: { ...beginnerCharacter.attributes, strength: 4 } };
    expect(rangeAdjustment(strong)).toBe(6);
    expect(playerFromCharacter(strong).maxRange).toBe(playerFromCharacter(beginnerCharacter).maxRange + 6);
    const feeble = { ...beginnerCharacter, attributes: { ...beginnerCharacter.attributes, strength: 0 } };
    expect(rangeAdjustment(feeble)).toBe(-6);
    const arm = { ...beginnerCharacter, attributes: { ...beginnerCharacter.attributes, arm: 4 } };
    expect(rangeAdjustment(arm)).toBeGreaterThan(rangeAdjustment(strong));
  });

  it('Touch helps around the trees', () => {
    const touchy = playerFromCharacter({
      ...beginnerCharacter,
      attributes: { ...beginnerCharacter.attributes, touch: 5 },
    });
    expect(touchy.rules?.some((rule) => rule.roll === 'tree' && rule.value === 6)).toBe(true);
  });
});
