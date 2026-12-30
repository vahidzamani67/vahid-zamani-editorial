import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseNewsDescription, normalizeNewsSummary } from '../src/lib/market-news.mjs';

test('chooses the most complete RSS content field over a short teaser', () => {
  const full = 'A detailed report with market context and several additional facts.';
  assert.equal(chooseNewsDescription('Short teaser', full, 'Medium summary'), full);
});

test('ignores empty fields and normalizes whitespace', () => {
  assert.equal(chooseNewsDescription('', '  first line\n second line  ', null), 'first line second line');
});

test('truncates long summaries at a word boundary within the configured limit', () => {
  const result = normalizeNewsSummary('market context '.repeat(30), 100);
  assert.ok(result.length <= 100);
  assert.equal(result.endsWith(' '), false);
  assert.equal(result.includes('\n'), false);
});

test('keeps concise summaries intact after whitespace normalization', () => {
  assert.equal(normalizeNewsSummary('  useful   market\nsummary  ', 900), 'useful market summary');
});
