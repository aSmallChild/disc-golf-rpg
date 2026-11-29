/**
 * Turns the files of `courses/<id>/` into a `Course`, or a list of readable errors.
 *
 * `course.json` (formatVersion 2):
 * ```
 * { formatVersion, id, name,
 *   surfacePalette: { "#7a8f5a": "fairway", ... },
 *   holes: [{ id, par, tee: [x, z], basket: [x, z], cellSize,
 *             height:  { file, scale?, offset? },   // metres = grey * scale + offset (default 0.1, 0)
 *             surface: { file },                    // colours come from surfacePalette
 *             trees, regions, outOfBounds?, buildings?, bushes?, weather? }],
 *   weather? }                          // see WeatherSpec; a hole's fields override the course's
 * ```
 * The layer images are decoded by the loader (an edge module) and passed in by file name.
 */
import {
  type Building,
  type Bush,
  COURSE_FORMAT_VERSION,
  type Course,
  type Hole,
  holeSize,
  type OutOfBounds,
  type Region,
  type Surface,
  surfaces,
  type Tree,
  type Vec2,
  type WeatherSpec,
} from './index.ts';
import { gridFromGrey, type RawImage, type SurfacePalette, surfaceGridFromColours } from './layers.ts';
import { migrate } from './migrate.ts';
import { andThen, combine, combineList, fail, mapResult, ok, type Result } from './result.ts';

type Raw = Readonly<Record<string, unknown>>;

export type ParseResult =
  | { readonly ok: true; readonly course: Course }
  | { readonly ok: false; readonly errors: readonly string[] };

/** 0.1 m steps over 25.5 m in an 8-bit layer. */
export const DEFAULT_HEIGHT_SCALE = 0.1;

const isRecord = (value: unknown): value is Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const field = (raw: unknown, key: string): unknown => (isRecord(raw) ? raw[key] : undefined);

const describe = (value: unknown): string => (value === undefined ? 'missing' : JSON.stringify(value));

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

const numberWhere = (
  raw: unknown,
  where: string,
  check: (value: number) => boolean,
  rule: string,
): Result<number> =>
  isNumber(raw) && check(raw) ? ok(raw) : fail(`${where} must be ${rule} (got ${describe(raw)})`);

const anyNumber = (raw: unknown, where: string) => numberWhere(raw, where, () => true, 'a number');
const positive = (raw: unknown, where: string) =>
  numberWhere(raw, where, (value) => value > 0, 'greater than 0');
const fraction = (raw: unknown, where: string) =>
  numberWhere(raw, where, (value) => value >= 0 && value <= 1, 'between 0 and 1');

const text = (raw: unknown, where: string): Result<string> =>
  typeof raw === 'string' && raw.trim() !== ''
    ? ok(raw)
    : fail(`${where} must be non-empty text (got ${describe(raw)})`);

const vec2 = (raw: unknown, where: string): Result<Vec2> =>
  Array.isArray(raw) && raw.length === 2 && isNumber(raw[0]) && isNumber(raw[1])
    ? ok([raw[0], raw[1]] as const)
    : fail(`${where} must be [x, z] in metres (got ${describe(raw)})`);

/** A ring is closed implicitly (last point joins the first), so it needs 3 or more points. */
const polygon = (raw: unknown, where: string): Result<readonly Vec2[]> => {
  if (!Array.isArray(raw)) return fail(`${where} must be a list of [x, z] points (got ${describe(raw)})`);
  if (raw.length < 3) return fail(`${where} must have 3 or more points to close (got ${raw.length})`);
  return combineList(raw.map((point, index) => vec2(point, `${where} point ${index + 1}`)));
};

/** "tree "pine-1"", or "tree #3" when the id is unusable. Lets an error name what to fix. */
const label = (kind: string, raw: unknown, index: number): string => {
  const id = field(raw, 'id');
  return typeof id === 'string' && id.trim() !== '' ? `${kind} "${id}"` : `${kind} #${index + 1}`;
};

const list = <T>(
  raw: unknown,
  where: string,
  kind: string,
  each: (item: unknown, where: string) => Result<T>,
  fallback?: readonly T[],
): Result<readonly T[]> => {
  if (raw === undefined && fallback) return ok(fallback);
  if (!Array.isArray(raw)) return fail(`${where}: ${kind}s must be a list (got ${describe(raw)})`);
  return combineList(raw.map((item, index) => each(item, `${where}, ${label(kind, item, index)}`)));
};

