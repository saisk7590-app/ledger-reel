# Ledger & Reel

> **Ledger & Reel** is a comprehensive personal admin application for tracking everything you watch, play, and pay for — built to replace scattered spreadsheets, Telegram channels, and Keep Notes with a single structured system.

---

## Project Structure Overview

The repository is organized into three distinct tiers:

```text
ledger-reel/
│
├── preview/
│   └── preview.html          # Standalone all-in-one HTML preview (pure CSS + JS, zero dependencies)
├── preview (2).html          # Updated standalone HTML preview (matched to current full-stack UI)
│
├── frontend-prototype/       # Standalone React + Vite + TypeScript prototype (synced with full-stack UI)
│   ├── src/
│   ├── package.json
│   └── ...
│
└── full-stack/               # Production full-stack architecture
    ├── frontend/             # React 18 + Vite + TypeScript client application
    │   ├── src/
    │   └── package.json
    │
    ├── backend/              # Python Flask REST API
    │   ├── run.py
    │   ├── requirements.txt  # Flask, SQLAlchemy, psycopg2-binary
    │   ├── .env.example
    │   └── app/
    │
    ├── db/                   # Database schemas, seed data & runners
    │   ├── schema.sql        # PostgreSQL / SQLite DDL
    │   ├── seed.sql          # Seed data
    │   ├── init_db.py        # Automatic database setup script
    │   └── ledger_reel.db    # SQLite fallback
    │
    ├── POSTGRES_PGADMIN_GUIDE.md  # Detailed visual setup guide for pgAdmin 4 & PostgreSQL
    └── README.md             # Complete full-stack architecture & setup guide
```

---

## Which Version Should You Use?

| Tier | Best For | Prerequisites | How to Run |
| :--- | :--- | :--- | :--- |
| **`preview/` & `preview (2).html`** | Immediate zero-install visual preview in browser | Any web browser | Double-click `preview (2).html` or `preview/preview.html` |
| **`frontend-prototype/`** | Testing UI components, filters, and themes without starting PostgreSQL/Flask | Node.js (v18+) | `cd frontend-prototype && npm install && npm run dev` |
| **`full-stack/`** | Full real-world application with persistent database & REST API | Node.js + Python + PostgreSQL (pgAdmin 4) | See below |

---

## Preview Quick Start (Standalone HTML — Zero Install)

No Node.js, Python, or database required:

1. Open File Explorer inside `d:\Projects\ledger-reel`.
2. Double-click **`preview (2).html`** *(latest preview matched to the full-stack UI)* — or **`preview\preview.html`** for the original preview.
3. It opens directly in your default web browser with sample data.
   - Or launch it from PowerShell:
     ```powershell
     Start-Process ".\preview (2).html"
     ```

---

## Frontend Prototype Quick Start (React + Vite + TypeScript)

Runs the full React UI (synced with `full-stack/frontend`) using local/mock data — no PostgreSQL or Flask backend needed:

```powershell
cd frontend-prototype

# 1. Install dependencies (first time only)
npm install

# 2. Start Vite dev server
npm run dev
```
Open **`http://localhost:5173`** in your browser. *(If `full-stack/frontend` is already running on 5173, Vite automatically picks `http://localhost:5174`.)*

To verify TypeScript & production build:
```powershell
npm run build
```

---

## Full-Stack Quick Start (React + Flask + PostgreSQL)

### 1. Database (PostgreSQL & pgAdmin 4)
- Open **pgAdmin 4** (`D:\Programs\PostgreSQL\18\pgAdmin 4\runtime\pgAdmin4.exe`).
- Create database: **`ledger_reel_db`**.
- *(See [full-stack/POSTGRES_PGADMIN_GUIDE.md](full-stack/POSTGRES_PGADMIN_GUIDE.md) for full guide).*

### 2. Backend (Flask API)
```powershell
cd full-stack\backend
# 1. Copy env and configure your PostgreSQL password
Copy-Item .env.example .env

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Create tables & seed data in PostgreSQL
python ..\db\init_db.py

# 4. Start API server on http://localhost:5000
python run.py
```

### 3. Frontend (React 18 + Vite)
```powershell
cd full-stack\frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.
