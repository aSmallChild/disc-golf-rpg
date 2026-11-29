import type { Grid, Surface } from '../index.ts';
import { coloursFromSurfaceGrid, greyFromGrid, type RawImage, type SurfacePalette } from '../layers.ts';

export const fixturePalette: SurfacePalette = {
  '#7a8f5a': 'fairway',
  '#5f7048': 'rough',
  '#c2b280': 'sand',
};

const columns = 11;
const rows = 11;
const cellSize = 2;

/** A gentle slope, 0 m at row 0 to 1 m at the last row. */
const slope: Grid<number> = {
  columns,
  rows,
  cellSize,
  values: Array.from({ length: columns * rows }, (_, index) => Math.floor(index / columns) / 10),
};

const ground: Grid<Surface> = {
  columns,
  rows,
  cellSize,
  values: Array.from({ length: columns * rows }, (_, index) => (index % columns === 0 ? 'rough' : 'fairway')),
};

/** Raw `course.json` for a one-hole course, as a plain object that tests can break on purpose. */
export const fixtureRaw = () => ({
  formatVersion: 2,
  id: 'fixture',
  name: 'Fixture Course',
  surfacePalette: fixturePalette,
  holes: [
    {
      id: 'h1',
      par: 3,
      tee: [10, 18],
      basket: [10, 2],
      cellSize,
      height: { file: 'h1.height.png', scale: 0.1 },
      surface: { file: 'h1.surface.png' },
      trees: [
        {
          id: 'pine-1',
          position: [4, 10],
          trunk: { radius: 0.3, height: 6 },
          canopy: { radius: 3, base: 1.5, top: 12, density: 0.7 },
        },
        {
          id: 'oak-1',
          position: [16, 8],
          trunk: { radius: 0.4, height: 5 },
          canopy: { shape: 'round', radius: 4, base: 3, top: 10, density: 0.5 },
        },
      ],
      regions: [
        {
          id: 'centre',
          label: 'Centre',
          polygon: [
            [6, 6],
            [14, 6],
            [14, 14],
            [6, 14],
          ],
        },
      ],
      outOfBounds: [
        {
          id: 'pond',
          polygon: [
            [0, 0],
            [3, 0],
            [3, 3],
          ],
        },
      ],
      buildings: [
        {
          id: 'shed',
          polygon: [
            [17, 1],
            [19, 1],
            [19, 3],
            [17, 3],
          ],
          height: 2.5,
        },
      ],
      bushes: [{ id: 'bush-1', position: [8, 12], radius: 1, height: 1.2, density: 0.6 }],
    },
  ],
});

const surfaceImage = (): RawImage => {
  const result = coloursFromSurfaceGrid(ground, fixturePalette);
  if (!result.ok) throw new Error(result.errors.join('; '));
  return result.value;
};

export const fixtureImages = (): ReadonlyMap<string, RawImage> =>
  new Map([
    ['h1.height.png', greyFromGrid(slope, 0.1, 0)],
    ['h1.surface.png', surfaceImage()],
  ]);
