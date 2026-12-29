import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_IMAGE_PUBLIC_BASE_URL, deleteEditorialImage, editorialArticleSlug, editorialImageUrl, generateEditorialImage, resolveLeadSource, serveEditorialImage } from "../workers/editorial-engine/image-pipeline.mjs";
const source = { title: "Bitcoin ETF flows", link: "https://example.com/etf" };
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
const base64 = btoa(String.fromCharCode(...jpeg));
function env() {
  const rows = new Map();
  const db = { prepare(sql) { return { bind(...args) { this.args=args; return this; }, async run() { if (sql.startsWith("INSERT INTO editorial_images")) rows.set(this.args[0], {image_data:this.args[1],content_type:this.args[2],source_url:this.args[3],source_title:this.args[4],model:this.args[5]}); if (sql.startsWith("DELETE FROM editorial_images")) rows.delete(this.args[0]); return {meta:{changes:1}}; }, async first() { return rows.get(this.args[0]) || null; } }; } };
  return { AI:{run:async(model,input)=>{assert.equal(model,"@cf/black-forest-labs/flux-1-schnell");assert.match(input.prompt,/No text/);return {image:base64};}}, DB:db, rows };
}
test("lead source must exactly match one supplied RSS candidate",()=>{assert.equal(resolveLeadSource(source.link,[source]),source);assert.throws(()=>resolveLeadSource("https://wrong.example",[source]),/not in the supplied RSS candidates/);assert.throws(()=>resolveLeadSource("",[source]),/did not select a lead source/);});
test("public image URL uses the verified Worker origin and safe object key",()=>{assert.equal(DEFAULT_IMAGE_PUBLIC_BASE_URL,"https://vz-ai-editorial-engine.nova-e33e2a.workers.dev");assert.equal(editorialImageUrl(DEFAULT_IMAGE_PUBLIC_BASE_URL,"editorial/2026/12/28/story.jpg"),DEFAULT_IMAGE_PUBLIC_BASE_URL+"/image/editorial/2026/12/28/story.jpg");assert.throws(()=>editorialImageUrl("http://images.example","editorial/2026/12/28/story.jpg"),/HTTPS origin/);assert.throws(()=>editorialImageUrl("https://images.example/path","../story.jpg"),/HTTPS origin/);});
test("dedicated AI image is signature-validated and stored in D1 with lead metadata",async()=>{const bindings=env();const result=await generateEditorialImage(bindings,{slug:"2026-12-28-bitcoin-etf-story-a",leadSource:source,imagePrompt:"A realistic editorial scene about institutional Bitcoin ETF flows and trading desks."});assert.match(result.url,/^https:\/\/vz-ai-editorial-engine/);assert.equal(result.contentType,"image/jpeg");const row=bindings.rows.get(result.key);assert.equal(row.source_url,source.link);assert.equal(row.content_type,"image/jpeg");});
test("publication fails closed when D1 is missing",async()=>{const bindings=env();delete bindings.DB;await assert.rejects(()=>generateEditorialImage(bindings,{slug:"story",leadSource:source,imagePrompt:"A realistic editorial scene about institutional Bitcoin ETF flows and trading desks."}),/D1 DB binding is unavailable/);});
test("invalid model image bytes are rejected and never stored",async()=>{const bindings=env();bindings.AI.run=async()=>({image:btoa("not an image")});await assert.rejects(()=>generateEditorialImage(bindings,{slug:"story",leadSource:source,imagePrompt:"A realistic editorial scene about institutional Bitcoin ETF flows and trading desks."}),/signature validation/);assert.equal(bindings.rows.size,0);});
test("images above the D1 safe value limit are rejected",async()=>{const bindings=env();bindings.AI.run=async()=>({image:btoa("\xff\xd8\xff"+"a".repeat(1_900_001))});await assert.rejects(()=>generateEditorialImage(bindings,{slug:"story",leadSource:source,imagePrompt:"A realistic editorial scene about institutional Bitcoin ETF flows and trading desks."}),/2 MB value limit/);});
test("public image route returns stored bytes and rejects unknown keys",async()=>{const bindings=env();const key="editorial/2026/12/28/story.jpg";bindings.rows.set(key,{image_data:new Uint8Array([1,2]),content_type:"image/jpeg"});const response=await serveEditorialImage(bindings.DB,key);assert.equal(response.status,200);assert.equal(response.headers.get("content-type"),"image/jpeg");assert.deepEqual(new Uint8Array(await response.arrayBuffer()),new Uint8Array([1,2]));assert.equal((await serveEditorialImage(bindings.DB,"../private.txt")).status,404);});
test("orphaned D1 image can be removed after article insert failure",async()=>{const bindings=env();const key="editorial/2026/12/28/story.jpg";bindings.rows.set(key,{image_data:new Uint8Array([1]),content_type:"image/jpeg"});await deleteEditorialImage(bindings.DB,key);assert.equal(bindings.rows.has(key),false);});

test("Persian-only and punctuation-only titles produce valid unique editorial image slugs",()=>{assert.equal(editorialArticleSlug("2026-12-29","عنوان فارسی","-b"),"2026-12-29-market-news-b");assert.equal(editorialArticleSlug("2026-12-29","Institutional Bitcoin ETF flows","-a"),"2026-12-29-institutional-bitcoin-etf-flows-a");assert.match(editorialArticleSlug("2026-12-29","عنوان فارسی","-c"),/^[a-z0-9]+(?:-[a-z0-9]+)*$/);});

test('public image route returns the complete D1 ArrayBuffer and declares its byte length', async () => {
  const bindings=env();
  const key='editorial/2026/12/29/story.jpg';
  const expected=new Uint8Array([0xff,0xd8,0xff,0x01,0x02]);
  bindings.rows.set(key,{image_data:expected.buffer,content_type:'image/jpeg'});
  const response=await serveEditorialImage(bindings.DB,key);
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-length'),String(expected.byteLength));
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()),expected);
});

test('public image route does not return HTTP 200 for an empty stored blob', async () => {
  const bindings=env();
  const key='editorial/2026/12/29/empty.jpg';
  bindings.rows.set(key,{image_data:new Uint8Array(0),content_type:'image/jpeg'});
  const response=await serveEditorialImage(bindings.DB,key);
  assert.equal(response.status,404);
});
