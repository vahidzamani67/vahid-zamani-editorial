export const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
export const DEFAULT_IMAGE_PUBLIC_BASE_URL = "https://vz-ai-editorial-engine.nova-e33e2a.workers.dev";

export function editorialArticleSlug(date, title, suffix) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("Invalid editorial publication date.");
  }
  if (!["-a", "-b", "-c"].includes(suffix)) {
    throw new Error("Invalid editorial article suffix.");
  }
  const normalizedTitle = String(title || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-")
    .slice(0, 55)
    .replace(/-+$/g, "");
  const safeTitle = normalizedTitle || "market-news";
  return date + "-" + safeTitle + suffix;
}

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
  return url.origin + "/image/" + key.split("/").map(encodeURIComponent).join("/");
}

async function ensureEditorialImageTable(db) {
  if (!db?.prepare) throw new Error("D1 DB binding is unavailable; editorial image storage is required.");
  await db.prepare("CREATE TABLE IF NOT EXISTS editorial_images (image_key TEXT PRIMARY KEY, image_data BLOB NOT NULL, content_type TEXT NOT NULL, source_url TEXT NOT NULL, source_title TEXT NOT NULL, model TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)").run();
}

export async function generateEditorialImage(env, { slug, leadSource, imagePrompt }) {
  if (!env?.AI?.run) throw new Error("Workers AI binding is unavailable; editorial image generation is required.");
  if (!env?.DB?.prepare) throw new Error("D1 DB binding is unavailable; publication withheld.");
  if (typeof imagePrompt !== "string" || imagePrompt.trim().length < 40 || imagePrompt.length > 1800) {
    throw new Error("Quality gate failed: image prompt must be 40-1800 characters.");
  }
  const prompt = imagePrompt.trim() + "\n\nCreate a premium financial-news editorial photograph, landscape 16:9 composition, cinematic but credible, sophisticated dark charcoal and restrained warm-gold accents, realistic materials and lighting. No text, letters, numbers, logos, watermarks, UI, charts, or fabricated identifiable people.";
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
  if (bytes.length > 1_900_000) throw new Error("Generated image exceeds the safe D1 2 MB value limit; publication withheld.");
  const extension = jpeg ? "jpg" : "png";
  const contentType = jpeg ? "image/jpeg" : "image/png";
  const date = new Date().toISOString().slice(0, 10).split("-");
  const safeSlug = String(slug || "").toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(safeSlug)) throw new Error("Invalid article slug for image storage.");
  const key = "editorial/" + date[0] + "/" + date[1] + "/" + date[2] + "/" + safeSlug + "." + extension;
  const base = env.IMAGE_PUBLIC_BASE_URL || DEFAULT_IMAGE_PUBLIC_BASE_URL;
  const url = editorialImageUrl(base, key);
  await ensureEditorialImageTable(env.DB);
  await env.DB.prepare("INSERT INTO editorial_images(image_key,image_data,content_type,source_url,source_title,model) VALUES(?,?,?,?,?,?) ON CONFLICT(image_key) DO UPDATE SET image_data=excluded.image_data,content_type=excluded.content_type,source_url=excluded.source_url,source_title=excluded.source_title,model=excluded.model,created_at=CURRENT_TIMESTAMP")
    .bind(key, bytes, contentType, leadSource.link, String(leadSource.title || "").slice(0, 200), IMAGE_MODEL).run();
  return { key, url, contentType, bytes: bytes.length };
}

export async function deleteEditorialImage(db, key) {
  if (!db?.prepare || !/^editorial\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+\.(?:jpg|png)$/.test(key)) return;
  await db.prepare("DELETE FROM editorial_images WHERE image_key=?").bind(key).run();
}

export async function serveEditorialImage(db, key) {
  if (!db?.prepare || !/^editorial\/\d{4}\/\d{2}\/\d{2}\/[a-z0-9-]+\.(?:jpg|png)$/.test(key)) return new Response("Not found", { status: 404 });
  const row = await db.prepare("SELECT image_data,content_type FROM editorial_images WHERE image_key=?").bind(key).first();
  if (!row?.image_data) return new Response("Not found", { status: 404 });
  const stored = row.image_data;
  const bytes = stored instanceof ArrayBuffer
    ? new Uint8Array(stored)
    : ArrayBuffer.isView(stored)
      ? new Uint8Array(stored.buffer, stored.byteOffset, stored.byteLength)
      : Array.isArray(stored)
        ? Uint8Array.from(stored)
        : null;
  if (!bytes?.byteLength) return new Response("Image data is empty or unreadable", { status: 404 });
  const headers = new Headers({
    "content-type": row.content_type || "application/octet-stream",
    "content-length": String(bytes.byteLength),
    "cache-control": "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff"
  });
  return new Response(bytes, { headers });
}
