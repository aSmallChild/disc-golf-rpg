import type { Grid, Surface } from './index.ts';
import { fail, ok, type Result } from './result.ts';

/** Decoded pixels, RGBA, row-major, 8 bits per channel. The loader (an edge module) produces these. */
export type RawImage = {
  readonly width: number;
  readonly height: number;
  readonly pixels: ArrayLike<number>;
};

/** Surface colours as `#rrggbb` (lower case), declared in `course.json`. */
export type SurfacePalette = Readonly<Record<string, Surface>>;

const clampByte = (value: number) => Math.min(255, Math.max(0, Math.round(value)));

const hex = (value: number) => value.toString(16).padStart(2, '0');

const colourAt = (image: RawImage, index: number): string =>
  `#${hex(image.pixels[index * 4] ?? 0)}${hex(image.pixels[index * 4 + 1] ?? 0)}${hex(image.pixels[index * 4 + 2] ?? 0)}`;

const pixelCount = (image: RawImage) => image.width * image.height;

/** Grey-scale image to metres. Reads the red channel: metres = value * scale + offset. */
export const gridFromGrey = (
  image: RawImage,
  scale: number,
  offset: number,
  cellSize: number,
): Grid<number> => ({
  columns: image.width,
  rows: image.height,
  cellSize,
  values: Array.from(
    { length: pixelCount(image) },
    (_, index) => (image.pixels[index * 4] ?? 0) * scale + offset,
  ),
});

/** The inverse of `gridFromGrey`, rounded to the nearest 8-bit step. Used by tools that write layers. */
export const greyFromGrid = (grid: Grid<number>, scale: number, offset: number): RawImage => ({
  width: grid.columns,
  height: grid.rows,
  pixels: grid.values.flatMap((metres) => {
    const level = clampByte((metres - offset) / scale);
    return [level, level, level, 255];
  }),
});

/** Colour-coded image to surfaces. Every colour must be in the palette; unknown ones are named. */
export const surfaceGridFromColours = (
  image: RawImage,
  palette: SurfacePalette,
  cellSize: number,
): Result<Grid<Surface>> => {
  const colours = Array.from({ length: pixelCount(image) }, (_, index) => colourAt(image, index));
  const unknown = colours.flatMap((colour, index) => (colour in palette ? [] : [{ colour, index }]));
  if (unknown.length > 0) {
    const firstByColour = new Map(
      unknown.map(({ colour, index }) => [colour, index]).reverse() as [string, number][],
    );
    const messages = [...firstByColour].slice(0, 3).map(([colour, index]) => {
      const count = unknown.filter((entry) => entry.colour === colour).length;
      return `unknown surface colour ${colour} at pixel (${index % image.width}, ${Math.floor(index / image.width)}), ${count} pixel${count === 1 ? '' : 's'} in all`;
    });
    return fail(...messages);
  }
  return ok({
    columns: image.width,
    rows: image.height,
    cellSize,
    values: colours.map((colour) => palette[colour] as Surface),
  });
};

/** The inverse of `surfaceGridFromColours`. Fails for a surface the palette has no colour for. */
export const coloursFromSurfaceGrid = (grid: Grid<Surface>, palette: SurfacePalette): Result<RawImage> => {
  const colourOf = new Map(Object.entries(palette).map(([colour, surface]) => [surface, colour]));
  const missing = [...new Set(grid.values.filter((surface) => !colourOf.has(surface)))];
  if (missing.length > 0)
    return fail(...missing.map((surface) => `palette has no colour for surface "${surface}"`));
  return ok({
    width: grid.columns,
    height: grid.rows,
    pixels: grid.values.flatMap((surface) => {
      const colour = colourOf.get(surface) ?? '#000000';
      return [
        Number.parseInt(colour.slice(1, 3), 16),
        Number.parseInt(colour.slice(3, 5), 16),
        Number.parseInt(colour.slice(5, 7), 16),
        255,
      ];
    }),
  });
};
