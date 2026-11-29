/**
 * Serves `courses/` (outside the app root) to the game, in dev and in the build.
 * - `virtual:course-list`: the ids of the folders that hold a `course.json`.
 * - dev: files at `/courses/<id>/<file>`, never cached, so a hand edit shows up on the next fetch.
 * - dev: a file change sends the custom event `courses:changed` instead of a page reload,
 *   so the game can reload the course and keep the lie. Adding or removing a course does reload the page.
 * - build: the files are copied to `dist/courses/` under the same names.
 */
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:course-list';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;
export const COURSES_CHANGED = 'courses:changed';

const contentTypes: Readonly<Record<string, string>> = {
  '.json': 'application/json',
  '.png': 'image/png',
};

const courseIds = (dir: string): readonly string[] =>
  readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'course.json')))
    .map((entry) => entry.name)
    .sort();

/** Paths like `test-meadow/course.json`, relative to the courses folder. */
const courseFiles = (dir: string): readonly string[] =>
  courseIds(dir).flatMap((id) =>
    readdirSync(join(dir, id))
      .filter((name) => extname(name) in contentTypes)
      .map((name) => `${id}/${name}`),
  );

export const coursesPlugin = (dir: string): Plugin => {
  const root = resolve(dir);
  const inside = (file: string) => file.startsWith(`${root}${sep}`);

  return {
    name: 'dgrpg-courses',
    resolveId: (id) => (id === VIRTUAL_ID ? RESOLVED_ID : undefined),
    load: (id) => (id === RESOLVED_ID ? `export default ${JSON.stringify(courseIds(root))};` : undefined),

    configureServer(server) {
      server.watcher.add(root);

      server.middlewares.use('/courses', (request, response, next) => {
        const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
        const file = resolve(root, `.${path}`);
        const type = contentTypes[extname(file)];
        // The path check keeps `..` segments from reaching files outside courses/.
        if (!inside(file) || !type || !existsSync(file) || !statSync(file).isFile()) return next();
        response.setHeader('Content-Type', type);
        response.setHeader('Cache-Control', 'no-store');
        createReadStream(file).pipe(response);
      });

      server.watcher.on('all', (event, file) => {
        if (!inside(file)) return;
        // A changed folder list reloads the page. Anything else is a file edit. Editors that save
        // by rename report unlink then add, which is also an edit, and a missing course.json
        // shows up as a load error.
        if (event === 'addDir' || event === 'unlinkDir') {
          const module = server.moduleGraph.getModuleById(RESOLVED_ID);
          if (module) server.moduleGraph.invalidateModule(module);
          server.ws.send({ type: 'full-reload' });
        } else {
          server.ws.send({
            type: 'custom',
            event: COURSES_CHANGED,
            data: { file: file.slice(root.length + 1) },
          });
        }
      });
    },

    // Edits to course files must not trigger Vite's default full reload.
    handleHotUpdate: ({ file }) => (inside(file) ? [] : undefined),

    generateBundle() {
      for (const name of courseFiles(root)) {
        this.emitFile({ type: 'asset', fileName: `courses/${name}`, source: readFileSync(join(root, name)) });
      }
    },
  };
};
