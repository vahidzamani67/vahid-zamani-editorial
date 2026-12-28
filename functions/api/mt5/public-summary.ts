import { json } from './_lib/auth.ts';

const EXIT_TYPES = "('DEAL_ENTRY_OUT','DEAL_ENTRY_OUT_BY','DEAL_ENTRY_INOUT')";

function tehranPeriodStarts(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const part = key => Number(parts.find(x => x.type === key)?.value || 0);
  const y = part('year'), m = part('month'), d = part('day');
  const offset = 210 * 60 * 1000;
  const localDay = new Date(Date.UTC(y, m - 1, d));
  const today = new Date(localDay.getTime() - offset);
  const monday = new Date(localDay);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const month = new Date(Date.UTC(y, m - 1, 1));
  return { today: today.getTime(), week: monday.getTime() - offset, month: month.getTime() - offset, quarter: now.getTime() - 90 * 86400000, all: 0 };
}

function summarizeTrades(trades, snapshots, operations) {
  const net = trades.reduce((sum, trade) => sum + Number(trade.net_profit || 0), 0);
  const wins = trades.filter(x => Number(x.net_profit) > 0);
  const losses = trades.filter(x => Number(x.net_profit) < 0);
  const grossWins = wins.reduce((sum, x) => sum + Number(x.net_profit), 0);
  const grossLosses = Math.abs(losses.reduce((sum, x) => sum + Number(x.net_profit), 0));
  const periods = {};
  for (const [key, start] of Object.entries(tehranPeriodStarts())) {
    const rows = key === 'all' ? trades : trades.filter(x => Date.parse(x.closed_at) >= start);
    periods[key] = { net_profit: rows.reduce((sum, x) => sum + Number(x.net_profit || 0), 0), trades: rows.length };
  }
  let index = 100, peak = 100, maxDrawdown = 0;
  const curve = [];
  const sortedSnapshots = [...snapshots].sort((a, b) => String(a.snapshot_date).localeCompare(String(b.snapshot_date)));
  const cashFlows = operations.filter(op => ['DEAL_TYPE_BALANCE','DEAL_TYPE_CREDIT','BALANCE','CREDIT'].includes(String(op.operation_type).toUpperCase()));
  for (let i = 0; i < sortedSnapshots.length; i++) {
    const current = sortedSnapshots[i];
    let dailyReturnPct = 0;
    const previous = i > 0 ? sortedSnapshots[i - 1] : null;
    const periodStartAt = previous ? previous.snapshot_at : (current.opening_at || current.snapshot_at);
    const periodStartEquity = previous ? Number(previous.equity || 0) : Number(current.opening_equity ?? current.equity ?? 0);
    const currentAt = Date.parse(current.snapshot_at);
    const startAt = Date.parse(periodStartAt);
    const flows = cashFlows.filter(op => Date.parse(op.occurred_at) > startAt && Date.parse(op.occurred_at) <= currentAt).reduce((sum, op) => sum + Number(op.amount || 0), 0);
    if (i === 0 && periodStartEquity > 0) {
      curve.push({ date: current.snapshot_date, snapshot_at: periodStartAt, index: 100, equity: periodStartEquity, daily_return_pct: 0 });
    }
    if (periodStartEquity > 0) {
      const dailyReturn = (Number(current.equity || 0) - periodStartEquity - flows) / periodStartEquity;
      dailyReturnPct = dailyReturn * 100;
      index *= 1 + dailyReturn;
    }
    peak = Math.max(peak, index);
    if (peak > 0) maxDrawdown = Math.max(maxDrawdown, (peak - index) / peak * 100);
    if (!curve.length || curve[curve.length - 1].snapshot_at !== current.snapshot_at) {
      curve.push({ date: current.snapshot_date, snapshot_at: current.snapshot_at, index, equity: Number(current.equity || 0), daily_return_pct: dailyReturnPct });
    }
  }
  return {
    closed_count: trades.length, wins: wins.length, losses: losses.length,
    win_rate: trades.length ? wins.length / trades.length * 100 : null,
    net_profit: net, gross_profit: grossWins, gross_loss: grossLosses,
    profit_factor: grossLosses > 0 ? grossWins / grossLosses : (grossWins > 0 ? null : 0),
    average_net: trades.length ? net / trades.length : 0,
    compound_return_pct: curve.length > 1 ? index - 100 : null,
    max_drawdown_pct: curve.length > 1 ? maxDrawdown : null, curve, periods
  };
}

