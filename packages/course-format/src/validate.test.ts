import { describe, expect, it } from 'vitest';
import { COURSE_FORMAT_VERSION, elevationAt, surfaceDiscWear } from './index.ts';
import { fixtureImages, fixtureRaw } from './test-support/fixture.ts';
import { layerFiles, parseCourse } from './validate.ts';

// biome-ignore lint/suspicious/noExplicitAny: tests edit a raw file loosely to break one thing at a time
type Loose = Record<string, any>;

/** The fixture with one change applied to its only hole. */
const withHole = (change: (hole: Loose) => void): unknown => {
  const raw = fixtureRaw() as Loose;
  change(raw.holes[0]);
  return raw;
};

const errorsOf = (raw: unknown): readonly string[] => {
  const result = parseCourse(raw, fixtureImages());
  return result.ok ? [] : result.errors;
};

describe('parseCourse', () => {
  it('accepts a valid course', () => {
    const result = parseCourse(fixtureRaw(), fixtureImages());
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const [hole] = result.course.holes;
    expect(result.course).toMatchObject({ formatVersion: COURSE_FORMAT_VERSION, id: 'fixture' });
    expect(hole?.elevation).toMatchObject({ columns: 11, rows: 11, cellSize: 2 });
    expect(hole && elevationAt(hole, [0, 20])).toBeCloseTo(1);
    expect(hole?.surface.values[0]).toBe('rough');
    expect(hole?.trees.map((tree) => tree.canopy.shape)).toEqual([undefined, 'round']);
    expect(hole?.bushes).toHaveLength(1);
  });

  it('migrates a version 1 file by adding the new lists', () => {
    const v1 = fixtureRaw() as Loose;
    v1.formatVersion = 1;
    for (const key of ['outOfBounds', 'buildings', 'bushes']) delete v1.holes[0][key];
    const result = parseCourse(v1, fixtureImages());
    expect(result.ok && result.course.holes[0]?.outOfBounds).toEqual([]);
    expect(result.ok && result.course.formatVersion).toBe(2);
  });

  it('reports a version this game does not know', () => {
    const raw = { ...fixtureRaw(), formatVersion: 99 };
    expect(errorsOf(raw)).toEqual([expect.stringContaining('formatVersion 99 is newer')]);
  });

  it('reports a missing or invalid version', () => {
    expect(errorsOf({ ...fixtureRaw(), formatVersion: undefined })).toEqual([
      expect.stringContaining('formatVersion must be a whole number'),
    ]);
    expect(errorsOf('nope')).toEqual(['course.json must be a JSON object']);
  });

  it('reports a basket outside the grid, naming the hole and field', () => {
    const errors = errorsOf(withHole((hole) => (hole.basket = [100, 2])));
    expect(errors).toEqual(['hole "h1": basket [100,2] is outside the grid (0 to 20 m by 0 to 20 m)']);
  });

  it('reports an open polygon', () => {
    const errors = errorsOf(
      withHole(
        (hole) =>
          (hole.regions[0].polygon = [
            [1, 1],
            [2, 2],
          ]),
      ),
    );
    expect(errors).toEqual([
      'hole "h1", region "centre" polygon must have 3 or more points to close (got 2)',
    ]);
  });

  it('reports a duplicate tree id', () => {
    const errors = errorsOf(withHole((hole) => (hole.trees[1].id = 'pine-1')));
    expect(errors).toEqual(['hole "h1": duplicate tree id "pine-1"']);
  });

  it('reports a par below 1', () => {
    expect(errorsOf(withHole((hole) => (hole.par = 0)))).toEqual([
      'hole "h1" par must be a whole number, 1 or more (got 0)',
    ]);
  });

  it('reports every problem at once', () => {
    const errors = errorsOf(
      withHole((hole) => {
        hole.par = 0;
        hole.trees[0].trunk.radius = -1;
        delete hole.regions[0].label;
      }),
    );
    expect(errors).toHaveLength(3);
    expect(errors.join('\n')).toContain('tree "pine-1" trunk.radius');
    expect(errors.join('\n')).toContain('region "centre" label');
  });

  it('reports a canopy whose top is not above its base', () => {
    const errors = errorsOf(withHole((hole) => (hole.trees[0].canopy.top = 1)));
    expect(errors).toEqual(['hole "h1", tree "pine-1" canopy.top (1) must be above canopy.base (1.5)']);
  });

  it('reports a layer that was not loaded', () => {
    const result = parseCourse(fixtureRaw(), new Map());
    expect(result).toEqual({
      ok: false,
      errors: [
        'hole "h1": layer file "h1.height.png" was not loaded',
        'hole "h1": layer file "h1.surface.png" was not loaded',
      ],
    });
  });

  it('reports layers of different sizes', () => {
    const images = new Map(fixtureImages());
    images.set('h1.surface.png', { width: 2, height: 2, pixels: new Array(16).fill(0) });
    const result = parseCourse(fixtureRaw(), images);
    expect(result.ok).toBe(false);
  });

  it('reports a surface colour missing from the palette, naming the layer', () => {
    const raw = fixtureRaw() as Loose;
    raw.surfacePalette = { '#7a8f5a': 'fairway' };
    const errors = errorsOf(raw);
    expect(errors[0]).toContain('hole "h1" surface layer "h1.surface.png": unknown surface colour #5f7048');
  });

  it('reports a palette entry with an unknown surface', () => {
    const raw = fixtureRaw() as Loose;
    raw.surfacePalette = { '#7a8f5a': 'lava' };
    expect(errorsOf(raw)).toEqual([expect.stringContaining('unknown surface "lava"')]);
  });
});

describe('layerFiles', () => {
  it('lists each layer file once', () => {
    expect(layerFiles(fixtureRaw())).toEqual(['h1.height.png', 'h1.surface.png']);
  });

  it('ignores a malformed file', () => {
    expect(layerFiles({ holes: 'no' })).toEqual([]);
  });
});

describe('surfaceDiscWear', () => {
  it('gives the new hard surfaces a wear value', () => {
    expect(surfaceDiscWear.asphalt).toBeGreaterThan(surfaceDiscWear.gravel);
    expect(surfaceDiscWear.gravel).toBeGreaterThan(surfaceDiscWear.dirt);
  });
});
