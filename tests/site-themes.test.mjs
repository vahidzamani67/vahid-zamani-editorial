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

function themeTokens(source, theme) {
  const block = source.match(new RegExp(`:root\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`))?.[1];
  assert.ok(block, `missing theme block: ${theme}`);
  return Object.fromEntries([...block.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-f]{6})/gi)].map((match) => [match[1], match[2]]));
}
function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = hex.match(/[a-f0-9]{2}/gi).map((part) => parseInt(part, 16) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const a = luminance(foreground), b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
function compositeRgba(background, rgba) {
  const values = rgba.match(/[\d.]+/g).map(Number);
  const base = background.match(/[a-f0-9]{2}/gi).map((part) => parseInt(part, 16));
  const [r, g, b, alpha] = values;
  return '#' + [r, g, b].map((value, index) => Math.round(base[index] * (1 - alpha) + value * alpha).toString(16).padStart(2, '0')).join('');
}
test('all theme text and semantic accent tokens meet WCAG AA on base and card surfaces', () => {
  const mainTokens = ['ink', 'muted', 'muted-2', 'gold', 'gold-light', 'cyan', 'market-up', 'market-down'];
  const vipTokens = ['text', 'muted', 'muted-2', 'gold', 'gold-soft', 'neon', 'blue', 'danger', 'up'];
  for (const theme of themes) {
    const main = themeTokens(css, theme);
    for (const surface of [main.bg, main['panel-solid']]) {
      for (const token of mainTokens) assert.ok(contrastRatio(main[token], surface) >= 4.5, `${theme} --${token} fails WCAG AA on ${surface}`);
    }
    const vip = themeTokens(vipCss, theme);
    const vipBlock = vipCss.match(new RegExp(`:root\\[data-theme="${theme}"\\]\\s*\\{([^}]*)\\}`))?.[1];
    const panelDeclaration = vipBlock?.match(/--panel-2\s*:\s*([^;]+)/)?.[1];
    assert.ok(panelDeclaration, `VIP ${theme} is missing --panel-2`);
    const vipPanel = compositeRgba(vip.bg, panelDeclaration);
    for (const surface of [vip.bg, vipPanel]) {
      for (const token of vipTokens) assert.ok(contrastRatio(vip[token], surface) >= 4.5, `VIP ${theme} --${token} fails WCAG AA on ${surface}`);
    }
  }
});

test('shared editorial surfaces consume theme tokens across the main site', () => {
  for (const selector of [
    ':root[data-theme] .hero:after',
    ':root[data-theme] .ticker',
    ':root[data-theme] .featured',
    ':root[data-theme] .article-card',
    ':root[data-theme] .about-band',
    ':root[data-theme] .market-report-page',
    ':root[data-theme] .market-report-card',
  ]) assert.ok(css.includes(selector), `missing theme surface rule: ${selector}`);
});


test('theme action foreground colors meet WCAG AA against each palette accent', () => {
  for (const theme of themes) {
    const main = themeTokens(css, theme);
    assert.ok(contrastRatio(main['accent-ink'], main.gold) >= 4.5, `${theme} primary action text fails WCAG AA`);
    const vip = themeTokens(vipCss, theme);
    assert.ok(contrastRatio(vip['accent-ink'], vip.gold) >= 4.5, `VIP ${theme} primary action text fails WCAG AA`);
  }
});
test('VIP theme selection changes the major interface surfaces', () => {
  for (const selector of [
    ':root[data-theme] header.nav.solid',
    ':root[data-theme] .vip-theme-picker select',
    ':root[data-theme] .btn.primary',
    ':root[data-theme] .card',
    ':root[data-theme] .vip-live-section',
    ':root[data-theme] .vip-live-panel',
    ':root[data-theme] .vip-live-asset',
  ]) assert.ok(vipCss.includes(selector), `missing VIP theme surface: ${selector}`);
});


test('source accent colors remain readable as buttons while small accent labels use lighter tints', () => {
  for (const theme of themes) {
    const main = themeTokens(css, theme);
    assert.ok(contrastRatio(main['accent-ink'], main.gold) >= 4.5, `${theme} button text fails WCAG AA on accent`);
    assert.ok(contrastRatio(main['gold-light'], main.bg) >= 4.5, `${theme} accent text fails WCAG AA`);
    const vip = themeTokens(vipCss, theme);
    assert.ok(contrastRatio(vip['accent-ink'], vip.gold) >= 4.5, `VIP ${theme} button text fails WCAG AA on accent`);
    assert.ok(contrastRatio(vip['gold-soft'], vip.bg) >= 4.5, `VIP ${theme} accent text fails WCAG AA`);
  }
});
