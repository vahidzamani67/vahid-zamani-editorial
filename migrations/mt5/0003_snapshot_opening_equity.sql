-- Preserve each day's opening equity so the first post-deploy interval can be compounded honestly.
ALTER TABLE mt5_account_snapshots ADD COLUMN opening_at TEXT;
ALTER TABLE mt5_account_snapshots ADD COLUMN opening_equity REAL NOT NULL DEFAULT 0;
