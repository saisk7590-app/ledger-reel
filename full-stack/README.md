# Ledger & Reel — Full-Stack Application Guide

> **Ledger & Reel** is a unified personal lifestyle administration system that replaces scattered notes, spreadsheets, and chat reminders. It brings together your **entertainment watching history**, **video game library & backlog**, and **recurring bills & finance subscriptions** into a modern, single-pane-of-glass dashboard.

---

## Architecture Diagram

```
+-----------------------------------------------------------------------------------+
|                            LEDGER & REEL FULL-STACK                               |
+-----------------------------------------------------------------------------------+
                                          |
          +-------------------------------+-------------------------------+
          |                                                               |
          v                                                               v
+-----------------------------------+                           +-----------------------------------+
|         Frontend Client           |                           |         Backend REST API          |
|-----------------------------------|                           |-----------------------------------|
| - React 18 + TypeScript           |    HTTP JSON REST API     | - Python 3.14 + Flask 3.0         |
| - Vite + Tailwind CSS             | <=======================> | - Flask-SQLAlchemy 3.1 (ORM)      |
| - TanStack Query (Server State)   |    Port 5173 <-> 5000     | - Flask-CORS (Cross-Origin)       |
| - TanStack Table (DataTables)     |                           | - psycopg2-binary (PostgreSQL)    |
| - Recharts (Analytics & Charts)   |                           | - python-dotenv (Env Config)      |
| - Lucide Icons + Custom Theming   |                           | - Blueprints: tracker, bills, game|
+-----------------------------------+                           +-----------------------------------+
                                                                                  |
                                                                                  v SQLAlchemy ORM
                                                                +-----------------------------------+
                                                                |      Database Layer (Storage)     |
                                                                |-----------------------------------|
                                                                | - PostgreSQL 18 (Port 5432)       |
                                                                | - Managed via pgAdmin 4 GUI       |
                                                                | - Database: ledger_reel_db        |
                                                                | - Fallback: SQLite3               |
                                                                +-----------------------------------+
```

---

## Directory Structure

```text
ledger-reel/
└── full-stack/
    │
    ├── frontend/                      # React 18 + Vite frontend client
    │   ├── src/                       # Application components, modules, hooks, store
    │   ├── package.json               # Frontend dependencies & scripts
    │   ├── tailwind.config.ts         # Styling tokens & themes
    │   └── vite.config.ts             # Vite dev server configuration
    │
    ├── backend/                       # Python Flask REST API
    │   ├── run.py                     # Main server entrypoint (port 5000)
    │   ├── requirements.txt           # Python dependencies (Flask, SQLAlchemy, psycopg2)
    │   ├── .env                       # Active environment configuration & database URI
    │   ├── .env.example               # Template environment file
    │   └── app/
    │       ├── __init__.py            # Flask app factory, CORS & blueprint setup
    │       ├── config.py              # Environment loader & DB URI resolution
    │       ├── models/                # SQLAlchemy database models
    │       │   ├── tracker.py         # TrackerItem & TrackerSeason
    │       │   ├── bill.py            # BillService & BillLog
    │       │   └── game.py            # GameItem, GamePurchase & GamePlayLog
    │       └── routes/                # REST endpoints
    │           ├── tracker.py         # /api/tracker (CRUD)
    │           ├── bills.py           # /api/bills/services, /api/bills/logs
    │           └── games.py           # /api/games, purchases, play-logs
    │
    ├── db/                            # Database schemas, seeds & setup scripts
    │   ├── schema.sql                 # Universal SQL table creation schema
    │   ├── seed.sql                   # Initial demo/seed records
    │   ├── init_db.py                 # Automated table initializer & data seeder
    │   └── ledger_reel.db             # Local SQLite fallback file
    │
    ├── RUN_COMMANDS.md                # Quick run & test commands reference (PowerShell & CMD)
    ├── POSTGRES_PGADMIN_GUIDE.md      # Detailed step-by-step pgAdmin 4 & PostgreSQL guide
    ├── start.bat                      # 1-click launcher for both Backend and Frontend
    └── README.md                      # This documentation file
```

---

## Application Modules Explained

### 1. Tracker (Entertainment / Reel)
- **Content Types**: Movies, Anime Movies, Indian Movies (Tollywood, Bollywood, Kollywood, Mollywood, Sandalwood), OTT Original Movies, Web Series, Anime Series, K-Dramas, C-Dramas, J-Dramas.
- **Workflow Lifecycle**:
  - *Want to Watch* (Watchlist) ➔ *Watching* (in-progress with episode tracker) ➔ *Completed* (Watch Log with rating and completion date) or *Dropped*.
