import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { glyphManifest, logoManifest, type IconRef } from '../src/icon-manifest';

import { renderNotices } from './build-notices';

const PACKAGE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file: string) => readFileSync(resolve(PACKAGE_DIR, file), 'utf8');

const { licences } = JSON.parse(read('licences/simple-icons.json')) as {
  licences: Record<string, { type: string; url?: string } | null>;
};
const refs: IconRef[] = [...Object.values(glyphManifest), ...Object.values(logoManifest)];

describe('build-notices', () => {
  it('committed THIRD-PARTY-NOTICES.md is byte-identical to a fresh regenerate', async () => {
    expect(await renderNotices()).toBe(read('THIRD-PARTY-NOTICES.md'));
  });

  it('refuses a set that has no notice', async () => {
    await expect(renderNotices({ rocket: ['mdi', 'rocket'] })).rejects.toThrow(/"mdi"/);
  });

  it('gives the licences of Lucide, its Feather icons and Phosphor word for word', () => {
    const notices = read('THIRD-PARTY-NOTICES.md');
    expect(read('licences/lucide.txt')).toContain('Copyright (c) 2013-present Cole Bemis');
    expect(notices).toContain(read('licences/lucide.txt'));
    expect(notices).toContain(read('licences/phosphor.txt'));
  });

  it('records Simple Icons licences only for icons in the manifest', () => {
    const used = new Set(refs.filter(([set]) => set === 'simple-icons').map(([, icon]) => icon));
    expect(Object.keys(licences).filter((slug) => !used.has(slug))).toEqual([]);
  });

  it('names every logo that has a licence of its own, with that licence', () => {
    const rows = read('THIRD-PARTY-NOTICES.md')
      .split('\n')
      .filter((line) => line.startsWith('|'));
    const own = Object.entries(licences).filter(([, licence]) => licence !== null);
    expect(own).toHaveLength(16);
    for (const [slug, licence] of own) {
      const row = rows.find((line) => line.startsWith(`| \`${slug}\` `));
      expect(row, slug).toContain(licence!.type);
      if (licence!.url) expect(row, slug).toContain(`(${licence!.url})`);
    }
  });
});
