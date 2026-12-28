-- Additive tables for authentic VIP performance and cash-flow-adjusted compound curve.
CREATE TABLE IF NOT EXISTS mt5_account_snapshots (
 account_login TEXT NOT NULL, snapshot_date TEXT NOT NULL, snapshot_at TEXT NOT NULL, currency TEXT NOT NULL,
 balance REAL NOT NULL DEFAULT 0, equity REAL NOT NULL DEFAULT 0, margin REAL NOT NULL DEFAULT 0,
 free_margin REAL NOT NULL DEFAULT 0, floating_profit REAL NOT NULL DEFAULT 0,
 PRIMARY KEY (account_login, snapshot_date),
 FOREIGN KEY (account_login) REFERENCES mt5_accounts(account_login) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_mt5_snapshots_account_date ON mt5_account_snapshots(account_login, snapshot_date);
CREATE TABLE IF NOT EXISTS mt5_account_operations (
 account_login TEXT NOT NULL, ticket TEXT NOT NULL, operation_type TEXT NOT NULL, amount REAL NOT NULL DEFAULT 0,
 commission REAL NOT NULL DEFAULT 0, swap REAL NOT NULL DEFAULT 0, fee REAL NOT NULL DEFAULT 0,
 occurred_at TEXT NOT NULL, comment TEXT,
 PRIMARY KEY (account_login, ticket),
 FOREIGN KEY (account_login) REFERENCES mt5_accounts(account_login) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_mt5_operations_account_time ON mt5_account_operations(account_login, occurred_at);
