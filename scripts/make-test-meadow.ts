/**
 * One-off: writes courses/test-meadow/ (course.json plus one height and one surface PNG per hole).
 * Run it once with `node scripts/make-test-meadow.ts`, then edit the files by hand.
 * Hole 1 is the old hard-coded test hole. Holes 2 and 3 are new.
 * Running it again overwrites hand edits, so don't.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Grid, Surface } from '../packages/course-format/src/index.ts';
import { coloursFromSurfaceGrid, greyFromGrid } from '../packages/course-format/src/layers.ts';
import { encodePng } from '../packages/course-format/src/test-support/png.ts';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'courses', 'test-meadow');

/** Real-life, muted. Every surface the format knows has a colour so hand edits can use any of them. */
const surfacePalette: Readonly<Record<string, Surface>> = {
  '#7a8f5a': 'fairway',
  '#5f7048': 'rough',
  '#6b7a3f': 'tall-grass',
  '#a09a62': 'dry-grass',
  '#7d7a72': 'rocky',
  '#5f7f8f': 'water',
  '#c3d3d8': 'ice',
  '#6b5a44': 'mud',
  '#c2b280': 'sand',
  '#9c8f78': 'path',
  '#4a4a4a': 'asphalt',
  '#8f8b84': 'gravel',
  '#7a5f45': 'dirt',
  '#8a6a3a': 'leaf-litter',
};

const pine = (id: string, position: readonly [number, number]) => ({
  id,
  position,
  trunk: { radius: 0.3, height: 6 },
  canopy: { shape: 'cone', radius: 3.5, base: 1.5, top: 17, density: 0.75 },
});

const oak = (id: string, position: readonly [number, number]) => ({
  id,
  position,
  trunk: { radius: 0.45, height: 6 },
  canopy: { shape: 'round', radius: 6.5, base: 3.2, top: 13, density: 0.5 },
});

/** Hand-drawn rings are octagons: enough to read as round, still easy to edit by hand. */
const octagon = ([cx, cz]: readonly [number, number], radius: number) =>
  Array.from({ length: 8 }, (_, index) => {
    const angle = (index * Math.PI) / 4 + Math.PI / 8;
    return [round1(cx + Math.cos(angle) * radius), round1(cz + Math.sin(angle) * radius)];
  });

const round1 = (value: number) => Math.round(value * 10) / 10;

const grid = <T>(
  columns: number,
  rows: number,
  cellSize: number,
  at: (column: number, row: number) => T,
): Grid<T> => ({
  columns,
  rows,
  cellSize,
  values: Array.from({ length: columns * rows }, (_, index) =>
    at(index % columns, Math.floor(index / columns)),
  ),
});

type HoleSpec = {
  readonly json: Record<string, unknown>;
  readonly elevation: Grid<number>;
  readonly surface: Grid<Surface>;
};

const heightScale = 0.1;

const hole = (
  id: string,
  par: number,
  tee: readonly [number, number],
  basket: readonly [number, number],
  elevation: Grid<number>,
  surface: Grid<Surface>,
  content: Record<string, unknown>,
): HoleSpec => ({
  elevation,
  surface,
  json: {
    id,
    par,
    tee,
    basket,
    cellSize: elevation.cellSize,
    height: { file: `${id}.height.png`, scale: heightScale },
    surface: { file: `${id}.surface.png` },
    ...content,
  },
});

// Hole 1: the old test hole. A hill beside the fairway, two kinds of tree.
const hill = (column: number, row: number) => 6 * Math.exp(-((column - 28) ** 2 + (row - 35) ** 2) / 120);

const hole1 = hole(
  'hole-1',
  3,
  [40, 150],
  [40, 12],
  grid(41, 81, 2, hill),
  grid(41, 81, 2, () => 'fairway' as const),
  {
    trees: [
      pine('pine-1', [30, 70]),
      oak('oak-1', [46, 92]),
      pine('pine-2', [22, 110]),
      oak('oak-2', [54, 54]),
      pine('pine-3', [18, 40]),
      oak('oak-3', [32, 132]),
      pine('pine-4', [62, 128]),
    ],
    regions: [
      { id: 'circle-1', label: 'Circle 1', polygon: octagon([40, 12], 10) },
      { id: 'hill', label: 'Top of the hill', polygon: octagon([56, 70], 9) },
      {
        id: 'short',
        label: 'Short of the basket',
        polygon: [
          [26, 24],
          [54, 24],
          [56, 44],
          [24, 44],
        ],
      },
      {
        id: 'left',
        label: 'Left of the pines',
        polygon: [
          [4, 46],
          [15, 46],
          [17, 100],
          [6, 100],
        ],
      },
      {
        id: 'centre',
        label: 'Fairway centre',
        polygon: [
          [28, 48],
          [47, 48],
          [45, 100],
          [32, 100],
        ],
      },
      {
        id: 'layup',
        label: 'Lay-up short',
        polygon: [
          [28, 106],
          [52, 106],
          [52, 126],
          [28, 126],
        ],
      },
    ],
  },
);

