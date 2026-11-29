import { defineConfig } from 'vitest/config';

// Only pure TypeScript modules are tested here. Svelte components are checked by svelte-check.
export default defineConfig({
  test: { include: ['src/**/*.test.ts'] },
});
