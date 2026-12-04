import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['test/integration/hydration.spec.ts'], environment: 'node', hookTimeout: 120_000, testTimeout: 45_000,
    // Exercise the emitted API module, which is the same module started in production.
    server: { deps: { external: [/[\\/]backend[\\/]dist[\\/]/] } },
  },
  esbuild: { target: 'es2023', tsconfigRaw: { compilerOptions: { experimentalDecorators: true } } },
});
