const encoder = new TextEncoder();

export function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store, private',
      'x-content-type-options': 'nosniff',
      ...extraHeaders
    }
  });
}

export function safeEqual(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) {
    diff |= (left.charCodeAt(i % (left.length || 1)) || 0) ^ (right.charCodeAt(i % (right.length || 1)) || 0);
  }
  return diff === 0;
}

function toBase64Url(bytes) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized + '='.repeat((4 - normalized.length % 4) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function sign(value, secret) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value)));
}

export async function makeSessionCookie(secret) {
  const payload = toBase64Url(encoder.encode(JSON.stringify({ v: 1, exp: Date.now() + 8 * 60 * 60 * 1000 })));
  const signature = toBase64Url(await sign(payload, secret));
  return 'vz_mt5_session=' + payload + '.' + signature + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=28800';
}

export async function hasSession(request, secret) {
  if (!secret) return false;
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.split(';').map(x => x.trim()).find(x => x.startsWith('vz_mt5_session='));
  if (!match) return false;
  const token = match.slice('vz_mt5_session='.length);
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  try {
    const expected = toBase64Url(await sign(parts[0], secret));
    if (!safeEqual(expected, parts[1])) return false;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(parts[0])));
    return payload && payload.v === 1 && Number.isFinite(payload.exp) && payload.exp > Date.now();
  } catch (_) {
    return false;
  }
}

export async function hashText(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return toBase64Url(new Uint8Array(digest));
}

export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch (_) {
    return false;
  }
}
