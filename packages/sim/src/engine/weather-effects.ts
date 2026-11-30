import type { Perception } from '../attributes.ts';
import type { RollContext } from '../modifiers.ts';
import { perceptionWith } from '../prep.ts';
import { weatherTuning as tune } from '../tuning.ts';
import { windModifiers } from '../weather.ts';
import { effectsFromModifiers } from './adapter.ts';
import type { Effect, TagMatch } from './effect.ts';
import type { Tag } from './tags.ts';

/**
 * Weather as effects. Rain and light depend only on the situation tags, so they are plain data
 * (`weatherRules`). Wind depends on the hole, the lie and the throw direction, so it is worked out
 * per throw and returned as effects too.
 */

const rule = (
  id: string,
  stat: Tag,
  when: TagMatch,
  label: string,
  change: { readonly add?: number; readonly scale?: number },
): Effect => ({
  id,
  source: { type: 'weather', id },
  hook: 'modify',
  when,
  label,
  change:
    change.add !== undefined
      ? { type: 'add', stat, value: change.add }
      : { type: 'scale', stat, percent: change.scale ?? 0 },
});

const rainLevels = [
  { tag: 'weather/rain/light', level: 1, word: 'Rain' },
  { tag: 'weather/rain/heavy', level: 2, word: 'Heavy rain' },
] as const;

/**
 * What the player can make of the weather decides how the breakdown names it, never the numbers
 * (`ideas/weather.md`): with no perception the label admits it is a guess.
 */
const rainLabel = (perception: Perception, word: string, effect: string): string =>
  perception === 0 ? "Maybe rain (you can't tell)" : `${perception === 1 ? 'Rain' : word} (${effect})`;

export const weatherRules = (perception: Perception): readonly Effect[] => [
  ...rainLevels.flatMap(({ tag, level, word }) => [
    rule(
      `weather:rain#release#${level}`,
      'chance/release',
      { all: [tag] },
      rainLabel(perception, word, 'slippery grip'),
      { add: -tune.rainRelease * level },
    ),
    rule(
      `weather:rain#putt#${level}`,
      'chance/putt',
      { all: [tag] },
      rainLabel(perception, word, 'slippery grip'),
      { add: -tune.rainPutt * level },
    ),
    rule(
      `weather:rain#roll#${level}`,
      'distance/roll',
      { all: [tag] },
      rainLabel(perception, word, 'wet ground, shorter roll'),
      { scale: tune.rainRollOut * level },
    ),
  ]),
  ...(
    [
      { tag: 'time/dusk', label: 'Dusk (poor light)', release: tune.duskRelease, putt: tune.duskPutt },
      {
        tag: 'time/night',
        label: 'Night (can barely see)',
        release: tune.nightRelease,
        putt: tune.nightPutt,
      },
    ] as const
  ).flatMap(({ tag, label, release, putt }) => {
    const shown = perception === 0 ? "Light (you can't tell)" : label;
    return [
      rule(`weather:light#release#${tag}`, 'chance/release', { all: [tag] }, shown, { add: -release }),
      rule(`weather:light#putt#${tag}`, 'chance/putt', { all: [tag] }, shown, { add: -putt }),
    ];
  }),
];

/** Every weather effect for one throw. Wind is the only part that needs the throw itself. */
export const weatherEffects = (ctx: RollContext): readonly Effect[] => [
  ...weatherRules(perceptionWith(ctx.player, ctx.env.prep)),
  ...effectsFromModifiers(windModifiers(ctx)),
];
