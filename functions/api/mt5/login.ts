import { json, safeEqual, makeSessionCookie, hashText, sameOrigin } from './_lib/auth.ts';

export async function onRequestPost({ request, env }) {
  if (!env.MT5_DB || !env.MT5_DASHBOARD_PASSWORD || !env.MT5_SESSION_SECRET) return json({ ok: false, error: 'service_not_configured' }, 503);
  if (!sameOrigin(request)) return json({ ok: false, error: 'forbidden_origin' }, 403);

  let body;
  try {
    const length = Number(request.headers.get('content-length') || 0);
    if (length > 2048) return json({ ok: false, error: 'invalid_request' }, 400);
    body = await request.json();
  } catch (_) {
    return json({ ok: false, error: 'invalid_json' }, 400);
  }

  const password = typeof body?.password === 'string' ? body.password : '';
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const ipHash = await hashText(ip + ':' + env.MT5_SESSION_SECRET);
  const now = Date.now();
  const prior = await env.MT5_DB.prepare('SELECT attempts, window_started_at FROM mt5_login_attempts WHERE ip_hash = ?').bind(ipHash).first();
  if (prior && now - Number(prior.window_started_at) < 900000 && Number(prior.attempts) >= 5) {
    return json({ ok: false, error: 'too_many_attempts' }, 429, { 'retry-after': '900' });
  }

  if (!safeEqual(password, env.MT5_DASHBOARD_PASSWORD)) {
    await env.MT5_DB.prepare(
      'INSERT INTO mt5_login_attempts (ip_hash, attempts, window_started_at, updated_at) VALUES (?, 1, ?, ?) ON CONFLICT(ip_hash) DO UPDATE SET attempts=CASE WHEN ? - window_started_at >= 900000 THEN 1 ELSE attempts + 1 END, window_started_at=CASE WHEN ? - window_started_at >= 900000 THEN ? ELSE window_started_at END, updated_at=?'
    ).bind(ipHash, now, now, now, now, now, now).run();
    return json({ ok: false, error: 'invalid_credentials' }, 401);
  }

  await env.MT5_DB.prepare('DELETE FROM mt5_login_attempts WHERE ip_hash = ?').bind(ipHash).run();
  const cookie = await makeSessionCookie(env.MT5_SESSION_SECRET);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}
