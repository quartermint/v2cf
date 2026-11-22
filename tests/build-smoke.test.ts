import { describe, it, expect } from 'vitest';
import { execa } from 'execa';
import { mkdtempSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { builtinModules } from 'node:module';
import ts from 'typescript';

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
    // Every package the built CLI imports at runtime must be a runtime dependency, never dev-only:
    // a published install omits devDependencies, so a dev-only import crashes every invocation.
    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    // Parse the bundle and take its top-level import declarations: "import" text inside template literals
    // (code v2cf GENERATES for the user's app) is not a runtime dependency of v2cf itself.
    const src = ts.createSourceFile('cli.js', readFileSync(cli, 'utf8'), ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
    const specs = src.statements
      .filter(ts.isImportDeclaration)
      .map((d) => (d.moduleSpecifier as ts.StringLiteral).text);
    expect(specs.length).toBeGreaterThan(0);
    const bare = new Set(
      specs
        .filter((s) => !s.startsWith('.') && !s.startsWith('node:') && !builtinModules.includes(s))
        .map((s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0])),
    );
    const missing = [...bare].filter((n) => !(pkg.dependencies ?? {})[n]);
    expect(missing).toEqual([]);
    rmSync(out, { recursive: true, force: true });
  }, 120_000);
});