const noDuplicateIds = <T extends { readonly id: string }>(
  items: readonly T[],
  where: string,
  kind: string,
): Result<readonly T[]> => {
  const seen = new Set<string>();
  const repeated = items.flatMap(({ id }) => (seen.size === seen.add(id).size ? [id] : []));
  return repeated.length === 0
    ? ok(items)
    : fail(...[...new Set(repeated)].map((id) => `${where}: duplicate ${kind} id "${id}"`));
};

const prefixErrors = <T>(result: Result<T>, prefix: string): Result<T> =>
  result.ok ? result : fail(...result.errors.map((error) => `${prefix}: ${error}`));

const canopyShape = (raw: unknown, where: string): Result<'cone' | 'round' | undefined> =>
  raw === undefined || raw === 'cone' || raw === 'round'
    ? ok(raw)
    : fail(`${where} canopy.shape must be "cone" or "round" (got ${describe(raw)})`);

const parseTree = (raw: unknown, where: string): Result<Tree> => {
  const parsed = combine({
    id: text(field(raw, 'id'), `${where} id`),
    position: vec2(field(raw, 'position'), `${where} position`),
    trunk: combine({
      radius: positive(field(field(raw, 'trunk'), 'radius'), `${where} trunk.radius`),
      height: positive(field(field(raw, 'trunk'), 'height'), `${where} trunk.height`),
    }),
    canopy: combine({
      radius: positive(field(field(raw, 'canopy'), 'radius'), `${where} canopy.radius`),
      base: numberWhere(
        field(field(raw, 'canopy'), 'base'),
        `${where} canopy.base`,
        (v) => v >= 0,
        '0 or more',
      ),
      top: anyNumber(field(field(raw, 'canopy'), 'top'), `${where} canopy.top`),
      density: fraction(field(field(raw, 'canopy'), 'density'), `${where} canopy.density`),
      shape: canopyShape(field(field(raw, 'canopy'), 'shape'), where),
    }),
  });
  return andThen(parsed, ({ id, position, trunk, canopy }) =>
    canopy.top > canopy.base
      ? ok({
          id,
          position,
          trunk,
          canopy: {
            ...(canopy.shape ? { shape: canopy.shape } : {}),
            radius: canopy.radius,
            base: canopy.base,
            top: canopy.top,
            density: canopy.density,
          },
        })
      : fail(`${where} canopy.top (${canopy.top}) must be above canopy.base (${canopy.base})`),
  );
};

const parseRegion = (raw: unknown, where: string): Result<Region> =>
  combine({
    id: text(field(raw, 'id'), `${where} id`),
    label: text(field(raw, 'label'), `${where} label`),
    polygon: polygon(field(raw, 'polygon'), `${where} polygon`),
  });

const parseOutOfBounds = (raw: unknown, where: string): Result<OutOfBounds> =>
  combine({
    id: text(field(raw, 'id'), `${where} id`),
    polygon: polygon(field(raw, 'polygon'), `${where} polygon`),
  });

const parseBuilding = (raw: unknown, where: string): Result<Building> =>
  combine({
    id: text(field(raw, 'id'), `${where} id`),
    polygon: polygon(field(raw, 'polygon'), `${where} polygon`),
    height: positive(field(raw, 'height'), `${where} height`),
  });

const parseBush = (raw: unknown, where: string): Result<Bush> =>
  combine({
    id: text(field(raw, 'id'), `${where} id`),
    position: vec2(field(raw, 'position'), `${where} position`),
    radius: positive(field(raw, 'radius'), `${where} radius`),
    height: positive(field(raw, 'height'), `${where} height`),
    density: fraction(field(raw, 'density'), `${where} density`),
  });

const parseWithIds = <T extends { readonly id: string }>(
  raw: unknown,
  where: string,
  kind: string,
  each: (item: unknown, where: string) => Result<T>,
  fallback?: readonly T[],
): Result<readonly T[]> =>
  andThen(list(raw, where, kind, each, fallback), (items) => noDuplicateIds(items, where, kind));