export async function onRequestGet({ env }) {
  if (!env.MT5_DB) return json({ ok: false, error: 'service_not_configured' }, 503, { 'cache-control': 'no-store' });
  const account = await env.MT5_DB.prepare(
    'SELECT account_login, currency, leverage, balance, equity, margin, free_margin, floating_profit, updated_at FROM mt5_accounts ORDER BY updated_at DESC LIMIT 1'
  ).first();
  if (!account) return json({ ok: true, connected: false, account: null, positions: [], closedTrades: [], lastSync: null, performance: null }, 200, { 'cache-control': 'no-store' });
  const login = account.account_login;
  const results = await Promise.all([
    env.MT5_DB.prepare('SELECT symbol, position_type, volume, price_open, price_current, stop_loss, take_profit, profit, swap, commission, opened_at FROM mt5_positions WHERE account_login = ? ORDER BY opened_at DESC LIMIT 100').bind(login).all(),
    null,
    env.MT5_DB.prepare('SELECT completed_at, positions_count, deals_received, deals_from, deals_to FROM mt5_sync_runs WHERE account_login = ? ORDER BY completed_at DESC LIMIT 1').bind(login).first(),
    env.MT5_DB.prepare(
      'WITH grouped AS (SELECT position_id, MAX(symbol) AS symbol, MIN(CASE WHEN entry_type = \'DEAL_ENTRY_IN\' THEN deal_time END) AS opened_at, MAX(CASE WHEN entry_type IN ' + EXIT_TYPES + ' THEN deal_time END) AS closed_at, MAX(CASE WHEN entry_type = \'DEAL_ENTRY_IN\' THEN deal_type END) AS direction, SUM(CASE WHEN entry_type = \'DEAL_ENTRY_IN\' THEN volume ELSE 0 END) AS volume, CASE WHEN SUM(CASE WHEN entry_type = \'DEAL_ENTRY_IN\' THEN volume ELSE 0 END) > 0 THEN SUM(CASE WHEN entry_type = \'DEAL_ENTRY_IN\' THEN price * volume ELSE 0 END) / SUM(CASE WHEN entry_type = \'DEAL_ENTRY_IN\' THEN volume ELSE 0 END) ELSE 0 END AS entry_price, CASE WHEN SUM(CASE WHEN entry_type IN ' + EXIT_TYPES + ' THEN volume ELSE 0 END) > 0 THEN SUM(CASE WHEN entry_type IN ' + EXIT_TYPES + ' THEN price * volume ELSE 0 END) / SUM(CASE WHEN entry_type IN ' + EXIT_TYPES + ' THEN volume ELSE 0 END) ELSE 0 END AS exit_price, SUM(profit + commission + swap + fee) AS net_profit FROM mt5_deals WHERE account_login = ? AND position_id IS NOT NULL AND position_id != \'\' AND position_id != \'0\' GROUP BY position_id HAVING SUM(CASE WHEN entry_type IN ' + EXIT_TYPES + ' THEN 1 ELSE 0 END) > 0) SELECT * FROM grouped g WHERE NOT EXISTS (SELECT 1 FROM mt5_positions p WHERE p.account_login = ? AND p.ticket = g.position_id) ORDER BY closed_at DESC LIMIT 10000'
    ).bind(login, login).all(),
    env.MT5_DB.prepare('SELECT snapshot_date, snapshot_at, opening_at, opening_equity, equity FROM mt5_account_snapshots WHERE account_login = ? ORDER BY snapshot_date ASC LIMIT 4000').bind(login).all(),
    env.MT5_DB.prepare('SELECT operation_type, amount, occurred_at FROM mt5_account_operations WHERE account_login = ? ORDER BY occurred_at ASC LIMIT 10000').bind(login).all()
  ]);
  const closedTrades = results[3].results || [];
  const performance = summarizeTrades(closedTrades, results[4].results || [], results[5].results || []);
  return json({
    ok: true, connected: true, account: { currency: account.currency, leverage: account.leverage, balance: account.balance, equity: account.equity, margin: account.margin, free_margin: account.free_margin, floating_profit: account.floating_profit, updated_at: account.updated_at },
    positions: (results[0].results || []).map(p => ({ symbol:p.symbol, position_type:p.position_type, volume:p.volume, price_open:p.price_open, price_current:p.price_current, stop_loss:p.stop_loss, take_profit:p.take_profit, profit:p.profit, swap:p.swap, commission:p.commission, opened_at:p.opened_at })),
    closedTrades: closedTrades.map(t => ({ symbol:t.symbol, direction:t.direction, volume:t.volume, opened_at:t.opened_at, closed_at:t.closed_at, entry_price:t.entry_price, exit_price:t.exit_price, net_profit:t.net_profit })), lastSync: results[2] ? { completed_at: results[2].completed_at } : null,
    realized: { net_profit: performance.net_profit, deals_count: performance.closed_count },
    performance
  }, 200, { 'cache-control': 'no-store' });
}
