-- Ledger & Reel PostgreSQL / pgAdmin 4 Database Schema

-- 1. Tracker Modules: 6 Dedicated Tables
CREATE TABLE IF NOT EXISTS hollywood_series (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Want to Watch',
    rating INTEGER,
    release_year INTEGER,
    language VARCHAR(64) DEFAULT 'English',
    industry VARCHAR(64) DEFAULT 'Hollywood',
    episodes_watched INTEGER DEFAULT 0,
    episodes_total INTEGER DEFAULT 0,
    current_season VARCHAR(64),
    total_seasons INTEGER DEFAULT 1,
    seasons_json TEXT,
    availability VARCHAR(64) DEFAULT 'Available',
    rewatch_count INTEGER DEFAULT 0,
    franchise VARCHAR(128),
    started_date VARCHAR(32),
    completed_date VARCHAR(32),
    added_date VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hollywood_movies (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Want to Watch',
    rating INTEGER,
    release_year INTEGER,
    language VARCHAR(64) DEFAULT 'English',
    industry VARCHAR(64) DEFAULT 'Hollywood',
    availability VARCHAR(64) DEFAULT 'Available',
    rewatch_count INTEGER DEFAULT 0,
    franchise VARCHAR(128),
    started_date VARCHAR(32),
    completed_date VARCHAR(32),
    added_date VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS indian_movies (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Want to Watch',
    rating INTEGER,
    release_year INTEGER,
    language VARCHAR(64) DEFAULT 'Telugu',
    industry VARCHAR(64) DEFAULT 'Tollywood',
    availability VARCHAR(64) DEFAULT 'Available',
    rewatch_count INTEGER DEFAULT 0,
    franchise VARCHAR(128),
    started_date VARCHAR(32),
    completed_date VARCHAR(32),
    added_date VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS indian_series (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Want to Watch',
    rating INTEGER,
    release_year INTEGER,
    language VARCHAR(64) DEFAULT 'Hindi',
    industry VARCHAR(64) DEFAULT 'Bollywood',
    episodes_watched INTEGER DEFAULT 0,
    episodes_total INTEGER DEFAULT 0,
    current_season VARCHAR(64),
    total_seasons INTEGER DEFAULT 1,
    seasons_json TEXT,
    availability VARCHAR(64) DEFAULT 'Available',
    rewatch_count INTEGER DEFAULT 0,
    franchise VARCHAR(128),
    started_date VARCHAR(32),
    completed_date VARCHAR(32),
    added_date VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS anime_series (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Want to Watch',
    rating INTEGER,
    release_year INTEGER,
    language VARCHAR(64) DEFAULT 'Japanese',
    industry VARCHAR(64) DEFAULT 'Anime',
    episodes_watched INTEGER DEFAULT 0,
    episodes_total INTEGER DEFAULT 0,
    current_season VARCHAR(64),
    total_seasons INTEGER DEFAULT 1,
    seasons_json TEXT,
    availability VARCHAR(64) DEFAULT 'Available',
    rewatch_count INTEGER DEFAULT 0,
    franchise VARCHAR(128),
    started_date VARCHAR(32),
    completed_date VARCHAR(32),
    added_date VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS anime_movies (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Want to Watch',
    rating INTEGER,
    release_year INTEGER,
    language VARCHAR(64) DEFAULT 'Japanese',
    industry VARCHAR(64) DEFAULT 'Anime',
    availability VARCHAR(64) DEFAULT 'Available',
    rewatch_count INTEGER DEFAULT 0,
    franchise VARCHAR(128),
    started_date VARCHAR(32),
    completed_date VARCHAR(32),
    added_date VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bills Module Tables
CREATE TABLE IF NOT EXISTS bill_services (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    category VARCHAR(64) NOT NULL,
    cost REAL NOT NULL,
    cycle VARCHAR(32) NOT NULL DEFAULT 'Monthly',
    status VARCHAR(32) NOT NULL DEFAULT 'Active',
    next_renewal VARCHAR(32),
    start_date VARCHAR(32),
    remark VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bill_logs (
    id VARCHAR(36) PRIMARY KEY,
    service_name VARCHAR(128) NOT NULL,
    month VARCHAR(32) NOT NULL,
    amount REAL NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Paid',
    date VARCHAR(32) NOT NULL,
    payment_method VARCHAR(64),
    remark TEXT
);

CREATE TABLE IF NOT EXISTS monthly_spending_summary (
    id VARCHAR(36) PRIMARY KEY,
    year INTEGER NOT NULL,
    month VARCHAR(32) NOT NULL,
    month_num INTEGER NOT NULL,
    ott_amount REAL DEFAULT 0.0,
    recharges_amount REAL DEFAULT 0.0,
    utilities_amount REAL DEFAULT 0.0,
    total_amount REAL DEFAULT 0.0,
    notes VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS yearly_spending_summary (
    id VARCHAR(36) PRIMARY KEY,
    year INTEGER NOT NULL UNIQUE,
    ott_total REAL DEFAULT 0.0,
    recharge_total REAL DEFAULT 0.0,
    utilities_total REAL DEFAULT 0.0,
    overall_total REAL DEFAULT 0.0,
    is_projected BOOLEAN DEFAULT FALSE,
    notes VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS service_comparison (
    id VARCHAR(36) PRIMARY KEY,
    service_name VARCHAR(128) NOT NULL,
    category VARCHAR(64) NOT NULL,
    cycle VARCHAR(32) NOT NULL,
    rate REAL NOT NULL,
    spend_2026 REAL DEFAULT 0.0,
    spend_2027 REAL DEFAULT 0.0,
    spend_2028 REAL DEFAULT 0.0,
    spend_2029 REAL DEFAULT 0.0,
    spend_2030 REAL DEFAULT 0.0,
    spend_2031 REAL DEFAULT 0.0,
    multi_year_total REAL DEFAULT 0.0
);

-- 3. Games Module Tables
CREATE TABLE IF NOT EXISTS game_items (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    genre VARCHAR(64),
    platform VARCHAR(64) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'Backlog',
    hours_played INTEGER DEFAULT 0,
    started_date VARCHAR(32),
    completed_date VARCHAR(32),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS game_purchases (
    id VARCHAR(36) PRIMARY KEY,
    game_title VARCHAR(255) NOT NULL,
    platform VARCHAR(64) NOT NULL,
    store VARCHAR(64) NOT NULL,
    price REAL NOT NULL,
    date VARCHAR(32) NOT NULL,
    remark TEXT
);

CREATE TABLE IF NOT EXISTS game_play_logs (
    id VARCHAR(36) PRIMARY KEY,
    game_title VARCHAR(255) NOT NULL,
    started VARCHAR(32) NOT NULL,
    completed VARCHAR(32),
    hours INTEGER DEFAULT 0,
    status VARCHAR(32) NOT NULL,
    remark TEXT
);

-- 4. Master Data & Settings Tables
CREATE TABLE IF NOT EXISTS master_data (
    id VARCHAR(36) PRIMARY KEY,
    section VARCHAR(50) NOT NULL,
    value VARCHAR(150) NOT NULL,
    label VARCHAR(150),
    category VARCHAR(50),
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_settings (
    key VARCHAR(100) PRIMARY KEY,
    value TEXT NOT NULL,
    description VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
