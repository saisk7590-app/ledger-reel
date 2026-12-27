# Ledger & Reel — Backend API

RESTful API backend for Ledger & Reel built with **Python 3.14**, **Flask 3.0**, and **SQLAlchemy 2.0**, backed by **PostgreSQL 18** and **pgAdmin 4**.

---

## Technology Stack

- **Framework**: Flask 3.0.3
- **ORM**: Flask-SQLAlchemy 3.1.1 + SQLAlchemy 2.0.35
- **Database Driver**: psycopg2-binary 2.9.13 (PostgreSQL)
- **CORS**: Flask-Cors 5.0.0
- **Configuration**: python-dotenv 1.0.1
- **Validation**: pydantic 2.9.2

---

## Setup & Running

### 1. Configure `.env`
Create a `.env` file in this directory (copied from `.env.example`):

```env
FLASK_APP=run.py
FLASK_ENV=development
FLASK_DEBUG=1
SECRET_KEY=ledger-reel-secret-dev-key

# PostgreSQL Connection
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/ledger_reel_db

PORT=5000
CORS_ORIGIN=http://localhost:5173
```

### 2. Install Dependencies
```powershell
pip install -r requirements.txt
```

### 3. Initialize Database
Run the database creation and seeding script:
```powershell
python ..\db\init_db.py
```

### 4. Start Development Server
```powershell
python run.py
```
The server runs on **`http://localhost:5000`**.

---

## API Endpoints

### Health Check
- `GET /api/health` — Returns API health status and service version.

### Tracker (Entertainment)
- `GET /api/tracker` — Get all tracked items.
- `POST /api/tracker` — Add a new title (title, type, status, region, language, rating, etc.).
- `GET /api/tracker/<id>` — Get title details with season history.
- `PUT /api/tracker/<id>` — Update progress, rating, or status.
- `DELETE /api/tracker/<id>` — Remove title from library.

### Bills & Subscriptions
- `GET /api/bills/services` — Get all subscriptions and recurring bills.
- `POST /api/bills/services` — Register a new service.
- `GET /api/bills/logs` — Get logged bill payments.
- `POST /api/bills/logs` — Record a payment transaction.

### Games
- `GET /api/games` — Get all games in library.
- `POST /api/games` — Add a game to library or backlog.
- `GET /api/games/purchases` — Get purchase history.
- `GET /api/games/play-logs` — Get gameplay session history.
