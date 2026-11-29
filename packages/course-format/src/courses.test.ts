import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { RawImage } from './layers.ts';
import { decodePng } from './test-support/png.ts';
import { layerFiles, parseCourse } from './validate.ts';

/** Guards the files in `courses/`: a hand edit that breaks one fails here, not in the browser. */
const coursesDir = join(import.meta.dirname, '..', '..', '..', 'courses');

const courseIds = readdirSync(coursesDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const load = (id: string) => {
  const raw: unknown = JSON.parse(readFileSync(join(coursesDir, id, 'course.json'), 'utf8'));
  const images = new Map<string, RawImage>(
    layerFiles(raw).map((file) => [file, decodePng(readFileSync(join(coursesDir, id, file)))]),
  );
  return parseCourse(raw, images);
};

describe('courses/', () => {
  it('has at least one course', () => {
    expect(courseIds.length).toBeGreaterThan(0);
  });

  it.each(courseIds)('%s parses without errors', (id) => {
    const result = load(id);
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it('test-meadow has three holes whose ids are unique', () => {
    const result = load('test-meadow');
    expect(result.ok && result.course.holes.map((hole) => hole.id)).toEqual(['hole-1', 'hole-2', 'hole-3']);
  });

  it('test-meadow hole 1 keeps the hill from the old test hole', () => {
    const result = load('test-meadow');
    const hole = result.ok ? result.course.holes[0] : undefined;
    const top = Math.max(...(hole?.elevation.values ?? [0]));
    expect(top).toBeGreaterThan(5.5);
    expect(top).toBeLessThanOrEqual(6);
  });
});
