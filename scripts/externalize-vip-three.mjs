import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.resolve('dist');
const HTML_PATH = path.join(DIST, 'vip', 'index.html');
const ASSET_PATH = path.join(DIST, 'vip', 'vendor', 'three-r160.min.js');
const ASSET_URL = '/vip/vendor/three-r160.min.js';

const bootPattern = /function boot\(\)\{\s*try\{\s*initScene\(\);\s*\}catch\(err\)\{\s*try\{\s*initScene2D\(\);\s*\}catch\(e2\)\{\}\s*\}\s*var l = \$\("#loader"\);\s*if\(l\) setTimeout\(function\(\)\{\s*l\.classList\.add\("hide"\);\s*\}, 420\);\s*\}/;

const bootReplacement = [
  'function boot(){',
  '    var start = function(){',
  '      try{ initScene(); }catch(err){ try{ initScene2D(); }catch(e2){} }',
  '      var l = $("#loader");',
  '      if(l) setTimeout(function(){ l.classList.add("hide"); }, 420);',
  '    };',
  '    if(window.VZ_THREE_LOAD && typeof window.VZ_THREE_LOAD.then === "function") window.VZ_THREE_LOAD.then(start, start);',
  '    else start();',
  '  }',
].join('\n');

const loaderMarkup = [
  '<script>',
  '(function(){',
  '  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;',
  '  var fine = !window.matchMedia || window.matchMedia("(pointer:fine)").matches;',
  '  if (reduce || !fine) { window.VZ_THREE_LOAD = Promise.resolve(false); return; }',
  '  window.VZ_THREE_LOAD = new Promise(function(resolve){',
  '    var settled = false;',
  '    var timer;',
  '    function finish(ok){ if(settled) return; settled = true; clearTimeout(timer); resolve(ok); }',
  '    var script = document.createElement("script");',
  '    script.src = "' + ASSET_URL + '";',
  '    script.async = true;',
  '    script.onload = function(){ finish(true); };',
  '    script.onerror = function(){ finish(false); };',
  '    timer = setTimeout(function(){ script.remove(); finish(false); }, 2800);',
  '    document.head.appendChild(script);',
  '  });',
  '})();',
  '</script>',
].join('\n');

export function externalizeVipHtml(input, { minInlineBytes = 500_000, minSavingsBytes = 400_000 } = {}) {
  const html = String(input).replace(/\r\n/g, '\n');
  if (html.includes('window.VZ_THREE_LOAD') && html.includes(ASSET_URL)) {
    throw new Error('VIP Three.js externalization already applied to this HTML.');
  }

  const tags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const candidates = tags.filter((match) => {
    const attrs = match[1] || '';
    const body = match[2] || '';
    return !/\bsrc\s*=/i.test(attrs)
      && body.length >= minInlineBytes
      && body.includes('origWarn')
      && body.includes('WebGLRenderer');
  });

  if (candidates.length !== 1) {
    throw new Error('Expected exactly one large inline Three.js r160 script; found ' + candidates.length + '.');
  }

  const [fullTag, , body] = candidates[0];
  if (!bootPattern.test(html)) {
    throw new Error('Expected VIP scene boot() block was not found; refusing to alter the page.');
  }

  let output = html.replace(fullTag, loaderMarkup);
  output = output.replace(bootPattern, bootReplacement);

  if (output === html || output.length > html.length - minSavingsBytes) {
    throw new Error('VIP HTML did not shrink as expected after Three.js extraction.');
  }
  if (output.includes('origWarn') || output.includes('deprecated with r150+')) {
    throw new Error('The large inline Three.js library remains in the generated HTML.');
  }

  return { html: output, asset: body.trim() };
}

async function main() {
  const original = await readFile(HTML_PATH, 'utf8');
  const before = Buffer.byteLength(original);
  const { html, asset } = externalizeVipHtml(original);
  const assetBytes = Buffer.byteLength(asset);

  if (assetBytes < 500_000) throw new Error('Extracted Three.js asset is unexpectedly small.');

  await mkdir(path.dirname(ASSET_PATH), { recursive: true });
  await writeFile(ASSET_PATH, asset, 'utf8');
  await writeFile(HTML_PATH, html, 'utf8');

  const after = (await stat(HTML_PATH)).size;
  const saved = before - after;
  console.log('[postbuild] VIP Three.js extracted to ' + ASSET_URL);
  console.log('[postbuild] HTML: ' + before + ' -> ' + after + ' bytes (' + saved + ' bytes removed).');
  console.log('[postbuild] Three.js asset: ' + assetBytes + ' bytes; loaded only for fine-pointer, motion-enabled devices, with 2D fallback.');
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (invokedPath === fileURLToPath(import.meta.url)) {
  await main();
}
