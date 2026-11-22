import { describe, it, expect } from 'vitest';
import { execa } from 'execa';

// Real (unmocked) execa: the exact stdio options WranglerRunner.deploy() uses must both stream
// AND capture stdout. Guards against an execa major that rejects multi-target stdout.
describe('execa stdout tee (deploy options)', () => {
  it('captures stdout while also streaming it', async () => {
    const r = await execa(process.execPath, ['-e', "console.log('deployed-ok')"], {
      stdin: 'inherit',
      stdout: ['pipe', 'inherit'],
      stderr: 'inherit',
    });
    expect(r.stdout).toBe('deployed-ok');
  });
});
