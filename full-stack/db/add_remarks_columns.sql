-- Add remark columns to all tables missing remarks (PostgreSQL safe & idempotent)
-- Run this in pgAdmin 4 Query Tool on database: ledger_reel_db
-- (The Flask backend also runs this migration automatically on startup.)

ALTER TABLE IF EXISTS bill_logs ADD COLUMN IF NOT EXISTS remark TEXT;
ALTER TABLE IF EXISTS bill_services ALTER COLUMN remark TYPE TEXT;
ALTER TABLE IF EXISTS game_purchases ADD COLUMN IF NOT EXISTS remark TEXT;
ALTER TABLE IF EXISTS game_play_logs ADD COLUMN IF NOT EXISTS remark TEXT;
ALTER TABLE IF EXISTS game_dlcs ADD COLUMN IF NOT EXISTS remark TEXT;
