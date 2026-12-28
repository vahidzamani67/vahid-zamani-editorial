import { json, hasSession } from './_lib/auth.ts';

export async function onRequestGet({ request, env }) {
  if (!env.MT5_DB || !env.MT5_SESSION_SECRET) return json({ ok: false, error: 'service_not_configured' }, 503);
  if (!(await hasSession(request, env.MT5_SESSION_SECRET))) return json({ ok: false, error: 'unauthorized' }, 401);

  const account = await env.MT5_DB.prepare(
    'SELECT account_login, server, currency, leverage, balance, equity, margin, free_margin, floating_profit, updated_at FROM mt5_accounts ORDER BY updated_at DESC LIMIT 1'
  ).first();

  if (!account) return json({ ok: true, connected: false, account: null, positions: [], deals: [], lastSync: null });

  const results = await Promise.all([
    env.MT5_DB.prepare(
      'SELECT ticket, symbol, position_type, volume, price_open, price_current, stop_loss, take_profit, profit, swap, commission, opened_at FROM mt5_positions WHERE account_login = ? ORDER BY opened_at DESC LIMIT 250'
    ).bind(account.account_login).all(),
    env.MT5_DB.prepare(
      'SELECT ticket, order_ticket, position_id, symbol, deal_type, entry_type, volume, price, profit, commission, swap, fee, deal_time, comment FROM mt5_deals WHERE account_login = ? ORDER BY deal_time DESC LIMIT 250'
    ).bind(account.account_login).all(),
    env.MT5_DB.prepare(
      'SELECT completed_at, positions_count, deals_received, deals_from, deals_to FROM mt5_sync_runs WHERE account_login = ? ORDER BY completed_at DESC LIMIT 1'
    ).bind(account.account_login).first(),
    env.MT5_DB.prepare(
      'SELECT COALESCE(SUM(profit + commission + swap + fee), 0) AS net_profit, COUNT(*) AS deals_count FROM mt5_deals WHERE account_login = ?'
    ).bind(account.account_login).first()
  ]);

  return json({
    ok: true,
    connected: true,
    account,
    positions: results[0].results || [],
    deals: results[1].results || [],
    lastSync: results[2] || null,
    realized: results[3] || { net_profit: 0, deals_count: 0 }
  });
}