- **Features**:
  - Season/Part logging (e.g. Money Heist Part 1 to 4 with date ranges).
  - Franchise grouping (e.g. MCU, DC titles automatically grouped).
  - Binge speed analytics (fastest finish, slowest, average days per title).

### 2. Bills & Subscriptions (Finance / Ledger)
- **Recurring Services**: Subscriptions (Netflix, Prime Video, Spotify), Utilities (Electricity, Water, Broadband), Mobile Recharges.
- **Features**:
  - Price change tracking (historical timeline showing price increases/decreases).
  - Billing cycles: Monthly, Quarterly, Yearly with automatic next-renewal calculations.
  - Payment Log: Individual transaction receipts with payment method (UPI, Card, Netbanking, Auto-debit).
  - Renewal reminders & upcoming due notifications.

### 3. Video Games Library & Backlog
- **Collection**: Games across PC (Steam, Epic, GOG), PS5, PS4, Xbox, Nintendo Switch, and Mobile.
- **Status Workflow**: *Wishlist* ➔ *Backlog* ➔ *Playing* ➔ *Completed* / *Dropped*.
- **Features**:
  - Playtime hour tracking.
  - Play session history log (started date, completion date, hours).
  - Purchase Log (purchase date, platform, store, price).
  - Unreleased game release notifications.

### 4. Workspaces & Cross-Module Insights
- **Movies Workspace**: Slices your watched/watchlist movies alongside OTT subscriptions costs.
- **Games Workspace**: Slices your gaming backlog side-by-side with your game purchase spend.
- **Global Dashboard & Analytics**: Combined monthly spending trends, completion velocities, and multi-year comparisons.

---

## Quick Start Guide

### Prerequisites Check
Before starting, ensure you have the following installed on your machine:
- **Node.js** (v18+) & **npm**
- **Python** (v3.10+)
- **PostgreSQL 18** (running on port 5432)
- **pgAdmin 4** (installed with PostgreSQL at `D:\Programs\PostgreSQL\18\pgAdmin 4`)

---

### Step 1: PostgreSQL & pgAdmin 4 Setup

1. Open **pgAdmin 4** from Start Menu or launch:
   ```text
   D:\Programs\PostgreSQL\18\pgAdmin 4\runtime\pgAdmin4.exe
   ```
2. Double-click **Servers** ➔ **PostgreSQL 18** and enter your master password.
3. Right-click **Databases** ➔ **Create** ➔ **Database...**
4. Name the database **`ledger_reel_db`** and click **Save**.

> For comprehensive screenshots, pgAdmin query verification, and troubleshooting, read **[POSTGRES_PGADMIN_GUIDE.md](POSTGRES_PGADMIN_GUIDE.md)**.

---

### Step 2: Backend Setup (Flask API)

1. Open your terminal in the backend directory:
   ```powershell
   cd d:\Projects\ledger-reel\full-stack\backend
   ```

2. Configure your **`.env`** file (copied from `.env.example`):
   ```env
   FLASK_APP=run.py
   FLASK_ENV=development
   FLASK_DEBUG=1
   SECRET_KEY=ledger-reel-secret-dev-key

   # Update YOUR_PASSWORD with your actual PostgreSQL master password:
   DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/ledger_reel_db

   PORT=5000
   CORS_ORIGIN=http://localhost:5173
   ```

3. Install backend dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
   *(Includes Flask, Flask-SQLAlchemy, Flask-Cors, python-dotenv, and psycopg2-binary for PostgreSQL).*

4. Initialize the database tables & seed initial data:
   ```powershell
   python ..\db\init_db.py
   ```
   You will see:
   ```text
   Connecting to database: postgresql://postgres:***@localhost:5432/ledger_reel_db
   All database tables created successfully via SQLAlchemy!
   Seeding initial data...
   Initial sample data seeded successfully!
   ```

5. Start the Flask backend server:
   ```powershell
   python run.py
   ```
   API is now live at **`http://localhost:5000/api`**.

---

### Step 3: Frontend Setup (React 18 + Vite)

1. Open a new terminal window in the frontend folder:
   ```powershell
   cd d:\Projects\ledger-reel\full-stack\frontend
   ```

