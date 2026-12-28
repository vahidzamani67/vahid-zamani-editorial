export const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

export function resolveLeadSource(url, items) {
  if (typeof url !== "string" || !url.trim()) throw new Error("Quality gate failed: AI did not select a lead source URL.");
  const match = (items || []).find((item) => item.link === url.trim());
  if (!match) throw new Error("Quality gate failed: selected lead source is not in the supplied RSS candidates.");
  return match;
}

export function editorialImageUrl(base, key) {
  if (typeof base !== "string" || !base.trim()) throw new Error("Editorial image public base URL is not configured.");
  const url = new URL(base);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Editorial image public base URL must be an HTTPS origin without path, credentials, query, or fragment.");
  }
  if (!/^editorial\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+\.(?:jpg|png)$/.test(key)) throw new Error("Invalid editorial image object key.");
  return `${url.origin}/image/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function generateEditorialImage(env, { slug, leadSource, imagePrompt }) {
  if (!env?.AI?.run) throw new Error("Workers AI binding is unavailable; editorial image generation is required.");
  if (!env?.IMAGE_BUCKET?.put) throw new Error("R2 IMAGE_BUCKET binding is unavailable; publication withheld.");
  if (typeof imagePrompt !== "string" || imagePrompt.trim().length < 40 || imagePrompt.length > 1800) {
    throw new Error("Quality gate failed: image prompt must be 40-1800 characters.");
  }
  const prompt = `${imagePrompt.trim()}\n\nCreate a premium financial-news editorial photograph, landscape 16:9 composition, cinematic but credible, sophisticated dark charcoal and restrained warm-gold accents, realistic materials and lighting. No text, letters, numbers, logos, watermarks, UI, charts, or fabricated identifiable people.`;
  const result = await env.AI.run(IMAGE_MODEL, { prompt, steps: 8 });
  const encoded = result?.image;
  if (typeof encoded !== "string" || !encoded || encoded.length > 12_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new Error("Image model returned an empty or invalid base64 image.");
  }
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const jpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  if (!jpeg && !png) throw new Error("Image model output failed JPEG/PNG signature validation.");
  const extension = jpeg ? "jpg" : "png";
  const contentType = jpeg ? "image/jpeg" : "image/png";
  const date = new Date().toISOString().slice(0, 10).split("-");
  const safeSlug = String(slug || "").toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(safeSlug)) throw new Error("Invalid article slug for image storage.");
  const key = `editorial/${date[0]}/${date[1]}/${date[2]}/${safeSlug}.${extension}`;
  const url = editorialImageUrl(env.IMAGE_PUBLIC_BASE_URL, key);
  await env.IMAGE_BUCKET.put(key, bytes, {
    httpMetadata: { contentType, cacheControl: "public, max-age=31536000, immutable" },
    customMetadata: { sourceUrl: leadSource.link, sourceTitle: String(leadSource.title || "").slice(0, 200), model: IMAGE_MODEL }
  });
  return { key, url, contentType, bytes: bytes.length };
}

export async function serveEditorialImage(bucket, key) {
  if (!bucket?.get || !/^editorial\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+\.(?:jpg|png)$/.test(key)) return new Response("Not found", { status: 404 });
  const object = await bucket.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers({
    "content-type": object.httpMetadata?.contentType || "application/octet-stream",
    "cache-control": object.httpMetadata?.cacheControl || "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff"
  });
  if (object.httpEtag) headers.set("etag", object.httpEtag);
  return new Response(object.body, { headers });
}
