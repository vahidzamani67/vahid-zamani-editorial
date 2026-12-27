import test from 'node:test';
import assert from 'node:assert/strict';
import { externalizeVipHtml } from '../scripts/externalize-vip-three.mjs';

const library = [
  '(function(c){',
  '  var origWarn = c.warn;',
  '  function WebGLRenderer(){}',
  '  /* ' + 'x'.repeat(2400) + ' */',
  '})(window.console);',
].join('\n');

const boot = [
  'function boot(){',
  '    try{ initScene(); }catch(err){ try{ initScene2D(); }catch(e2){} }',
  '    var l = $("#loader");',
  '    if(l) setTimeout(function(){ l.classList.add("hide"); }, 420);',
  '  }',
].join('\n');

test('externalizes Three.js and waits for the conditional asset before scene boot', () => {
  const html = '<html><head></head><body><script>' + library + '</script><script>' + boot + '</script></body></html>';
  const result = externalizeVipHtml(html, { minInlineBytes: 10, minSavingsBytes: 0 });

  assert.equal(result.asset, library);
  assert.ok(result.html.includes('/vip/vendor/three-r160.min.js'));
  assert.ok(result.html.includes('prefers-reduced-motion: reduce'));
  assert.ok(result.html.includes('(pointer:fine)'));
  assert.ok(result.html.includes('window.VZ_THREE_LOAD.then(start, start)'));
  assert.ok(!result.html.includes('origWarn'));
});

test('fails closed when the expected inline library or boot block is missing', () => {
  assert.throws(() => externalizeVipHtml('<html><body>No Three.js</body></html>', { minInlineBytes: 1 }));
});