// Hole 2: downhill par 3 with a pond on the right and a sand trap behind the basket.
const inPond = (x: number, z: number) => x >= 34 && x <= 52 && z >= 40 && z <= 56;
const hole2 = hole(
  'hole-2',
  3,
  [10, 110],
  [48, 14],
  grid(31, 61, 2, (_, row) => round1(3 * (row / 60) + (row > 20 && row < 30 ? -0.8 : 0))),
  grid(31, 61, 2, (column, row): Surface => {
    const x = column * 2;
    const z = row * 2;
    if (inPond(x, z)) return 'water';
    if (Math.hypot(x - 46, z - 6) < 6) return 'sand';
    if (column < 3 || column > 27) return 'rough';
    return 'fairway';
  }),
  {
    trees: [
      pine('pine-1', [14, 80]),
      oak('oak-1', [30, 96]),
      pine('pine-2', [20, 50]),
      oak('oak-2', [8, 30]),
    ],
    regions: [
      { id: 'circle-1', label: 'Circle 1', polygon: octagon([48, 14], 10) },
      {
        id: 'pond-side',
        label: 'Left of the pond',
        polygon: [
          [14, 36],
          [32, 36],
          [32, 64],
          [14, 64],
        ],
      },
      {
        id: 'lay-up',
        label: 'Lay-up',
        polygon: [
          [14, 70],
          [34, 70],
          [34, 90],
          [14, 90],
        ],
      },
    ],
    outOfBounds: [
      {
        id: 'pond',
        polygon: [
          [34, 40],
          [52, 40],
          [52, 56],
          [34, 56],
        ],
      },
    ],
  },
);

// Hole 3: short uphill par 3 to a raised basket, with a path across the fairway.
const hole3 = hole(
  'hole-3',
  3,
  [24, 92],
  [24, 10],
  grid(25, 51, 2, (column, row) =>
    round1(5 * (1 - row / 50) + 0.8 * Math.exp(-((column - 12) ** 2 + (row - 25) ** 2) / 30)),
  ),
  grid(25, 51, 2, (column, row): Surface => {
    if (row >= 28 && row <= 29) return 'path';
    if (column < 2 || column > 22) return 'tall-grass';
    return 'fairway';
  }),
  {
    trees: [
      oak('oak-1', [12, 60]),
      pine('pine-1', [36, 40]),
      pine('pine-2', [10, 24]),
      oak('oak-2', [40, 80]),
    ],
    regions: [
      { id: 'circle-1', label: 'Circle 1', polygon: octagon([24, 10], 10) },
      { id: 'mound', label: 'The mound', polygon: octagon([24, 50], 7) },
      {
        id: 'right',
        label: 'Right side',
        polygon: [
          [30, 20],
          [44, 20],
          [44, 70],
          [30, 70],
        ],
      },
    ],
  },
);

const holes = [hole1, hole2, hole3];

mkdirSync(outDir, { recursive: true });

for (const { json, elevation, surface } of holes) {
  const id = String(json.id);
  writeFileSync(join(outDir, `${id}.height.png`), encodePng(greyFromGrid(elevation, heightScale, 0)));
  const coloured = coloursFromSurfaceGrid(surface, surfacePalette);
  if (!coloured.ok) throw new Error(coloured.errors.join('; '));
  writeFileSync(join(outDir, `${id}.surface.png`), encodePng(coloured.value));
}

writeFileSync(
  join(outDir, 'course.json'),
  `${JSON.stringify({ formatVersion: 2, id: 'test-meadow', name: 'Test Meadow', surfacePalette, holes: holes.map((spec) => spec.json) }, null, 2)}\n`,
);
console.log(`Wrote ${holes.length} holes to ${outDir}`);
