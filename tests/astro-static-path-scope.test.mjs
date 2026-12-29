import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('market report getStaticPaths declares runtime fetch configuration inside its isolated scope', async () => {
  const file = 'src/pages/[lang]/market-report/[id].astro';
  const source = await readFile(new URL('../' + file, import.meta.url), 'utf8');
  const body = source.match(/export async function getStaticPaths\(\)\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(body, file + ' must export getStaticPaths');
  assert.match(body, /const CONTENT_API\s*=/);
  assert.match(body, /const SITE\s*=/);
  const syncScript = await readFile(new URL('../scripts/sync-admin-content.mjs', import.meta.url), 'utf8');
  assert.match(syncScript, /buildCmsArticleSeo/);
  assert.match(syncScript, /isSubstantiveCmsArticle/);
  const legacyReport = await readFile(new URL('../src/pages/[lang]/market-report.astro', import.meta.url), 'utf8');
  assert.match(legacyReport, /description=\{copy\.intro\} noindex/);
});
