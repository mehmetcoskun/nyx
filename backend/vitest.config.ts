import { defineConfig } from 'vitest/config';

// The first text drawn on a Windows machine scans every installed font, which takes longer than the default five seconds.
const TEST_TIMEOUT_MS = 30_000;

export default defineConfig({ test: { include: ['test/**/*.test.ts'], testTimeout: TEST_TIMEOUT_MS } });