2. Install npm packages:
   ```powershell
   npm install
   ```

3. Start the Vite development server:
   ```powershell
   npm run dev
   ```

4. Open **`http://localhost:5173`** in your browser.

---

## Database Tables Summary

| Table Name | Primary Purpose | Key Fields |
| :--- | :--- | :--- |
| **`tracker_items`** | Entertainment master library | `id`, `title`, `type`, `status`, `region`, `industry`, `language`, `rating`, `release_year`, `franchise_id` |
| **`tracker_seasons`** | Individual season/part watch logs | `id`, `tracker_id`, `season_name`, `from_date`, `to_date` |
| **`bill_services`** | Active recurring subscriptions (9 services from Excel) | `id`, `name`, `category`, `cost`, `cycle`, `status`, `next_renewal`, `start_date` |
| **`bill_logs`** | Payment transaction receipts (19 real payments in 2026) | `id`, `service_name`, `month`, `amount`, `status`, `date`, `payment_method` |
| **`monthly_spending_summary`** | 2026 monthly spending breakdown by category | `id`, `year`, `month`, `month_num`, `ott_amount`, `recharges_amount`, `utilities_amount`, `total_amount` |
| **`yearly_spending_summary`** | Verified 2026 annual totals (₹20,898 actual) | `id`, `year`, `ott_total`, `recharge_total`, `utilities_total`, `overall_total`, `is_projected` |
| **`service_comparisons`** | Multi-service rate & cash paid matrix | `id`, `service_name`, `category`, `cycle`, `rate`, `y2026` |
| **`game_items`** | Video game library & backlog | `id`, `title`, `genre`, `platform`, `status`, `hours_played` |
| **`game_purchases`** | Video game purchase receipts | `id`, `game_title`, `platform`, `store`, `price`, `date` |
| **`game_play_logs`** | Video game gameplay sessions | `id`, `game_title`, `started`, `completed`, `hours`, `status` |
| **`master_data`** | Option lists from Excel 'Lists' (10 sections) | `id`, `section`, `value`, `label`, `category`, `sort_order`, `is_active` |
| **`app_settings`** | App preferences & renewal due warning thresholds | `key`, `value`, `description`, `updated_at` |

---

## API Endpoints Reference

| Endpoint | Method | Description |
| :--- | :---: | :--- |
| **`GET /api/health`** | `GET` | Health check (returns server status and version) |
| **`GET /api/tracker`** | `GET` | Retrieve all movies, anime & series items |
| **`POST /api/tracker`** | `POST` | Create a new title in library |
| **`GET /api/tracker/<id>`** | `GET` | Fetch a single title with all logged seasons |
| **`PUT /api/tracker/<id>`** | `PUT` | Update status, rating, or metadata of a title |
| **`DELETE /api/tracker/<id>`**| `DELETE` | Delete title and associated seasons |
| **`GET /api/bills/services`**| `GET` | Retrieve all recurring bills and subscriptions |
| **`POST /api/bills/services`**| `POST` | Add a new recurring service |
| **`GET /api/bills/logs`** | `GET` | Retrieve payment history log |
| **`POST /api/bills/logs`** | `POST` | Record a paid bill transaction |
| **`GET /api/bills/monthly-spending`** | `GET` | Retrieve monthly category spending summary |
| **`GET /api/bills/yearly-summary`** | `GET` | Retrieve verified 2026 yearly spending summary |
| **`GET /api/bills/service-comparison`**| `GET`| Retrieve service rates and 2026 cash paid |
| **`GET /api/bills/notifications`** | `GET` | Retrieve live renewal alerts and status |
| **`GET /api/games`** | `GET` | Retrieve all games in library |
| **`POST /api/games`** | `POST` | Add a game to library / backlog |
| **`GET /api/games/purchases`**| `GET` | Retrieve game purchase logs |
| **`GET /api/games/play-logs`**| `GET` | Retrieve gameplay session history |
| **`GET /api/master-data`** | `GET` | Retrieve all master data option lists grouped by section |
| **`POST /api/master-data`** | `POST` | Add a new master data entry to PostgreSQL |
| **`DELETE /api/master-data`** | `DELETE` | Delete a master data entry from PostgreSQL |
| **`GET /api/settings`** | `GET` | Retrieve all application settings and warning thresholds |
| **`POST /api/settings`** | `POST` | Save or update application settings into PostgreSQL |
