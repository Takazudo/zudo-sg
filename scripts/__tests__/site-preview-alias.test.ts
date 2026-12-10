import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(process.cwd(), 'scripts/read-site-preview-url.sh');
const slug = 'pr-123';
const alias = 'https://pr-123-zudo-sg.takazudo.workers.dev';

function withLog<T>(contents: string, run: (log: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), 'zudo-sg-site-alias-'));
  try {
    const log = join(dir, 'output.log');
    writeFileSync(log, contents);
    return run(log);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

describe('cf styleguide preview alias', () => {
  it.each(['', '│  '])('accepts the exact alias with prefix %j', (prefix) => {
    const output = withLog(
      'Version Preview URL: https://abcdef12-zudo-sg.takazudo.workers.dev\n' +
        prefix + 'Version Preview Alias URL: ' + alias + '\n',
      (file) => execFileSync('bash', [script, slug, file], { encoding: 'utf8' }),
    );
    expect(output.trim()).toBe(alias);
  });

  it('accepts a dedicated preview branch slug without treating it as a PR', () => {
    const branchSlug = 'expreview-root-check';
    const branchAlias = 'https://expreview-root-check-zudo-sg.takazudo.workers.dev';
    const output = withLog('Version Preview Alias URL: ' + branchAlias + '\n',
      (file) => execFileSync('bash', [script, branchSlug, file], { encoding: 'utf8' }),
    );
    expect(output.trim()).toBe(branchAlias);
  });

  it.each([
    ['Version Preview URL: ', alias],
    ['Version Preview Alias URL: ', alias.replace('pr-123', 'pr-124')],
    ['Version Preview Alias URL: ', alias.replace('-zudo-sg.', '-zudo-sg-demo-site.')],
    ['Version Preview Alias URL: ', alias.replace('takazudo', 'other')],
    ['Version Preview Alias URL: ', alias + '.example.org'],
  ])('rejects unexpected URL %s %s', (label, url) => {
    const result = withLog(label + url + '\n', (file) =>
      spawnSync('bash', [script, slug, file], { encoding: 'utf8' }),
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout).toBe('');
  });
});
