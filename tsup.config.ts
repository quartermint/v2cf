import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { cli: 'src/cli.ts' },
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // Keep runtime deps external (installed via package.json); bundle only our src.
  skipNodeModulesBundle: true,
  banner: { js: '#!/usr/bin/env node' },
});
