/**
 * Edge module: fetches a course's files, decodes the layer PNGs in the browser, and hands
 * everything to the pure `parseCourse`. Never throws: problems come back as readable messages.
 */

import courseIds from 'virtual:course-list';
import { type Course, layerFiles, parseCourse, type RawImage } from '@dgrpg/course-format';

export type LoadResult =
  | { readonly ok: true; readonly course: Course }
  | { readonly ok: false; readonly errors: readonly string[] };

/** Folders in `courses/` that hold a `course.json`. */
export const availableCourses: readonly string[] = courseIds;

/** Sent by `vite-plugin-courses.ts` when a file under `courses/` changes. */
const COURSES_CHANGED = 'courses:changed';
/** Editors write several files per save: wait for them to settle. */
const RELOAD_DELAY_MS = 150;

const urlFor = (id: string, file: string) =>
  `${import.meta.env.BASE_URL}courses/${encodeURIComponent(id)}/${encodeURIComponent(file)}`;

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const fetchBlob = async (url: string): Promise<Blob> => {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`.trim());
  return response.blob();
};

/** No colour conversion or premultiplying: the pixels must stay exactly as painted. */
const decodeImage = async (blob: Blob): Promise<RawImage> => {
  const bitmap = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('the browser cannot read image pixels');
  context.drawImage(bitmap, 0, 0);
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  const image = { width: bitmap.width, height: bitmap.height, pixels: data };
  bitmap.close();
  return image;
};

const readJson = async (id: string): Promise<{ readonly raw: unknown } | { readonly error: string }> => {
  try {
    const text = await (await fetchBlob(urlFor(id, 'course.json'))).text();
    try {
      return { raw: JSON.parse(text) };
    } catch (error) {
      return { error: `course.json is not valid JSON: ${messageOf(error)}` };
    }
  } catch (error) {
    return { error: `course.json could not be read: ${messageOf(error)}` };
  }
};

const readLayer = async (id: string, file: string): Promise<readonly [string, RawImage | string]> => {
  try {
    return [file, await decodeImage(await fetchBlob(urlFor(id, file)))];
  } catch (error) {
    return [file, `layer file "${file}" could not be read: ${messageOf(error)}`];
  }
};

export const loadCourse = async (id: string): Promise<LoadResult> => {
  const json = await readJson(id);
  if ('error' in json) return { ok: false, errors: [json.error] };
  const layers = await Promise.all(layerFiles(json.raw).map((file) => readLayer(id, file)));
  const problems = layers.flatMap(([, loaded]) => (typeof loaded === 'string' ? [loaded] : []));
  if (problems.length > 0) return { ok: false, errors: problems };
  const images = new Map(
    layers.flatMap(([file, loaded]) => (typeof loaded === 'string' ? [] : [[file, loaded] as const])),
  );
  return parseCourse(json.raw, images);
};

/**
 * Calls `onChange` after files in `courses/` change (dev server only; does nothing in a build).
 * Returns a disposer.
 */
export const watchCourses = (onChange: () => void): (() => void) => {
  const hot = import.meta.hot;
  if (!hot) return () => {};
  // A pending timer is the one piece of state here, and it never leaves this function.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const handler = () => {
    clearTimeout(timer);
    timer = setTimeout(onChange, RELOAD_DELAY_MS);
  };
  hot.on(COURSES_CHANGED, handler);
  return () => {
    clearTimeout(timer);
    hot.off(COURSES_CHANGED, handler);
  };
};
