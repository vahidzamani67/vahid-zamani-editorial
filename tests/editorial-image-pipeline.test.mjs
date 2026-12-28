import assert from "node:assert/strict";
import test from "node:test";
import { editorialImageUrl, generateEditorialImage, resolveLeadSource, serveEditorialImage } from "../workers/editorial-engine/image-pipeline.mjs";
const source = { title: "Bitcoin ETF flows", link: "https://example.com/etf" };
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);
const base64 = btoa(String.fromCharCode(...jpeg));
const env = () => ({
  IMAGE_PUBLIC_BASE_URL: "https://vz-ai-editorial-engine.example.workers.dev",
  AI: { run: async (model, input) => { assert.equal(model, "@cf/black-forest-labs/flux-1-schnell"); assert.match(input.prompt, /No text/); return { image: base64 }; } },
  IMAGE_BUCKET: { put: async (key, bytes, options) => { env.stored = { key, bytes, options }; } }
});
test("lead source must exactly match one supplied RSS candidate", () => {
  assert.equal(resolveLeadSource(source.link, [source]), source);
  assert.throws(() => resolveLeadSource("https://wrong.example", [source]), /not in the supplied RSS candidates/);
  assert.throws(() => resolveLeadSource("", [source]), /did not select a lead source/);
});
test("public image URL is constrained to an HTTPS origin and safe object key", () => {
  assert.equal(editorialImageUrl("https://images.example", "editorial/2026/12/28/story.jpg"), "https://images.example/image/editorial/2026/12/28/story.jpg");
  assert.throws(() => editorialImageUrl("http://images.example", "editorial/2026/12/28/story.jpg"), /HTTPS origin/);
  assert.throws(() => editorialImageUrl("https://images.example/path", "../story.jpg"), /HTTPS origin/);
});
test("dedicated image is generated, signature-validated, and stored with lead-source metadata", async () => {
  const bindings = env();
  const result = await generateEditorialImage(bindings, { slug: "2026-12-28-bitcoin-etf-story-a", leadSource: source, imagePrompt: "A realistic editorial scene about institutional Bitcoin ETF flows and trading desks." });
  assert.match(result.url, /^https:\/\/vz-ai-editorial-engine/);
  assert.equal(result.contentType, "image/jpeg");
  assert.equal(env.stored.options.customMetadata.sourceUrl, source.link);
  assert.equal(env.stored.options.httpMetadata.contentType, "image/jpeg");
});
test("publication image generation fails closed when R2 is missing", async () => {
  const bindings = env(); delete bindings.IMAGE_BUCKET;
  await assert.rejects(() => generateEditorialImage(bindings, { slug: "story", leadSource: source, imagePrompt: "A realistic editorial scene about institutional Bitcoin ETF flows and trading desks." }), /R2 IMAGE_BUCKET binding is unavailable/);
});
test("invalid model image bytes are rejected and never stored", async () => {
  const bindings = env(); bindings.AI.run = async () => ({ image: btoa("not an image") });
  await assert.rejects(() => generateEditorialImage(bindings, { slug: "story", leadSource: source, imagePrompt: "A realistic editorial scene about institutional Bitcoin ETF flows and trading desks." }), /signature validation/);
});
test("public image route returns stored objects and rejects unknown keys", async () => {
  const bucket = { get: async (key) => key.endsWith("story.jpg") ? { body: new Uint8Array([1, 2]), httpMetadata: { contentType: "image/jpeg" } } : null };
  const response = await serveEditorialImage(bucket, "editorial/2026/12/28/story.jpg");
  assert.equal(response.status, 200); assert.equal(response.headers.get("content-type"), "image/jpeg");
  assert.equal((await serveEditorialImage(bucket, "../private.txt")).status, 404);
});
