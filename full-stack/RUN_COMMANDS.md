# Ledger & Reel — Project Run Commands Guide

This document contains all the commands to run, seed, build, and test the **Ledger & Reel Full-Stack Application** on Windows (PowerShell or Command Prompt).

---

## 🚀 Quick Start (One-Click Launch)

If your PostgreSQL database is already running, you can launch both backend and frontend simultaneously with a single command:

### Option A: From File Explorer
Double-click `start.bat` located inside `d:\Projects\ledger-reel\full-stack\start.bat`.

### Option B: From Command Prompt / PowerShell
```cmd
cd /d d:\Projects\ledger-reel\full-stack
start.bat
```

> **What `start.bat` does:**
> 1. Opens a new window running the Flask REST API on `http://127.0.0.1:5000`.
> 2. Opens a second window running the Vite React frontend on `http://localhost:5173`.

---

## 📋 Prerequisites Checklist

Before running the application, ensure the following are installed:
1. **Python 3.10+** (verified with Python 3.14)
2. **Node.js 18+** & **npm**
3. **PostgreSQL 18** (or PostgreSQL 14+) with the `ledger_reel_db` database created

### Starting the PostgreSQL Windows Service
If PostgreSQL is not running, open an **Administrator Terminal** and run:
```powershell
net start postgresql-x64-18
```
*(Or open `services.msc` and start the **postgresql-x64-18** service).*

---

## 🛠️ Step-by-Step Manual Launch (Recommended for Development)

Running the backend and frontend in separate terminal windows lets you see live logs and debugging information.

### Terminal 1: Backend (Flask REST API — Port 5000)

```powershell
# 1. Navigate to the backend directory
cd d:\Projects\ledger-reel\full-stack\backend

# 2. (First-time only) Install Python dependencies
pip install -r requirements.txt

# 3. (First-time or after schema changes) Initialize tables and seed data
python ..\db\init_db.py
python ..\db\init_tracker_tables.py
python ..\db\import_indian_csv.py
python ..\db\populate_summary_tables.py
python ..\db\populate_system_tables.py

# 4. Start the Flask server
python run.py
```

*Expected output in Terminal 1:*
```text
 * Serving Flask app 'run.py'
 * Debug mode: on
 * Running on http://127.0.0.1:5000
```

---

### Terminal 2: Frontend (React + Vite — Port 5173)

```powershell
# 1. Navigate to the frontend directory
cd d:\Projects\ledger-reel\full-stack\frontend

# 2. (First-time only) Install Node dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

*Expected output in Terminal 2:*
```text
  VITE v5.4.8  ready in 450 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

Open your browser and navigate to: **[http://localhost:5173](http://localhost:5173)**

---

## 🗄️ Database Management & Seeding Commands

Run these commands inside `d:\Projects\ledger-reel\full-stack\backend`:

| Command | Purpose |
| :--- | :--- |
| `python ..\db\init_db.py` | Creates all 12 PostgreSQL tables and seeds core base records if empty. |
| `python ..\db\populate_summary_tables.py` | Calculates and seeds the **2026** analytics tables (`monthly_spending_summary`, `yearly_spending_summary`, `service_comparisons`). |
| `python ..\db\populate_system_tables.py` | Seeds all 73 Master Data categories and 12 Application Settings from the Excel sheet. |
| `python ..\db\import_excel_bills.py` | Imports historical bills data directly from the Excel workbook. |
| `python ..\db\import_excel_games.py` | Imports Steam games catalog and play logs from the Excel workbook. |

---

## 🩺 Health Check & API Verification

Verify that the backend is responding using `curl` or your browser:

### 1. Health Status
```powershell
curl http://localhost:5000/api/health
```
*Expected response:* `{"service":"ledger-reel-backend","status":"healthy","version":"1.0.0"}`

### 2. Bills Analytics Summary (2026 Data)
```powershell
curl http://localhost:5000/api/bills/summary
```

### 3. Master Data (Excel Lists)
```powershell
curl http://localhost:5000/api/master-data
```

### 4. Settings
```powershell
curl http://localhost:5000/api/settings
```

### 5. Games Library
```powershell
curl http://localhost:5000/api/games
```

### 6. Entertainment Tracker
```powershell
curl http://localhost:5000/api/tracker
```

---

## 🏗️ Production Build Command

To verify that TypeScript and Vite compile cleanly with zero errors:

```powershell
cd d:\Projects\ledger-reel\full-stack\frontend
npm run build
```

---

## 🔧 Troubleshooting & Common Fixes

### 1. Port 5000 (Backend) is already in use
Find and stop the process occupying port 5000:
```powershell
netstat -ano | findstr :5000
# Look at the PID at the end of the line, then kill it:
taskkill /PID <PID> /F
```

### 2. Port 5173 (Frontend) is already in use
Find and stop the process occupying port 5173:
```powershell
netstat -ano | findstr :5173
taskkill /PID <PID> /F
```

### 3. PostgreSQL connection refused (`Is the server running?`)
Start the PostgreSQL Windows service:
```powershell
net start postgresql-x64-18
```
Also verify your password in `backend/.env`:
```env
DATABASE_URL=postgresql://postgres:<your_password>@localhost:5432/ledger_reel_db
```
*(Remember: `@` in passwords must be written as `%40` in database URLs).*

---

## 🌐 URLs Quick Reference

| Service | Address |
| :--- | :--- |
| **Frontend UI** | [http://localhost:5173](http://localhost:5173) |
| **Backend REST API** | [http://127.0.0.1:5000/api](http://127.0.0.1:5000/api) |
| **Backend Health Check** | [http://127.0.0.1:5000/api/health](http://127.0.0.1:5000/api/health) |
| **PostgreSQL Database** | `localhost:5432/ledger_reel_db` |
| **pgAdmin 4 GUI** | `D:\Programs\PostgreSQL\18\pgAdmin 4\runtime\pgAdmin4.exe` |