/** Optional weather block. Missing means a calm day. Unknown keys are ignored, bad values are reported. */
const parseWeather = (raw: unknown, where: string): Result<WeatherSpec | undefined> => {
  if (raw === undefined) return ok(undefined);
  if (!isRecord(raw)) return fail(`${where} weather must be an object (got ${describe(raw)})`);
  const optional = (
    key: string,
    check: (value: number) => boolean,
    rule: string,
  ): Result<number | undefined> =>
    raw[key] === undefined ? ok(undefined) : numberWhere(raw[key], `${where} weather.${key}`, check, rule);
  const time = raw.timeOfDay;
  const timeResult: Result<WeatherSpec['timeOfDay']> =
    time === undefined || time === 'day' || time === 'dusk' || time === 'night'
      ? ok(time)
      : fail(`${where} weather.timeOfDay must be "day", "dusk" or "night" (got ${describe(time)})`);
  const parsed = combine({
    windMin: optional('windMin', (v) => v >= 0, '0 or more'),
    windMax: optional('windMax', (v) => v >= 0, '0 or more'),
    prevailingDir: optional('prevailingDir', () => true, 'a number (radians)'),
    rainChance: optional('rainChance', (v) => v >= 0 && v <= 1, 'between 0 and 1'),
    temperatureMin: optional('temperatureMin', () => true, 'a number (degrees C)'),
    temperatureMax: optional('temperatureMax', () => true, 'a number (degrees C)'),
    timeOfDay: timeResult,
  });
  return andThen(parsed, (spec) => {
    if (spec.windMin !== undefined && spec.windMax !== undefined && spec.windMin > spec.windMax) {
      return fail(`${where} weather.windMin must not be more than windMax`);
    }
    if (
      spec.temperatureMin !== undefined &&
      spec.temperatureMax !== undefined &&
      spec.temperatureMin > spec.temperatureMax
    ) {
      return fail(`${where} weather.temperatureMin must not be more than temperatureMax`);
    }
    // Drop absent keys so the spec stays minimal under exactOptionalPropertyTypes.
    return ok(
      Object.fromEntries(Object.entries(spec).filter(([, value]) => value !== undefined)) as WeatherSpec,
    );
  });
};

const layerImage = (images: ReadonlyMap<string, RawImage>, file: string, where: string): Result<RawImage> => {
  const image = images.get(file);
  return image ? ok(image) : fail(`${where}: layer file "${file}" was not loaded`);
};

const parseHole = (
  raw: unknown,
  index: number,
  images: ReadonlyMap<string, RawImage>,
  palette: SurfacePalette,
): Result<Hole> => {
  const where = label('hole', raw, index);
  const height = field(raw, 'height');
  const parsed = combine({
    id: text(field(raw, 'id'), `${where} id`),
    par: numberWhere(
      field(raw, 'par'),
      `${where} par`,
      (v) => Number.isInteger(v) && v >= 1,
      'a whole number, 1 or more',
    ),
    tee: vec2(field(raw, 'tee'), `${where} tee`),
    basket: vec2(field(raw, 'basket'), `${where} basket`),
    cellSize: positive(field(raw, 'cellSize'), `${where} cellSize`),
    heightFile: text(field(height, 'file'), `${where} height.file`),
    heightScale:
      field(height, 'scale') === undefined
        ? ok(DEFAULT_HEIGHT_SCALE)
        : positive(field(height, 'scale'), `${where} height.scale`),
    heightOffset:
      field(height, 'offset') === undefined
        ? ok(0)
        : anyNumber(field(height, 'offset'), `${where} height.offset`),
    surfaceFile: text(field(field(raw, 'surface'), 'file'), `${where} surface.file`),
    trees: parseWithIds(field(raw, 'trees'), where, 'tree', parseTree),
    regions: parseWithIds(field(raw, 'regions'), where, 'region', parseRegion),
    outOfBounds: parseWithIds(field(raw, 'outOfBounds'), where, 'outOfBounds', parseOutOfBounds, []),
    buildings: parseWithIds(field(raw, 'buildings'), where, 'building', parseBuilding, []),
    bushes: parseWithIds(field(raw, 'bushes'), where, 'bush', parseBush, []),
    weather: parseWeather(field(raw, 'weather'), where),
  });

  return andThen(parsed, (fields) => {
    const layers = combine({
      elevation: andThen(layerImage(images, fields.heightFile, where), (image) =>
        ok(gridFromGrey(image, fields.heightScale, fields.heightOffset, fields.cellSize)),
      ),
      surface: andThen(layerImage(images, fields.surfaceFile, where), (image) =>
        prefixErrors(
          surfaceGridFromColours(image, palette, fields.cellSize),
          `${where} surface layer "${fields.surfaceFile}"`,
        ),
      ),
    });
    return andThen(layers, ({ elevation, surface }) => {
      const hole: Hole = {
        id: fields.id,
        par: fields.par,
        tee: fields.tee,
        basket: fields.basket,
        elevation,
        surface,
        trees: fields.trees,
        regions: fields.regions,
        outOfBounds: fields.outOfBounds,
        buildings: fields.buildings,
        bushes: fields.bushes,
        ...(fields.weather ? { weather: fields.weather } : {}),
      };
      const [width, depth] = holeSize(hole);
      const inside = ([x, z]: Vec2) => x >= 0 && x <= width && z >= 0 && z <= depth;
      const problems = [
        ...(elevation.columns < 2 || elevation.rows < 2
          ? [`${where}: height layer must be at least 2 x 2 pixels`]
          : []),
        ...(surface.columns !== elevation.columns || surface.rows !== elevation.rows
          ? [
              `${where}: surface layer is ${surface.columns} x ${surface.rows} pixels but the height layer is ${elevation.columns} x ${elevation.rows}`,
            ]
          : []),
        ...(inside(hole.tee)
          ? []
          : [`${where}: tee [${hole.tee}] is outside the grid (0 to ${width} m by 0 to ${depth} m)`]),
        ...(inside(hole.basket)
          ? []
          : [`${where}: basket [${hole.basket}] is outside the grid (0 to ${width} m by 0 to ${depth} m)`]),
      ];
      return problems.length === 0 ? ok(hole) : fail(...problems);
    });
  });
};

