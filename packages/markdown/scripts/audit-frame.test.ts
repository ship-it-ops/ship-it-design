// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { auditFrame } from './audit-frame.mjs';

const SCRIPT = fileURLToPath(new URL('./audit-frame.mjs', import.meta.url));
const PACKAGES = { dompurify: ['2.0.0'], uuid: ['9.0.0', '11.0.0'] };
const ADVISORY = {
  id: 1,
  url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc',
  title: 'Cross-site scripting',
  severity: 'high',
  vulnerable_versions: '<2.5.0',
};

let tmp: string;

beforeAll(() => {
  tmp = mkdtempSync(path.join(tmpdir(), 'ship-it-audit-frame-'));
});

afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

function recordFile(name: string, text: string): string {
  const file = path.join(tmp, name);
  writeFileSync(file, text);
  return file;
}

const goodRecord = () => recordFile('good.json', JSON.stringify({ packages: PACKAGES }));
const answer = (body: unknown, status = 200) =>
  vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify(body), { status }));

/** Runs the audit with a fake `fetch`, and returns its exit status and what it printed. */
async function audit(file: string, fetch: (url: string, init: RequestInit) => Promise<Response>) {
  const out: string[] = [];
  const err: string[] = [];
  const status = await auditFrame(file, {
    fetch,
    log: (line: string) => out.push(line),
    error: (line: string) => err.push(line),
  });
  return { status, out, err: err.join('\n') };
}

describe('audit-frame.mjs', () => {
  it('sends the packages of the record to the registry', async () => {
    const fetch = answer({});
    await audit(goodRecord(), fetch);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('https://registry.npmjs.org/-/npm/v1/security/advisories/bulk');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual(PACKAGES);
  });

  it('prints how many packages it checked, and exits 0, when there is no advisory', async () => {
    const { status, out, err } = await audit(goodRecord(), answer({}));
    expect(status).toBe(0);
    expect(out).toEqual(['audit-frame: 2 packages checked, no advisories.']);
    expect(err).toBe('');
  });

  it('prints a line for each advisory, and exits 1', async () => {
    const second = { ...ADVISORY, title: 'Prototype\npollution', severity: 'critical' };
    const { status, out } = await audit(
      goodRecord(),
      answer({ dompurify: [ADVISORY, second], uuid: [{ ...ADVISORY, title: 'Weak ids' }] }),
    );
    expect(status).toBe(1);
    expect(out).toEqual([
      `dompurify 2.0.0: high, affects <2.5.0, Cross-site scripting, ${ADVISORY.url}`,
      `dompurify 2.0.0: critical, affects <2.5.0, Prototype pollution, ${ADVISORY.url}`,
      `uuid 9.0.0, 11.0.0: high, affects <2.5.0, Weak ids, ${ADVISORY.url}`,
    ]);
  });

  it.each([
    ['is not JSON', 'not json'],
    ['is null', 'null'],
    ['has no packages field', '{"build":"0123456789abcdef"}'],
    ['lists no package', '{"packages":{}}'],
    ['holds a list in place of the packages', '{"packages":["dompurify"]}'],
    ['lists a package with no version', '{"packages":{"dompurify":[]}}'],
  ])('exits 2, and asks nothing, when the record %s', async (_, text) => {
    const file = recordFile('bad.json', text);
    const fetch = answer({});
    const { status, out, err } = await audit(file, fetch);
    expect(status).toBe(2);
    expect(out).toEqual([]);
    expect(err).toContain(file);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('exits 2 when there is no record', async () => {
    const file = path.join(tmp, 'missing.json');
    const { status, out, err } = await audit(file, answer({}));
    expect(status).toBe(2);
    expect(out).toEqual([]);
    expect(err).toContain(file);
  });

  it.each([
    ['a status other than 200', answer({}, 503), /503/],
    ['a list', answer([]), /not an object of advisories/],
    ['null', answer(null), /not an object of advisories/],
    ['an object of something else', answer({ error: 'no' }), /not an object of advisories/],
    ['text that is not JSON', async () => new Response('<html>'), /JSON/],
    [
      'no answer',
      async () => {
        throw new TypeError('fetch failed', { cause: new Error('getaddrinfo ENOTFOUND') });
      },
      /fetch failed.*ENOTFOUND/,
    ],
  ])('exits 2, saying why, when the registry gives %s', async (_, fetch, why) => {
    const { status, out, err } = await audit(goodRecord(), fetch);
    expect(status).toBe(2);
    expect(out).toEqual([]);
    expect(err).toMatch(why);
  });

  // Neither run gets as far as the network.
  it.each([
    ['--build names a missing file', ['--build', path.join(tmpdir(), 'no-such', 'build.json')]],
    ['an option is unknown', ['--biuld', 'build.json']],
    ['--build has no file', ['--build']],
  ])('ends the process with 2 when %s', (_, args) => {
    const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toMatch(/^audit-frame: /);
  });
});
