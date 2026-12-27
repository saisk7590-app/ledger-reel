# Ledger & Reel — Backup, GitHub, New Laptop Recovery & Notes

This guide keeps all key setup notes, backup workflows, GitHub instructions, disaster recovery steps, and billing data-entry decisions in one place.

---

## 1. How Your Data Is Protected (Local-First + Cloud Backup)

Your setup has **3 separate pieces**, so even if your laptop stops working, you never lose your app or your data:

| What | Where It Lives | Purpose |
| :--- | :--- | :--- |
| **App Code** | Private **GitHub** repo (`ledger-reel`) | Restores your React frontend, Flask backend, SQL schema, scripts, and guides |
| **Database Data** | **Local PostgreSQL** (`ledger_reel_db` in pgAdmin 4) + **Supabase** (cloud backup) | Local DB is fast & primary; Supabase holds your off-device backup (all 34 tables) |
| **Secrets (`.env`)** | **Password manager** (e.g. Bitwarden / Google Password Manager / encrypted note) — **never in GitHub** | Stores your local `DATABASE_URL` and `SUPABASE_DATABASE_URL` |
| **Excel Trackers** *(optional)* | Copy to **Google Drive / OneDrive** | Keeps `Bills_and_Entertainment_Tracker_Updated.xlsx` backed up too |

---

## 2. Supabase Cloud Backup Setup

* **Primary DB:** Local PostgreSQL (`localhost:5432/ledger_reel_db`, managed via pgAdmin 4).
* **Backup DB:** Supabase PostgreSQL (free tier, 500 MB — more than enough for personal tracking).
* **Connection type:** Always use **Connect → Session pooler** URI (works reliably on IPv4 home networks).
* **Password formatting:** Remove `[` `]` brackets around your password. If your password has special characters (`@`, `#`, `%`, `/`, `?`), URL-encode them (`@` → `%40`).
* **Environment file:** `full-stack/backend/.env`
  ```env
  DATABASE_URL=postgresql://postgres:<local_password>@localhost:5432/ledger_reel_db
  SUPABASE_DATABASE_URL=postgresql://postgres.<project-ref>:<supabase_password>@aws-1-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require
  ```
* **Security (RLS):** Every backup run automatically enables **Row Level Security (RLS)** on every backed-up table with **no public policies**. That blocks public Data API access while letting your owner-authenticated backup/restore scripts work freely.
* **Free-tier auto-pause:** Supabase pauses free projects after **7 days of inactivity**. **Your data is NOT deleted** — just click **Restore** in the Supabase dashboard. Running a backup once a week keeps it awake automatically.

---

## 3. How to Run Backup & Restore

### Option A: Inside the App *(easiest)*
1. Open **Settings**.
2. Scroll to **☁️ Supabase Cloud Backup**.
3. Click **`☁️ Backup to Supabase`** to push all local tables & rows to Supabase.
4. Click **`↩ Restore`** only if you want to overwrite your local database from Supabase *(asks for confirmation first)*.

### Option B: One-Click Windows File
* Double-click **`full-stack\backup_to_supabase.bat`**.

### Option C: Command Line (PowerShell)
```powershell
# Backup: Local PostgreSQL -> Supabase
python full-stack\db\backup_to_supabase.py

# Restore: Supabase -> Local PostgreSQL (requires --confirm safety flag)
python full-stack\db\restore_from_supabase.py --confirm
```

> **Note:** Backup metadata (last backup time, table count, row count) is saved in `public._backup_meta` on Supabase.

---

## 4. Pushing Your Code to GitHub (Recommended Repo Name)

* **Best repo name:** **`ledger-reel`** *(matches your folder & project name; clean and clear)*.
* **Visibility:** Set the repo to **Private** (recommended for a personal finance/admin app).
* **Secrets safety:** The root [`.gitignore`](.gitignore) is already configured to ignore:
  * `.env` and `**/.env` *(passwords stay on your machine only)*
  * `node_modules/`, `dist/`, `build/`
  * `__pycache__/`, `*.pyc`
  * `~$*.xlsx` *(temporary Excel lock files)*

### First-Time Push Commands (run inside `d:\Projects\ledger-reel`)
```powershell
git init
git add .
git status   # Double-check that full-stack/backend/.env is NOT listed!
git commit -m "Initial commit: Ledger & Reel with Supabase backup"
git branch -M main
git remote add origin https://github.com/<your-username>/ledger-reel.git
git push -u origin main
```

