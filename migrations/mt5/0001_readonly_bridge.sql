-- MT5 read-only bridge schema. Apply to the dedicated EU-only D1 database.
CREATE TABLE IF NOT EXISTS mt5_accounts (
  account_login TEXT PRIMARY KEY,
  server TEXT NOT NULL,
  currency TEXT NOT NULL,
  leverage INTEGER NOT NULL DEFAULT 0,
  balance REAL NOT NULL DEFAULT 0,
  equity REAL NOT NULL DEFAULT 0,
  margin REAL NOT NULL DEFAULT 0,
  free_margin REAL NOT NULL DEFAULT 0,
  floating_profit REAL NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS mt5_positions (
  account_login TEXT NOT NULL,
  ticket TEXT NOT NULL,
  symbol TEXT NOT NULL,
  position_type TEXT NOT NULL,
  volume REAL NOT NULL,
  price_open REAL NOT NULL,
  price_current REAL NOT NULL,
  stop_loss REAL NOT NULL DEFAULT 0,
  take_profit REAL NOT NULL DEFAULT 0,
  profit REAL NOT NULL DEFAULT 0,
  swap REAL NOT NULL DEFAULT 0,
  commission REAL NOT NULL DEFAULT 0,
  opened_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (account_login, ticket),
  FOREIGN KEY (account_login) REFERENCES mt5_accounts(account_login) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_mt5_positions_account_symbol ON mt5_positions(account_login, symbol);
CREATE TABLE IF NOT EXISTS mt5_deals (
  account_login TEXT NOT NULL,
  ticket TEXT NOT NULL,
  order_ticket TEXT,
  position_id TEXT,
  symbol TEXT NOT NULL,
  deal_type TEXT NOT NULL,
  entry_type TEXT NOT NULL,
  volume REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  profit REAL NOT NULL DEFAULT 0,
  commission REAL NOT NULL DEFAULT 0,
  swap REAL NOT NULL DEFAULT 0,
  fee REAL NOT NULL DEFAULT 0,
  deal_time TEXT NOT NULL,
  comment TEXT,
  PRIMARY KEY (account_login, ticket),
  FOREIGN KEY (account_login) REFERENCES mt5_accounts(account_login) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_mt5_deals_account_time ON mt5_deals(account_login, deal_time DESC);
CREATE TABLE IF NOT EXISTS mt5_sync_runs (
  id TEXT PRIMARY KEY,
  account_login TEXT NOT NULL,
  started_at TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  positions_count INTEGER NOT NULL DEFAULT 0,
  deals_received INTEGER NOT NULL DEFAULT 0,
  deals_from TEXT,
  deals_to TEXT,
  FOREIGN KEY (account_login) REFERENCES mt5_accounts(account_login) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_mt5_sync_runs_account_time ON mt5_sync_runs(account_login, completed_at DESC);
CREATE TABLE IF NOT EXISTS mt5_login_attempts (
  ip_hash TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_started_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
