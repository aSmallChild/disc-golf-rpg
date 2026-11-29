import { describe, expect, it } from 'vitest';
import type { Grid, Surface } from './index.ts';
import {
  coloursFromSurfaceGrid,
  greyFromGrid,
  gridFromGrey,
  type RawImage,
  surfaceGridFromColours,
} from './layers.ts';
import { decodePng, encodePng } from './test-support/png.ts';

const palette = { '#7a8f5a': 'fairway', '#c2b280': 'sand' } as const;

const image = (
  width: number,
  height: number,
  rgb: readonly (readonly [number, number, number])[],
): RawImage => ({
  width,
  height,
  pixels: rgb.flatMap(([r, g, b]) => [r, g, b, 255]),
});

describe('gridFromGrey', () => {
  it('maps grey values to metres with scale and offset', () => {
    const grid = gridFromGrey(
      image(2, 1, [
        [0, 0, 0],
        [100, 100, 100],
      ]),
      0.1,
      -1,
      2,
    );
    expect(grid.values[0]).toBeCloseTo(-1);
    expect(grid.values[1]).toBeCloseTo(9);
    expect(grid).toMatchObject({ columns: 2, rows: 1, cellSize: 2 });
  });

  it('round-trips a small grid through an image and a PNG file', () => {
    const grid: Grid<number> = { columns: 3, rows: 2, cellSize: 2, values: [0, 0.5, 1.2, 6, 12.3, 25.5] };
    const decoded = decodePng(encodePng(greyFromGrid(grid, 0.1, 0)));
    const back = gridFromGrey(decoded, 0.1, 0, 2);
    expect(back.values.map((value) => Math.round(value * 10) / 10)).toEqual(grid.values);
  });

  it('clamps heights outside the 8-bit range', () => {
    const grid: Grid<number> = { columns: 2, rows: 1, cellSize: 1, values: [-5, 100] };
    expect(gridFromGrey(greyFromGrid(grid, 0.1, 0), 0.1, 0, 1).values).toEqual([0, 25.5]);
  });
});

describe('surfaceGridFromColours', () => {
  it('maps palette colours to surfaces', () => {
    const result = surfaceGridFromColours(
      image(2, 1, [
        [0x7a, 0x8f, 0x5a],
        [0xc2, 0xb2, 0x80],
      ]),
      palette,
      2,
    );
    expect(result).toEqual({
      ok: true,
      value: { columns: 2, rows: 1, cellSize: 2, values: ['fairway', 'sand'] },
    });
  });

  it('names an unknown colour and where it first appears', () => {
    const result = surfaceGridFromColours(
      image(2, 2, [
        [0x7a, 0x8f, 0x5a],
        [255, 0, 255],
        [0x7a, 0x8f, 0x5a],
        [255, 0, 255],
      ]),
      palette,
      2,
    );
    expect(result).toEqual({
      ok: false,
      errors: ['unknown surface colour #ff00ff at pixel (1, 0), 2 pixels in all'],
    });
  });

  it('round-trips surfaces through colours', () => {
    const grid: Grid<Surface> = { columns: 2, rows: 1, cellSize: 2, values: ['sand', 'fairway'] };
    const coloured = coloursFromSurfaceGrid(grid, palette);
    expect(coloured.ok && surfaceGridFromColours(coloured.value, palette, 2)).toEqual({
      ok: true,
      value: grid,
    });
  });

  it('refuses to write a surface the palette has no colour for', () => {
    const grid: Grid<Surface> = { columns: 1, rows: 1, cellSize: 2, values: ['ice'] };
    expect(coloursFromSurfaceGrid(grid, palette)).toEqual({
      ok: false,
      errors: ['palette has no colour for surface "ice"'],
    });
  });
});
