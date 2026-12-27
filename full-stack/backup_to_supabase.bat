@echo off
title Ledger ^& Reel - Backup to Supabase
echo Backing up local PostgreSQL (ledger_reel_db) to Supabase...
python "%~dp0db\backup_to_supabase.py"
echo.
pause
