# Ledger & Reel — Database Layer

This directory holds the database schema definitions, seeding scripts, and setup utilities for **Ledger & Reel**.

---

## Primary Database: PostgreSQL (with pgAdmin 4)

Ledger & Reel uses **PostgreSQL 18** as its primary production-ready relational database, managed visually via **pgAdmin 4**.

- **Database Name**: `ledger_reel_db`
- **Port**: `5432`
- **GUI Manager**: pgAdmin 4 (`D:\Programs\PostgreSQL\18\pgAdmin 4\runtime\pgAdmin4.exe`)
- **Python Driver**: `psycopg2-binary`

---

## Files in this Directory

| File | Purpose |
| :--- | :--- |
| **`init_db.py`** | Python runner using Flask-SQLAlchemy to automatically create all tables and seed sample data in either PostgreSQL or SQLite. |
| **`schema.sql`** | Raw SQL schema containing standard DDL statements for all 7 tables. Can be executed directly in the pgAdmin 4 Query Tool. |
| **`seed.sql`** | Raw SQL INSERT statements for initial sample records. |
| **`ledger_reel.db`** | Local SQLite fallback file (useful for offline testing without a running PostgreSQL server). |

---

## Initializing the Database

Run the automated initializer:
```powershell
python init_db.py
```

The script reads the `DATABASE_URL` from `../backend/.env`.
- If configured for PostgreSQL (`postgresql://postgres:...@localhost:5432/ledger_reel_db`), it connects to PostgreSQL and creates the tables there.
- If no URL is provided or SQLite is selected, it creates `ledger_reel.db` in this folder.

---

## Database Schema (7 Tables)

```
  +-------------------+       1:N       +-------------------+
  |   tracker_items   | --------------> |  tracker_seasons  |
  +-------------------+                 +-------------------+
  - id (PK)                             - id (PK)
  - title                               - tracker_id (FK)
  - type                                - season_name
  - status                              - from_date
  - region                              - to_date
  - industry
  - language
  - rating
  - release_year
  - franchise_id

  +-------------------+                 +-------------------+
  |   bill_services   |                 |     bill_logs     |
  +-------------------+                 +-------------------+
  - id (PK)                             - id (PK)
  - name                                - service_name
  - category                            - month
  - cost                                - amount
  - cycle                               - status
  - status                              - date
  - next_renewal                        - payment_method

  +-------------------+       1:N       +-------------------+
  |    game_items     |                 |  game_purchases   |
  +-------------------+                 +-------------------+
  - id (PK)                             - id (PK)
  - title                               - game_title
  - genre                               - platform
  - platform                            - store
  - status                              - price
  - hours_played                        - date

                              1:N       +-------------------+
                                        |   game_play_logs  |
                                        +-------------------+
                                        - id (PK)
                                        - game_title
                                        - started
                                        - completed
                                        - hours
                                        - status
```

---

## Step-by-Step pgAdmin 4 Guide

For a full step-by-step tutorial on creating the database in pgAdmin 4 and inspecting table data, please see **[../POSTGRES_PGADMIN_GUIDE.md](../POSTGRES_PGADMIN_GUIDE.md)**.
