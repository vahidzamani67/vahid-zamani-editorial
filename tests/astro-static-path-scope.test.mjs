import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const routeFiles = [
  'src/pages/[lang]/articles/[slug].astro',
  'src/pages/[lang]/market-report/[id].astro'
];

test('Astro getStaticPaths declares runtime fetch configuration inside its isolated scope', async () => {
  for (const file of routeFiles) {
    const source = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    const body = source.match(/export async function getStaticPaths\(\)\s*\{([\s\S]*?)\n\}/)?.[1];
    assert.ok(body, file + ' must export getStaticPaths');
    assert.match(body, /const CONTENT_API\s*=/, file + ' must declare CONTENT_API inside getStaticPaths');
    assert.match(body, /const SITE\s*=/, file + ' must declare SITE inside getStaticPaths');
  }
});