const HEX_COLOUR = /^#[0-9a-f]{6}$/i;

const parsePalette = (raw: unknown): Result<SurfacePalette> => {
  if (!isRecord(raw))
    return fail(`surfacePalette must map "#rrggbb" colours to surfaces (got ${describe(raw)})`);
  const entries = Object.entries(raw).map(([colour, surface]): Result<readonly [string, Surface]> => {
    if (!HEX_COLOUR.test(colour)) return fail(`surfacePalette colour "${colour}" must look like #rrggbb`);
    const known = surfaces.find((name) => name === surface);
    return known
      ? ok([colour.toLowerCase(), known] as const)
      : fail(
          `surfacePalette ${colour}: unknown surface ${describe(surface)} (known: ${surfaces.join(', ')})`,
        );
  });
  return mapResult(combineList(entries), (pairs) => Object.fromEntries(pairs));
};

/** File names of every layer image a raw `course.json` mentions, so the loader knows what to fetch. */
export const layerFiles = (raw: unknown): readonly string[] => {
  const holes = field(raw, 'holes');
  const files = Array.isArray(holes)
    ? holes.flatMap((hole) => [field(field(hole, 'height'), 'file'), field(field(hole, 'surface'), 'file')])
    : [];
  return [...new Set(files.filter((file): file is string => typeof file === 'string'))];
};

const parseHoles = (
  raw: unknown,
  images: ReadonlyMap<string, RawImage>,
  palette: SurfacePalette,
): Result<readonly Hole[]> =>
  !Array.isArray(raw) || raw.length === 0
    ? fail('holes must be a list with at least one hole')
    : andThen(combineList(raw.map((hole, index) => parseHole(hole, index, images, palette))), (holes) =>
        noDuplicateIds(holes, 'course', 'hole'),
      );

/**
 * Validates a raw `course.json` plus its decoded layers. Every problem is reported, naming hole and field.
 * Holes are only checked once the course header and palette are valid, since they depend on the palette.
 */
export const parseCourse = (raw: unknown, images: ReadonlyMap<string, RawImage>): ParseResult => {
  const result = andThen(migrate(raw), (current) =>
    andThen(
      combine({
        id: text(field(current, 'id'), 'course id'),
        name: text(field(current, 'name'), 'course name'),
        palette: parsePalette(field(current, 'surfacePalette')),
        weather: parseWeather(field(current, 'weather'), 'course'),
      }),
      ({ id, name, palette, weather }) =>
        mapResult(
          parseHoles(field(current, 'holes'), images, palette),
          (holes): Course => ({
            formatVersion: COURSE_FORMAT_VERSION,
            id,
            name,
            holes,
            ...(weather ? { weather } : {}),
          }),
        ),
    ),
  );
  return result.ok ? { ok: true, course: result.value } : { ok: false, errors: result.errors };
};
