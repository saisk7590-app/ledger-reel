# PostgreSQL & pgAdmin 4 Complete Setup Guide

This guide walks you through setting up, managing, and verifying your **PostgreSQL** database using **pgAdmin 4** for the **Ledger & Reel** application.

---

## Environment Information on Your System

| Component | Path / Detail |
| :--- | :--- |
| **PostgreSQL Version** | PostgreSQL 18.6 (64-bit) |
| **PostgreSQL Service** | `postgresql-x64-18` (Port 5432) |
| **pgAdmin 4 Executable** | `D:\Programs\PostgreSQL\18\pgAdmin 4\runtime\pgAdmin4.exe` |
| **Command Line Tool** | `D:\Programs\PostgreSQL\18\bin\psql.exe` |
| **Database Name** | `ledger_reel_db` |
| **Default User** | `postgres` |

---

## Step 1: Open pgAdmin 4 & Connect to Server

1. Open **pgAdmin 4**:
   - Press **Windows Key**, type **pgAdmin 4**, and press **Enter**, OR
   - Launch directly: `D:\Programs\PostgreSQL\18\pgAdmin 4\runtime\pgAdmin4.exe`
2. In the left sidebar (*Object Explorer*), expand **Servers**.
3. Click on **PostgreSQL 18**.
4. When prompted, enter your **Master / postgres password** (the password you created when installing PostgreSQL).
5. A green checkmark or open folder icon will appear next to **PostgreSQL 18**, confirming you are connected.

---

## Step 2: Create the `ledger_reel_db` Database

1. In the pgAdmin 4 left sidebar, find **Databases** under **PostgreSQL 18**.
2. **Right-click on `Databases`** ➔ select **Create** ➔ click **Database...**
3. In the popup window:
   - **Database**: Enter `ledger_reel_db`
   - **Owner**: Select `postgres`
4. Click the **Save** button.
5. In the left tree, you will now see `ledger_reel_db` listed under Databases.

---

## Step 3: Configure Backend Connection in `.env`

In `d:\Projects\ledger-reel\full-stack\backend\`, ensure your `.env` file has the exact connection string:

```env
FLASK_APP=run.py
FLASK_ENV=development
FLASK_DEBUG=1
SECRET_KEY=ledger-reel-secret-dev-key

# FORMAT: postgresql://<username>:<password>@<host>:<port>/<database_name>
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/ledger_reel_db

PORT=5000
CORS_ORIGIN=http://localhost:5173
```

> Replace `YOUR_PASSWORD` with your real postgres password. If your password contains special symbols (like `@` or `:`), URL-encode them (e.g. `@` becomes `%40`).

---

## Step 4: Run the Automatic Table Initializer

In your terminal:
```powershell
cd d:\Projects\ledger-reel\full-stack\backend
python ..\db\init_db.py
```

**What this script does:**
1. Connects to PostgreSQL using your `DATABASE_URL` from `.env`.
2. Inspects all SQLAlchemy models (`TrackerItem`, `TrackerSeason`, `BillService`, `BillLog`, `GameItem`, `GamePurchase`, `GamePlayLog`).
3. Executes `db.create_all()`, building all 7 tables in PostgreSQL.
4. Checks if data exists; if empty, automatically seeds realistic sample records for Tracker, Bills, and Games.

---

## Step 5: Verify Tables & Data in pgAdmin 4

1. In pgAdmin 4, expand:
   ```text
   Servers
   └── PostgreSQL 18
       └── Databases
           └── ledger_reel_db
               └── Schemas
                   └── public
                       └── Tables
   ```
2. You will see the created tables:
   - `bill_logs`
   - `bill_services`
   - `monthly_spending_summary`
   - `yearly_spending_summary`
   - `service_comparisons`
   - `game_items`
   - `game_play_logs`
   - `game_purchases`
   - `tracker_items`
   - `tracker_seasons`
   - `master_data`
   - `app_settings`
3. **View Rows in pgAdmin 4**:
   - Right-click any table (e.g. `tracker_items`) ➔ **View/Edit Data** ➔ **All Rows**.
   - You will see the seeded data (e.g. *Money Heist*, *One Piece*, *Kalki 2898 AD*, *Stranger Things*).

---

## Step 6: Running Custom SQL Queries in pgAdmin 4

You can run SQL queries directly inside pgAdmin 4:

1. Right-click on **`ledger_reel_db`** in pgAdmin 4 ➔ click **Query Tool**.
2. Type any query, for example:
   ```sql
   -- View all tracker items
   SELECT id, title, type, status, rating FROM tracker_items;

   -- View total monthly bills
   SELECT name, category, cost, cycle FROM bill_services;

   -- View all games in backlog or playing
   SELECT title, platform, status, hours_played FROM game_items;
   ```
3. Press **F5** (or click the **Execute / Play** button in the toolbar) to run the query and view the results table below.

---

## Troubleshooting & Common Questions

### 1. "password authentication failed for user 'postgres'"
- **Cause**: The password specified in `DATABASE_URL` in `.env` does not match the password you entered when installing PostgreSQL.
- **Solution**: Open `full-stack/backend/.env` and correct the password. Test it by logging into pgAdmin 4 with that exact password.

### 2. "could not connect to server: Connection refused (0x0000274D / 5432)"
- **Cause**: The PostgreSQL Windows service is stopped.
- **Solution**: Start the service via PowerShell:
  ```powershell
  Start-Service postgresql-x64-18
  ```
  Or check status with:
  ```powershell
  Get-Service postgresql-x64-18
  ```

### 3. How do I reset or re-seed the database?
- In pgAdmin 4 Query Tool, run:
  ```sql
  DROP SCHEMA public CASCADE;
  CREATE SCHEMA public;
  ```
- Then re-run:
  ```powershell
  python d:\Projects\ledger-reel\full-stack\db\init_db.py
  ```
  All tables will be freshly recreated and seeded with clean demo data.
