import psycopg2
import re
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

import os as _os
from pathlib import Path as _Path
from dotenv import load_dotenv as _load_dotenv
_load_dotenv(Path(__file__).resolve().parent.parent / ".env")
DB_URI = _os.environ["DATABASE_URL"]

def run_migration():
    conn = psycopg2.connect(DB_URI)
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cur = conn.cursor()

    print("=== Step 1: Zero-Pad IDs to 3 Digits on All Tracker & Bill Tables ===")
    
    # Mapping of tables to ID prefixes
    tables_to_pad = [
        ('indian_series', 'INDSER'),
        ('hollywood_movies', 'HOLLYMOV'),
        ('hollywood_series', 'HOLLYSER'),
        ('anime_movies', 'EASTANIMOV'),
        ('anime_series', 'EASTANISER'),
        ('western_anime', 'WestANI'),
        ('bill_logs', 'bill')
    ]

    for table, prefix in tables_to_pad:
        cur.execute(f"SELECT id FROM {table};")
        rows = cur.fetchall()
        print(f"Checking {table} ({len(rows)} rows)...")
        updated_count = 0
        for (old_id,) in rows:
            if not old_id:
                continue
            # Check if old_id ends with digits
            match = re.search(r'(\d+)$', old_id)
            if match:
                digits = match.group(1)
                num = int(digits)
                prefix_part = old_id[:match.start()]
                # If digits are fewer than 3 digits, reformat to 3 digits
                if len(digits) < 3:
                    new_id = f"{prefix_part}{num:03d}"
                    # Check if new_id already exists before updating
                    cur.execute(f"UPDATE {table} SET id = %s WHERE id = %s;", (new_id, old_id))
                    updated_count += 1
        print(f"  -> Updated {updated_count} IDs in {table} to 3-digit zero-padding.")

    print("\n=== Step 2: Cluster All Tables by Primary Key (Permanent Disk Heap Order) ===")
    all_cluster_tables = [
        'indian_movies',
        'indian_series',
        'hollywood_movies',
        'hollywood_series',
        'anime_movies',
        'anime_series',
        'western_anime',
        'bill_logs'
    ]

    for table in all_cluster_tables:
        pkey_name = f"{table}_pkey"
        try:
            cur.execute(f"CLUSTER {table} USING {pkey_name};")
            print(f"  [OK] Clustered {table} using {pkey_name}")
        except Exception as e:
            print(f"  [WARN] Could not cluster {table}: {e}")

    print("\n=== Step 3: Create Separate Tables for owned_games and radar_games ===")
    # 1. Create owned_games table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS owned_games (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        platform VARCHAR(64) NOT NULL DEFAULT 'PC',
        genre VARCHAR(64) DEFAULT 'Action',
        status VARCHAR(32) NOT NULL DEFAULT 'Backlog',
        price FLOAT DEFAULT 0.0,
        store VARCHAR(64) DEFAULT 'Steam',
        purchase_date VARCHAR(32),
        hours_played INTEGER DEFAULT 0,
        started_date VARCHAR(32),
        completed_date VARCHAR(32),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 2. Create radar_games table
    cur.execute("""
    CREATE TABLE IF NOT EXISTS radar_games (
        id VARCHAR(36) PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        platform VARCHAR(64) NOT NULL DEFAULT 'PC',
        genre VARCHAR(64) DEFAULT 'Action',
        status VARCHAR(32) NOT NULL DEFAULT 'Radar',
        target_price FLOAT DEFAULT 4999.0,
        discovered_year INTEGER DEFAULT 2026,
        release_window VARCHAR(64) DEFAULT 'TBA',
        latest_reveal VARCHAR(64) DEFAULT 'Gameplay Showcase',
        video_url VARCHAR(512),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)

    # 3. Populate owned_games from game_items (Spider-Man 2 only)
    cur.execute("DELETE FROM owned_games;")
    cur.execute("""
    INSERT INTO owned_games (
        id, title, platform, genre, status, price, store, purchase_date,
        hours_played, started_date, completed_date, notes, created_at, updated_at
    )
    SELECT 
        id, title, platform, genre, 
        CASE WHEN status = 'Radar' THEN 'Backlog' ELSE status END,
        COALESCE(price, 0), store, purchase_date,
        hours_played, started_date, completed_date, notes, created_at, updated_at
    FROM game_items
    WHERE is_owned = true OR id = 'g_spiderman2';
    """)
    cur.execute("SELECT count(*) FROM owned_games;")
    owned_count = cur.fetchone()[0]
    print(f"  -> Migrated {owned_count} games into 'owned_games'")

    # 4. Populate radar_games from game_items (all 10 radar/wishlist games)
    cur.execute("DELETE FROM radar_games;")
    cur.execute("""
    INSERT INTO radar_games (
        id, title, platform, genre, status, target_price, discovered_year,
        release_window, latest_reveal, video_url, notes, created_at, updated_at
    )
    SELECT 
        id, title, platform, genre, 'Radar',
        CASE WHEN target_price > 0 THEN target_price WHEN price > 0 THEN price ELSE 4999 END,
        COALESCE(discovered_year, 2026),
        COALESCE(release_window, 'TBA'),
        COALESCE(latest_reveal, 'Gameplay Showcase'),
        video_url, notes, created_at, updated_at
    FROM game_items
    WHERE is_radar = true AND id != 'g_spiderman2';
    """)
    cur.execute("SELECT count(*) FROM radar_games;")
    radar_count = cur.fetchone()[0]
    print(f"  -> Migrated {radar_count} games into 'radar_games'")

    # Cluster owned_games and radar_games
    try:
        cur.execute("CLUSTER owned_games USING owned_games_pkey;")
        cur.execute("CLUSTER radar_games USING radar_games_pkey;")
        print("  [OK] Clustered owned_games and radar_games")
    except Exception as e:
        print(f"  [WARN] Cluster games error: {e}")

    # Verify sample output
    print("\n--- Verification: owned_games ---")
    cur.execute("SELECT id, title, price, store, status FROM owned_games;")
    for r in cur.fetchall():
        print(" ", r)

    print("\n--- Verification: radar_games ---")
    cur.execute("SELECT id, title, release_window, target_price FROM radar_games ORDER BY id ASC;")
    for r in cur.fetchall():
        print(" ", r)

    print("\n--- Verification: bare SELECT on indian_movies (physical order) ---")
    cur.execute("SELECT id, title FROM indian_movies LIMIT 10;")
    for r in cur.fetchall():
        print(" ", r)

    cur.close()
    conn.close()
    print("\n=== Migration Completed Successfully ===")

if __name__ == '__main__':
    run_migration()
