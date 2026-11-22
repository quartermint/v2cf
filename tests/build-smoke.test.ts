import { describe, it, expect } from 'vitest';
import { execa } from 'execa';
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

// Executes the real build config (tsup.config.ts) into a temp dir and runs the emitted CLI:
// proves `npm run build` produces a runnable bin with the shebang, not just that it type-checks.
describe('build smoke', () => {
  it('tsup emits an executable cli.js that answers --help', async () => {
    // Inside the package: deps stay external (skipNodeModulesBundle), so cli.js must resolve node_modules.
    const out = mkdtempSync(join(process.cwd(), '.smoke-dist-'));
    await execa('npx', ['tsup', '--out-dir', out], { stdio: 'pipe' });
    const cli = join(out, 'cli.js');
    expect(existsSync(cli)).toBe(true);
    expect(readFileSync(cli, 'utf8').startsWith('#!/usr/bin/env node')).toBe(true);
    const r = await execa(process.execPath, [cli, '--help']);
    expect(r.stdout).toContain('Usage: v2cf');
    rmSync(out, { recursive: true, force: true });
  }, 120_000);
});
