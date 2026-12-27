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
const format = (bytes) => `${(bytes / 1024).toFixed(1)} KiB`;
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
  const refs = [...source.matchAll(/(?:src|href)=[\"']([^\"']+)[\"']/gi)].map((match) => match[1]);
  const selected = new Map();
  for (const ref of refs) {
    let url;
    try {
      url = new URL(ref, `https://local.invalid/${lang}/index.html`);
    } catch {
      continue;
    }
    if (url.origin !== 'https://local.invalid' || !/\\.(?:js|css)$/i.test(url.pathname)) continue;
    const candidate = path.resolve(root, `.${decodeURIComponent(url.pathname)}`);
    if (!candidate.startsWith(root + path.sep) || !await exists(candidate)) continue;
    const record = records.find((item) => item.file === candidate);
    if (record) selected.set(candidate, record);
  }
  const assets = [...selected.values()];
  return {
    lang,
    htmlBytes: (await stat(htmlPath)).size,
    jsFiles: assets.filter((item) => item.ext === '.js').length,
    jsGzip: sum(assets.filter((item) => item.ext === '.js'), 'gzip'),
    cssFiles: assets.filter((item) => item.ext === '.css').length,
    cssGzip: sum(assets.filter((item) => item.ext === '.css'), 'gzip'),
  };
}

const routes = (await Promise.all(['fa', 'en', 'ar', 'tr'].map(routePayload))).filter(Boolean);
const largest = [...records].sort((a, b) => b.bytes - a.bytes).slice(0, 12);

const lines = [
  '## Static build asset report',
  '',
  `- Output: **${format(sum(records, 'bytes'))}** across ${records.length} files.`,
  `- JavaScript: ${js.length} files · ${format(sum(js, 'bytes'))} raw · ${format(sum(js, 'gzip'))} gzip.`,
  `- CSS: ${css.length} files · ${format(sum(css, 'bytes'))} raw · ${format(sum(css, 'gzip'))} gzip.`,
  `- HTML: ${html.length} files · ${format(sum(html, 'bytes'))} raw.`,
  `- Images: ${images.length} files · ${format(sum(images, 'bytes'))} raw.`,
  `- Fonts: ${fonts.length} files · ${format(sum(fonts, 'bytes'))} raw.`,
  '',
  '### Landing-route assets',
  '',
  '| Route | HTML | JS files | JS gzip | CSS files | CSS gzip |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...(routes.length ? routes.map((route) => `| /${route.lang}/ | ${format(route.htmlBytes)} | ${route.jsFiles} | ${format(route.jsGzip)} | ${route.cssFiles} | ${format(route.cssGzip)} |`) : ['| Not found | — | — | — | — | — |']),
  '',
  '### Largest output files',
  '',
  '| File | Raw size |',
  '| --- | ---: |',
  ...largest.map((item) => `| \`${item.relative}\` | ${format(item.bytes)} |`),
  '',
  '> These are static build measurements, not field Core Web Vitals. LCP, INP and CLS still require browser/lab or real-user measurement. The route figures include only local JS/CSS assets directly referenced by each language homepage.',
  '',
].join('\n');

console.log(lines);
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, lines + '\n', 'utf8');
}
