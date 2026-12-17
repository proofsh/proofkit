import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@proofkit/fmodata": process.env.TEST_BUILD
        ? resolve(import.meta.dirname, "./dist/esm")
        : resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    testTimeout: 15_000,
    // Exclude E2E tests from default test runs
    // When you pass a file path directly (e.g., vitest run tests/e2e.test.ts),
    // vitest will run it regardless of the exclude pattern
    // Run E2E tests with: pnpm test:e2e
    exclude: ["**/node_modules/**", "**/dist/**", "tests/e2e/**", "tests/cli/e2e/**"],
    typecheck: {
      enabled: true,
      include: ["tests/**/*.test.ts", "tests/**/*.test-d.ts"],
      tsconfig: process.env.TEST_BUILD ? "./tests/tsconfig.build.json" : "./tests/tsconfig.json",
    },
  },
});
