import { appendFile, readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const root = path.resolve('dist');
const exists = async (file) => stat(file).then(() => true).catch(() => false);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await walk(file));
    else if (entry.isFile()) result.push(file);
  }
  return result;
}

const files = await walk(root);
const records = await Promise.all(files.map(async (file) => {
  const buffer = await readFile(file);
  const ext = path.extname(file).toLowerCase();
  return {
    file,
    relative: path.relative(root, file).split(path.sep).join('/'),
    ext,
    bytes: buffer.byteLength,
    gzip: ['.js', '.css'].includes(ext) ? gzipSync(buffer, { level: 9 }).byteLength : null,
  };
}));

const sum = (items, key) => items.reduce((total, item) => total + (item[key] || 0), 0);
const format = (bytes) => (bytes / 1024).toFixed(1) + ' KiB';
const group = (exts) => records.filter((item) => exts.includes(item.ext));
const js = group(['.js']);
const css = group(['.css']);
const html = group(['.html']);
const images = group(['.avif', '.webp', '.png', '.jpg', '.jpeg', '.gif', '.svg']);
const fonts = group(['.woff', '.woff2', '.ttf', '.otf']);

async function routePayload(lang) {
  const htmlPath = path.join(root, lang, 'index.html');
  if (!await exists(htmlPath)) return null;
  const source = await readFile(htmlPath, 'utf8');
  const refs = [...source.matchAll(/(?:src|href)=["']([^"']+)["']/gi)].map((match) => match[1]);
  const selected = new Map();
  for (const ref of refs) {
    let url;
    try {
      url = new URL(ref, 'https://local.invalid/' + lang + '/index.html');
    } catch {
      continue;
    }
    if (url.origin !== 'https://local.invalid' || !/\.(?:js|css)$/i.test(url.pathname)) continue;
    const candidate = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!candidate.startsWith(root + path.sep) || !await exists(candidate)) continue;
    const record = records.find((item) => item.file === candidate);
    if (record) selected.set(candidate, record);
  }

  const assets = [...selected.values()];
  const inlineScripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((match) => !/\bsrc\s*=/i.test(match[1]))
    .filter((match) => !/application\/(?:ld\+)?json/i.test(match[1]))
    .map((match) => match[2].trim())
    .filter(Boolean);
  const inlineStyles = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)]
    .map((match) => match[1].trim())
    .filter(Boolean);
  const inlineJs = Buffer.from(inlineScripts.join('\n'), 'utf8');
  const inlineCss = Buffer.from(inlineStyles.join('\n'), 'utf8');

  return {
    lang,
    htmlBytes: (await stat(htmlPath)).size,
    jsFiles: assets.filter((item) => item.ext === '.js').length,
    externalJsGzip: sum(assets.filter((item) => item.ext === '.js'), 'gzip'),
    inlineJsRaw: inlineJs.byteLength,
    inlineJsGzip: inlineJs.byteLength ? gzipSync(inlineJs, { level: 9 }).byteLength : 0,
    cssFiles: assets.filter((item) => item.ext === '.css').length,
    externalCssGzip: sum(assets.filter((item) => item.ext === '.css'), 'gzip'),
    inlineCssRaw: inlineCss.byteLength,
    inlineCssGzip: inlineCss.byteLength ? gzipSync(inlineCss, { level: 9 }).byteLength : 0,
  };
}

const routes = (await Promise.all(['fa', 'en', 'ar', 'tr'].map(routePayload))).filter(Boolean);
const largest = [...records].sort((a, b) => b.bytes - a.bytes).slice(0, 12);

const lines = [
  '## Static build asset report',
  '',
  '- Output: **' + format(sum(records, 'bytes')) + '** across ' + records.length + ' files.',
  '- JavaScript files: ' + js.length + ' · ' + format(sum(js, 'bytes')) + ' raw · ' + format(sum(js, 'gzip')) + ' gzip across the full site.',
  '- CSS files: ' + css.length + ' · ' + format(sum(css, 'bytes')) + ' raw · ' + format(sum(css, 'gzip')) + ' gzip across the full site.',
  '- HTML: ' + html.length + ' files · ' + format(sum(html, 'bytes')) + ' raw.',
  '- Images: ' + images.length + ' files · ' + format(sum(images, 'bytes')) + ' raw.',
  '- Fonts: ' + fonts.length + ' files · ' + format(sum(fonts, 'bytes')) + ' raw.',
  '',
  '### Landing-route assets (external + inline)',
  '',
  '| Route | HTML | External JS gzip | Inline JS gzip | External CSS gzip | Inline CSS gzip |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...(routes.length ? routes.map((route) => '| /' + route.lang + '/ | ' + format(route.htmlBytes) + ' | ' + format(route.externalJsGzip) + ' (' + route.jsFiles + ' files) | ' + format(route.inlineJsGzip) + ' (' + format(route.inlineJsRaw) + ' raw) | ' + format(route.externalCssGzip) + ' (' + route.cssFiles + ' files) | ' + format(route.inlineCssGzip) + ' (' + format(route.inlineCssRaw) + ' raw) |') : ['| Not found | — | — | — | — | — |']),
  '',
  '### Largest output files',
  '',
  '| File | Raw size |',
  '| --- | ---: |',
  ...largest.map((item) => '| ' + item.relative + ' | ' + format(item.bytes) + ' |'),
  '',
  '> Static build measurements only. Inline script/style blocks are counted separately from external assets. Inline style attributes and field Core Web Vitals are not included; LCP, INP and CLS still require browser/lab or real-user measurement.',
  '',
].join('\n');

console.log(lines);
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, lines + '\n', 'utf8');
}
