import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { coursesPlugin } from './vite-plugin-courses.ts';

export default defineConfig({
  plugins: [svelte(), coursesPlugin(fileURLToPath(new URL('../../courses', import.meta.url)))],
});
