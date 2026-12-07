import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/unit/**/*.test.ts'] } },
      {
        test: {
          name: 'build',
          include: ['tests/build/**/*.test.ts'],
          // Builds every fixture once, one after another, before any build test runs.
          globalSetup: ['tests/build/global-setup.ts'],
          testTimeout: 120_000,
        },
      },
    ],
  },
});
