import { json, sameOrigin } from './_lib/auth.ts';

export async function onRequestPost({ request }) {
  if (!sameOrigin(request)) return json({ ok: false, error: 'forbidden_origin' }, 403);
  return json({ ok: true }, 200, {
    'set-cookie': 'vz_mt5_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'
  });
}