---

## 5. New Laptop / Disaster Recovery Checklist

If your laptop is ever lost, damaged, or wiped, follow these exact steps on your new system to get back the **exact same app AND all your data**:

1. **Install prerequisites:**
   * Git
   * Node.js (v18+)
   * Python (3.11+)
   * PostgreSQL + pgAdmin 4
2. **Download your code from GitHub:**
   ```powershell
   git clone https://github.com/<your-username>/ledger-reel.git
   cd ledger-reel
   ```
3. **Create your `.env` file:**
   * Copy `full-stack\backend\.env.example` → `full-stack\backend\.env`.
   * Paste your local PostgreSQL password into `DATABASE_URL` and your Supabase URI (from your password manager or Supabase dashboard → *Connect → Session pooler*) into `SUPABASE_DATABASE_URL`.
4. **Create empty local database:**
   * Open pgAdmin 4 → Create database named **`ledger_reel_db`**.
   * Install Python packages & create tables:
     ```powershell
     cd full-stack\backend
     pip install -r requirements.txt
     python ..\db\init_db.py
     ```
   * *(If your Supabase project was paused after 7 days of inactivity, click **Restore** in the Supabase dashboard first.)*
5. **Restore ALL your data from Supabase:**
   ```powershell
   cd ..\..
   python full-stack\db\restore_from_supabase.py --confirm
   ```
6. **Start the app:**
   * Backend (in `full-stack\backend`): `python run.py`
   * Frontend (in `full-stack\frontend`): `npm install` then `npm run dev`
   * Open **`http://localhost:5173`** — your entire app and every record are back!

---

## 6. Quick Reference: Earlier App & Data Entry Notes

### Tata Play 1-Year Recharge (Paid ₹4,013 vs App Value ₹4,400)
* **Always enter actual cash paid (`4013`)** in **`Amount (₹)`** — never `4400` and never two rows (otherwise totals double-count).
* Switch **Next Due Date** to **`✏️ Manual`** and pick **`2027-12-17`** so the renewal countdown matches the app's free-month extension.
* Save the comparison in **`Remark`**:
  `App value ₹4,400 (12 mo) | Paid ₹4,013 (11 mo + 1 mo free, saved ₹387) | Due updated from Nov to 17-Dec-2027`
* In Excel (`Recharges` sheet): `Amount = 4013`, `Date = 21-Dec-2026`, `Validity = 330`, `Type = Recharge`, `Renewal Override = 17-Dec-2027`, and put the same text in `Notes`.

### Amazon Prime + Add-ons (Anime Times, Lionsgate Play, Ad-Free)
* **Recommended (separate services):** Add `Amazon Prime`, `Prime Ad-Free`, `Anime Times (Prime)`, and `Lionsgate Play (Prime)` individually under **Bills → Services → Add service** so you can pause any single channel (`Paused` / `₹0`) and track separate due dates.
* **Note for Excel:** `Lionsgate Play` is also inside your `Airtel Xstream` bundle in `Bundle Contents`, so paying for it separately will trigger a duplicate-payment reminder there.
* **Alternative (single combined bill):** Log one payment under `Prime Video` with the total paid and list the split in **`Remark`** (e.g. `Base ₹299 + Ad-Free ₹129 + Anime Times ₹69`).

### `remark` Columns Across Tables
* Added `remark TEXT` to `bill_logs`, `game_purchases`, `game_play_logs`, and `game_dlcs` (plus SQL migration script at `full-stack/db/add_remarks_columns.sql` and automatic startup migration in `full-stack/backend/app/__init__.py`).
* `bill_services` already has `remark`; tracker, reminders, and game library tables already have `notes`.
* **Remark** columns are displayed in **Bill Log**, **Services**, **Service Detail**, **Purchase Log**, and **Play Log**.

### Three Tiers in This Repo
* **`preview (2).html`** *(and `preview/preview.html`)* — double-click to open in any browser (zero install, sample data).
* **`frontend-prototype/`** — `cd frontend-prototype && npm install && npm run dev` (React UI synced with `full-stack/frontend`, no backend required).
* **`full-stack/`** — full React + Flask + PostgreSQL app with Supabase cloud backup.
