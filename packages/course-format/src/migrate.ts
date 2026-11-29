import { COURSE_FORMAT_VERSION } from './index.ts';
import { fail, ok, type Result } from './result.ts';

export type RawCourse = Readonly<Record<string, unknown>>;

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const withDefault = (hole: unknown, key: string, fallback: unknown): unknown =>
  isRecord(hole) && !(key in hole) ? { ...hole, [key]: fallback } : hole;

/**
 * One step per version: `migrations[n]` turns a version n file into a version n + 1 file.
 * Works on raw JSON, before validation, so old files load without hand edits.
 */
const migrations: Readonly<Record<number, (raw: RawCourse) => RawCourse>> = {
  // v1 -> v2 (CG-F1): holes gain out-of-bounds polygons, buildings and bushes.
  1: (raw) => ({
    ...raw,
    formatVersion: 2,
    holes: Array.isArray(raw.holes)
      ? raw.holes.map((hole) =>
          ['outOfBounds', 'buildings', 'bushes'].reduce((next, key) => withDefault(next, key, []), hole),
        )
      : raw.holes,
  }),
};

/** Brings a raw `course.json` object up to `COURSE_FORMAT_VERSION`. */
export const migrate = (raw: unknown): Result<RawCourse> => {
  if (!isRecord(raw)) return fail('course.json must be a JSON object');
  const version = raw.formatVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return fail('formatVersion must be a whole number of 1 or more');
  }
  if (version > COURSE_FORMAT_VERSION) {
    return fail(
      `formatVersion ${version} is newer than this game understands (latest is ${COURSE_FORMAT_VERSION})`,
    );
  }
  const upgrade = (current: RawCourse, from: number): Result<RawCourse> => {
    if (from === COURSE_FORMAT_VERSION) return ok(current);
    const step = migrations[from];
    return step ? upgrade(step(current), from + 1) : fail(`no migration from formatVersion ${from}`);
  };
  return upgrade(raw, version);
};
