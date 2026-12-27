import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const css = readFileSync(new URL('../src/styles/site-themes.css', import.meta.url), 'utf8');
const base = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
const selector = readFileSync(new URL('../src/components/ThemeSelector.astro', import.meta.url), 'utf8');
const vipHtml = readFileSync(new URL('../public/vip/index.html', import.meta.url), 'utf8');
const vipCss = readFileSync(new URL('../public/vip/site-themes.css', import.meta.url), 'utf8');
const vipJs = readFileSync(new URL('../public/vip/site-themes.js', import.meta.url), 'utf8');
const themes = ['old-money', 'editorial-bold', 'swiss-minimal', 'warm-luxury'];
test('all four themes define the shared design tokens', () => {
  for (const theme of themes) assert.ok(css.includes(`:root[data-theme="${theme}"] {`));
  for (const token of ['--bg:', '--panel-solid:', '--ink:', '--muted:', '--line:', '--gold:', '--market-up:', '--market-down:']) assert.ok(css.includes(token));
});
test('Old Money is the default and saved preference is read before paint', () => {
  assert.ok(base.includes('data-theme="old-money"'));
  assert.ok(base.includes("let theme = 'old-money'"));
  assert.ok(base.includes("localStorage.getItem('vz-site-theme')"));
});
test('selector exposes four choices and persists user selection', () => {
  for (const theme of themes) assert.ok(selector.includes(`value="${theme}"`));
  assert.ok(selector.includes("localStorage.setItem('vz-site-theme', nextTheme)"));
});


test('standalone VIP exposes the same four themes and shares saved preference', () => {
  for (const theme of themes) {
    assert.ok(vipHtml.includes(`option value="${theme}"`));
    assert.ok(vipCss.includes(`:root[data-theme="${theme}"] {`));
  }
  assert.ok(vipJs.includes("localStorage.getItem(key)"));
  assert.ok(vipJs.includes("localStorage.setItem(key, next)"));
});
