import { json, safeEqual } from './_lib/auth.ts';

async function readLimited(request, limit) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('empty_body');
  const chunks = [];
  let total = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > limit) {
      await reader.cancel();
      throw new Error('payload_too_large');
    }
    chunks.push(part.value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function text(value, max, field, required = false) {
  const result = String(value ?? '').trim();
  if (required && !result) throw new Error('invalid_' + field);
  if (result.length > max) throw new Error('invalid_' + field);
  return result;
}

function number(value, field, fallback = 0) {
  const result = value === undefined || value === null || value === '' ? fallback : Number(value);
  if (!Number.isFinite(result) || Math.abs(result) > 1e15) throw new Error('invalid_' + field);
  return result;
}

function iso(value, field, optional = false) {
  if ((value === undefined || value === null || value === '') && optional) return null;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error('invalid_' + field);
  return new Date(parsed).toISOString();
}

export async function onRequestPost({ request, env }) {
  if (!env.MT5_DB || !env.MT5_INGEST_TOKEN) return json({ ok: false, error: 'service_not_configured' }, 503);
  const authorization = request.headers.get('authorization') || '';
  const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!safeEqual(supplied, env.MT5_INGEST_TOKEN)) return json({ ok: false, error: 'unauthorized' }, 401);

  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > 262144) return json({ ok: false, error: 'payload_too_large' }, 413);

  let payload;
  try {
    payload = JSON.parse(await readLimited(request, 262144));
  } catch (error) {
    return json({ ok: false, error: error.message === 'payload_too_large' ? 'payload_too_large' : 'invalid_json' }, error.message === 'payload_too_large' ? 413 : 400);
  }

  try {
    if (!payload || payload.version !== 1 || !payload.account || !Array.isArray(payload.positions) || !Array.isArray(payload.deals)) throw new Error('invalid_payload');
    if (payload.positions.length > 250 || payload.deals.length > 500) throw new Error('batch_limit_exceeded');

    const account = payload.account;
    const login = text(account.login, 32, 'account_login', true);
    if (!/^[0-9]{3,32}$/.test(login)) throw new Error('invalid_account_login');
    const server = text(account.server, 100, 'server', true);
    const currency = text(account.currency, 10, 'currency', true).toUpperCase();
    const leverage = Math.max(0, Math.min(1000, Math.round(number(account.leverage, 'leverage'))));
    const balance = number(account.balance, 'balance');
    const equity = number(account.equity, 'equity');
    const margin = number(account.margin, 'margin');
    const freeMargin = number(account.freeMargin, 'free_margin');
    const floatingProfit = number(account.profit, 'profit');
    const now = new Date().toISOString();
    const sync = payload.sync || {};
    const syncFrom = iso(sync.dealsFrom, 'deals_from', true);
    const syncTo = iso(sync.dealsTo, 'deals_to', true);
    const runId = crypto.randomUUID();

    const snapshotDate = now.slice(0, 10);
    const statements = [
      env.MT5_DB.prepare(
        'INSERT INTO mt5_accounts (account_login, server, currency, leverage, balance, equity, margin, free_margin, floating_profit, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(account_login) DO UPDATE SET server=excluded.server, currency=excluded.currency, leverage=excluded.leverage, balance=excluded.balance, equity=excluded.equity, margin=excluded.margin, free_margin=excluded.free_margin, floating_profit=excluded.floating_profit, updated_at=excluded.updated_at'
      ).bind(login, server, currency, leverage, balance, equity, margin, freeMargin, floatingProfit, now),
      env.MT5_DB.prepare('DELETE FROM mt5_positions WHERE account_login = ?').bind(login),
      env.MT5_DB.prepare(
        'INSERT INTO mt5_account_snapshots (account_login, snapshot_date, snapshot_at, opening_at, opening_equity, currency, balance, equity, margin, free_margin, floating_profit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(account_login, snapshot_date) DO UPDATE SET snapshot_at=excluded.snapshot_at, currency=excluded.currency, balance=excluded.balance, equity=excluded.equity, margin=excluded.margin, free_margin=excluded.free_margin, floating_profit=excluded.floating_profit'
      ).bind(login, snapshotDate, now, now, equity, currency, balance, equity, margin, freeMargin, floatingProfit)
    ];

    for (const item of payload.positions) {
      const ticket = text(item.ticket, 40, 'position_ticket', true);
      const symbol = text(item.symbol, 32, 'position_symbol', true);
      const type = text(item.type, 20, 'position_type', true);
      statements.push(env.MT5_DB.prepare(
        'INSERT INTO mt5_positions (account_login, ticket, symbol, position_type, volume, price_open, price_current, stop_loss, take_profit, profit, swap, commission, opened_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(account_login, ticket) DO UPDATE SET symbol=excluded.symbol, position_type=excluded.position_type, volume=excluded.volume, price_open=excluded.price_open, price_current=excluded.price_current, stop_loss=excluded.stop_loss, take_profit=excluded.take_profit, profit=excluded.profit, swap=excluded.swap, commission=excluded.commission, opened_at=excluded.opened_at, updated_at=excluded.updated_at'
      ).bind(
        login, ticket, symbol, type,
        number(item.volume, 'position_volume'),
        number(item.priceOpen, 'position_price_open'),
        number(item.priceCurrent, 'position_price_current'),
        number(item.sl, 'position_sl'),
        number(item.tp, 'position_tp'),
        number(item.profit, 'position_profit'),
        number(item.swap, 'position_swap'),
        number(item.commission, 'position_commission'),
        iso(item.timeOpen, 'position_time_open', true),
        now
      ));
    }

    for (const item of payload.deals) {
      const rawType = text(item.type, 24, 'deal_type', true).toUpperCase();
      const normalizedType = rawType.replace(/^DEAL_TYPE_/, '');
      const rawSymbol = text(item.symbol, 32, 'deal_symbol');
      const nonTradingTypes = new Set(['BALANCE', 'CREDIT', 'CHARGE', 'CORRECTION', 'BONUS', 'COMMISSION', 'INTEREST', 'TAX']);
      // Deposits/withdrawals and account adjustments are not market trades and often have no symbol.
      // Keep account balance/equity sync intact, but do not store these as symbol-based trade deals.
      if (nonTradingTypes.has(normalizedType)) {
        const operationTicket = text(item.ticket, 40, 'operation_ticket', true);
        statements.push(env.MT5_DB.prepare(
          'INSERT INTO mt5_account_operations (account_login, ticket, operation_type, amount, commission, swap, fee, occurred_at, comment) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(account_login, ticket) DO UPDATE SET operation_type=excluded.operation_type, amount=excluded.amount, commission=excluded.commission, swap=excluded.swap, fee=excluded.fee, occurred_at=excluded.occurred_at, comment=excluded.comment'
        ).bind(
          login, operationTicket, rawType,
          number(item.profit, 'operation_amount'),
          number(item.commission, 'operation_commission'),
          number(item.swap, 'operation_swap'),
          number(item.fee, 'operation_fee'),
          iso(item.time, 'operation_time'),
          text(item.comment, 200, 'operation_comment')
        ));
        continue;
      }
      const ticket = text(item.ticket, 40, 'deal_ticket', true);
      const symbol = text(rawSymbol, 32, 'deal_symbol', true);
      const type = rawType;
      const entry = text(item.entry, 24, 'deal_entry', true);
      statements.push(env.MT5_DB.prepare(
        'INSERT INTO mt5_deals (account_login, ticket, order_ticket, position_id, symbol, deal_type, entry_type, volume, price, profit, commission, swap, fee, deal_time, comment) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(account_login, ticket) DO UPDATE SET order_ticket=excluded.order_ticket, position_id=excluded.position_id, symbol=excluded.symbol, deal_type=excluded.deal_type, entry_type=excluded.entry_type, volume=excluded.volume, price=excluded.price, profit=excluded.profit, commission=excluded.commission, swap=excluded.swap, fee=excluded.fee, deal_time=excluded.deal_time, comment=excluded.comment'
      ).bind(
        login, ticket,
        text(item.orderTicket, 40, 'deal_order_ticket'),
        text(item.positionId, 40, 'deal_position_id'),
        symbol, type, entry,
        number(item.volume, 'deal_volume'),
        number(item.price, 'deal_price'),
        number(item.profit, 'deal_profit'),
        number(item.commission, 'deal_commission'),
        number(item.swap, 'deal_swap'),
        number(item.fee, 'deal_fee'),
        iso(item.time, 'deal_time'),
        text(item.comment, 200, 'deal_comment')
      ));
    }

    statements.push(env.MT5_DB.prepare(
      'INSERT INTO mt5_sync_runs (id, account_login, started_at, completed_at, positions_count, deals_received, deals_from, deals_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(runId, login, now, now, payload.positions.length, payload.deals.length, syncFrom, syncTo));

    await env.MT5_DB.batch(statements);
    return json({ ok: true, account: login, positionsReceived: payload.positions.length, dealsReceived: payload.deals.length, syncedAt: now });
  } catch (error) {
    const message = String(error?.message || 'invalid_payload');
    const status = message === 'batch_limit_exceeded' ? 413 : 400;
    return json({ ok: false, error: message.slice(0, 80) }, status);
  }
}
