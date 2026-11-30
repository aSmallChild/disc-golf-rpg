import type { Tag, TagTable } from './tags.ts';

/** The roll kinds the sim has today (`RollKind` in `modifiers.ts`). They become `roll/<name>` and stat tags. */
export const rollNames = ['release', 'scatter', 'tree', 'landing', 'roll', 'putt'] as const;
export const statKinds = ['chance', 'distance', 'scatter'] as const;

/**
 * Stats are tags too, so one effect can aim at a family (`chance`) or one member (`chance/putt`).
 * Generated, so a new roll name gets its stats without a second edit.
 */
const statTags: readonly Tag[] = statKinds.flatMap((kind) => [
  kind,
  ...rollNames.map((roll) => `${kind}/${roll}`),
]);

/**
 * Every tag the content may use. Adding one is adding a line here, so a typo in an effect is caught
 * by `unknownTags` and by the vocabulary test instead of silently never matching.
 * Prototype list: it covers what the first migrated effects need.
 */
export const vocabulary: readonly Tag[] = [
  ...statTags,
  'roll',
  ...rollNames.map((name) => `roll/${name}`),
  'shot',
  'shot/standard',
  'shot/planned',
  'shot/drive',
  'shot/upshot',
  'shot/putt',
  'shot/backhand',
  'shot/forehand',
  'disc',
  'disc/putter',
  'disc/midrange',
  'disc/driver',
  'disc/understable',
  'disc/overstable',
  'ground',
  'ground/fairway',
  'ground/rough',
  'ground/water',
  'weather',
  'weather/rain',
  'weather/rain/light',
  'weather/rain/heavy',
  'weather/dry',
  'weather/sun',
  'weather/hot',
  'weather/cold',
  'weather/wind',
  'weather/wind/strong',
  'time',
  'time/day',
  'time/dusk',
  'time/night',
  'state',
  'state/tilt',
  'state/tilt/high',
  'state/nerve',
  'state/nerve/high',
  'prep',
  'prep/chalk-up',
  'prep/wind-read',
  'prep/range-find',
  'cost',
  'cost/ap',
  'unlock',
  'unlock/planned-shot',
  'unlock/planned-shot/putt',
  'unlock/planned-shot/upshot',
  'unlock/planned-shot/drive',
];

export const tagTable: TagTable = {
  implies: {
    // A putter flies understable, so effects about understable discs cover it.
    'disc/putter': ['disc/understable'],
  },
};

const known = new Set(vocabulary);

/** The tags in `tags` that are not in the vocabulary. */
export const unknownTags = (tags: readonly Tag[]): readonly Tag[] => tags.filter((tag) => !known.has(tag));
