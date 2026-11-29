/** Small flat course for tests. Not exported from the package. */
import type { Course, Hole } from '@dgrpg/course-format';
import { COURSE_FORMAT_VERSION } from '@dgrpg/course-format';

export const flatHole = (id: string, par = 3): Hole => {
  const columns = 31;
  const rows = 81;
  const cellSize = 2;
  return {
    id,
    par,
    tee: [30, 150],
    basket: [30, 20],
    elevation: { columns, rows, cellSize, values: Array.from({ length: columns * rows }, () => 0) },
    surface: {
      columns,
      rows,
      cellSize,
      values: Array.from({ length: columns * rows }, () => 'fairway' as const),
    },
    trees: [],
    outOfBounds: [],
    buildings: [],
    bushes: [],
    regions: [],
  };
};

export const flatCourse = (holes = 2): Course => ({
  formatVersion: COURSE_FORMAT_VERSION,
  id: 'flat-course',
  name: 'Flat course',
  holes: Array.from({ length: holes }, (_, index) => flatHole(`h${index + 1}`)),
});
