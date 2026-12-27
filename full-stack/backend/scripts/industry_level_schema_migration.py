import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT

import os as _os
from pathlib import Path as _Path
from dotenv import load_dotenv as _load_dotenv
_load_dotenv(Path(__file__).resolve().parent.parent / ".env")
DB_URI = _os.environ["DATABASE_URL"]

def run_industry_migration():
    conn = psycopg2.connect(DB_URI)
    conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    cur = conn.cursor()

    print("=== Step 1: Create Master Lookup Tables ===")
    
    # 1. master_platforms
    cur.execute("""
    CREATE TABLE IF NOT EXISTS master_platforms (
        id VARCHAR(32) PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        category VARCHAR(32) NOT NULL,
        icon VARCHAR(64),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    platforms = [
        ('plt_pc', 'PC', 'Desktop', 'laptop'),
        ('plt_ps5', 'PS5', 'Console', 'gamepad'),
        ('plt_ps4', 'PS4', 'Console', 'gamepad'),
        ('plt_xbox', 'Xbox', 'Console', 'gamepad'),
        ('plt_switch', 'Nintendo Switch', 'Handheld', 'tablet'),
        ('plt_mobile', 'Mobile', 'Mobile', 'smartphone')
    ]
    for p_id, p_name, p_cat, p_icon in platforms:
        cur.execute("""
            INSERT INTO master_platforms (id, name, category, icon)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, icon = EXCLUDED.icon;
        """, (p_id, p_name, p_cat, p_icon))
    print("  [OK] master_platforms initialized")

    # 2. master_stores
    cur.execute("""
    CREATE TABLE IF NOT EXISTS master_stores (
        id VARCHAR(32) PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        website VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    stores = [
        ('str_epic', 'Epic Games', 'https://store.epicgames.com'),
        ('str_steam', 'Steam', 'https://store.steampowered.com'),
        ('str_ps_store', 'PlayStation Store', 'https://store.playstation.com'),
        ('str_ms_store', 'Microsoft Store', 'https://www.xbox.com'),
        ('str_gog', 'GOG', 'https://www.gog.com')
    ]
    for s_id, s_name, s_web in stores:
        cur.execute("""
            INSERT INTO master_stores (id, name, website)
            VALUES (%s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, website = EXCLUDED.website;
        """, (s_id, s_name, s_web))
    print("  [OK] master_stores initialized")

    # 3. master_payment_methods
    cur.execute("""
    CREATE TABLE IF NOT EXISTS master_payment_methods (
        id VARCHAR(32) PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        type VARCHAR(32) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    pmethods = [
        ('pm_upi', 'UPI', 'Digital'),
        ('pm_card', 'Card', 'Card'),
        ('pm_auto_debit', 'Auto-debit', 'Standing Order'),
        ('pm_net_banking', 'Net Banking', 'Direct'),
        ('pm_cash', 'Cash', 'Physical')
    ]
    for m_id, m_name, m_type in pmethods:
        cur.execute("""
            INSERT INTO master_payment_methods (id, name, type)
            VALUES (%s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, type = EXCLUDED.type;
        """, (m_id, m_name, m_type))
    print("  [OK] master_payment_methods initialized")

    # 4. master_bill_categories
    cur.execute("""
    CREATE TABLE IF NOT EXISTS master_bill_categories (
        id VARCHAR(32) PRIMARY KEY,
        name VARCHAR(64) NOT NULL UNIQUE,
        color_code VARCHAR(16),
        monthly_budget NUMERIC(10, 2) DEFAULT 0.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cats = [
        ('cat_ott', 'OTT', '#6366f1', 2000.0),
        ('cat_recharges', 'Recharges', '#10b981', 1000.0),
        ('cat_utilities', 'Utilities', '#f59e0b', 3000.0)
    ]
    for c_id, c_name, c_color, c_budget in cats:
        cur.execute("""
            INSERT INTO master_bill_categories (id, name, color_code, monthly_budget)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, color_code = EXCLUDED.color_code, monthly_budget = EXCLUDED.monthly_budget;
        """, (c_id, c_name, c_color, c_budget))
    print("  [OK] master_bill_categories initialized")

    print("\n=== Step 2: Establish Relational FKs on bill_services, bill_logs, bill_reminders ===")
    
    # Add category_id to bill_services if not present
    cur.execute("""
        DO $$ 
        BEGIN 
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='bill_services' AND column_name='category_id') THEN
                ALTER TABLE bill_services ADD COLUMN category_id VARCHAR(32) REFERENCES master_bill_categories(id) ON DELETE RESTRICT;
            END IF;
        END $$;
    """)
    # Map category_id
    cur.execute("""
        UPDATE bill_services SET category_id = 
            CASE 
                WHEN category = 'OTT' THEN 'cat_ott'
                WHEN category = 'Recharges' THEN 'cat_recharges'
                WHEN category = 'Utilities' THEN 'cat_utilities'
                ELSE NULL
            END;
    """)
    print("  [OK] bill_services linked to master_bill_categories")

    # Add service_id, category_id, payment_method_id to bill_logs
    cur.execute("""
        DO $$ 
        BEGIN 
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='bill_logs' AND column_name='service_id') THEN
                ALTER TABLE bill_logs ADD COLUMN service_id VARCHAR(36);
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='bill_logs' AND column_name='category_id') THEN
                ALTER TABLE bill_logs ADD COLUMN category_id VARCHAR(32);
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='bill_logs' AND column_name='payment_method_id') THEN
                ALTER TABLE bill_logs ADD COLUMN payment_method_id VARCHAR(32);
            END IF;
        END $$;
    """)

    # Populate service_id in bill_logs from bill_services
    cur.execute("""
        UPDATE bill_logs SET service_id = bs.id, category_id = bs.category_id
        FROM bill_services bs
        WHERE LOWER(REPLACE(REPLACE(bill_logs.service_name, ' ', ''), '-', '')) = LOWER(REPLACE(REPLACE(bs.name, ' ', ''), '-', ''));
    """)
    
    # Populate payment_method_id
    cur.execute("""
        UPDATE bill_logs SET payment_method_id = 
            CASE 
                WHEN LOWER(payment_method) LIKE '%upi%' THEN 'pm_upi'
                WHEN LOWER(payment_method) LIKE '%auto%' THEN 'pm_auto_debit'
                WHEN LOWER(payment_method) LIKE '%card%' THEN 'pm_card'
                WHEN LOWER(payment_method) LIKE '%net%' THEN 'pm_net_banking'
                ELSE 'pm_upi'
            END;
    """)

    # Add FK constraints to bill_logs if not exists
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_bill_logs_service') THEN
                ALTER TABLE bill_logs ADD CONSTRAINT fk_bill_logs_service FOREIGN KEY (service_id) REFERENCES bill_services(id) ON DELETE CASCADE;
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_bill_logs_category') THEN
                ALTER TABLE bill_logs ADD CONSTRAINT fk_bill_logs_category FOREIGN KEY (category_id) REFERENCES master_bill_categories(id) ON DELETE SET NULL;
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_bill_logs_pmethod') THEN
                ALTER TABLE bill_logs ADD CONSTRAINT fk_bill_logs_pmethod FOREIGN KEY (payment_method_id) REFERENCES master_payment_methods(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """)
    print("  [OK] bill_logs Foreign Keys created (service_id -> bill_services.id)")

    # Clean and update bill_reminders
    cur.execute("SELECT id, title FROM bill_reminders ORDER BY id;")
    rem_rows = cur.fetchall()
    rem_map = {
        'br_actfibre_q4': ('BREM001', 'svc_actfibre', 'ACTfibre', 3600.0),
        'br_airtel_offer': ('BREM002', 'svc_airtel', 'Airtel', 2249.0)
    }
    for old_id, (new_id, svc_id, svc_name, amt) in rem_map.items():
        cur.execute("""
            UPDATE bill_reminders 
            SET id = %s, service_id = %s, service_name = %s, amount = %s
            WHERE id = %s;
        """, (new_id, svc_id, svc_name, amt, old_id))

    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_bill_reminders_service') THEN
                ALTER TABLE bill_reminders ADD CONSTRAINT fk_bill_reminders_service FOREIGN KEY (service_id) REFERENCES bill_services(id) ON DELETE CASCADE;
            END IF;
        END $$;
    """)
    print("  [OK] bill_reminders IDs standardized to BREM001.. and FK linked")

    print("\n=== Step 3: Transform Games Module to Professional Clean IDs & Foreign Keys ===")
    
    # 1. Clean owned_games: Re-key to GAME001
    # Check current owned_games
    cur.execute("SELECT id, title FROM owned_games;")
    owned_rows = cur.fetchall()
    for idx, (old_id, title) in enumerate(owned_rows, 1):
        new_id = f"GAME{idx:03d}"
        cur.execute("UPDATE owned_games SET id = %s WHERE id = %s;", (new_id, old_id))
        print(f"  owned_games: {old_id} -> {new_id} ({title})")

    # Add platform_id and store_id to owned_games
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='owned_games' AND column_name='platform_id') THEN
                ALTER TABLE owned_games ADD COLUMN platform_id VARCHAR(32);
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='owned_games' AND column_name='store_id') THEN
                ALTER TABLE owned_games ADD COLUMN store_id VARCHAR(32);
            END IF;
        END $$;
    """)
    cur.execute("""
        UPDATE owned_games SET 
            platform_id = 'plt_pc',
            store_id = 'str_epic'
        WHERE id = 'GAME001';
    """)
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_owned_games_platform') THEN
                ALTER TABLE owned_games ADD CONSTRAINT fk_owned_games_platform FOREIGN KEY (platform_id) REFERENCES master_platforms(id) ON DELETE SET NULL;
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_owned_games_store') THEN
                ALTER TABLE owned_games ADD CONSTRAINT fk_owned_games_store FOREIGN KEY (store_id) REFERENCES master_stores(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """)
    print("  [OK] owned_games re-keyed to GAME001 and linked to master platforms & stores")

    # 2. Clean radar_games: Re-key to RADAR001 .. RADAR010
    # Desired order: GTA VI (#1), Wolverine (#2), Phantom Blade Zero (#3), Elden Ring (#4), Hades II (#5), Baldur's Gate 3 (#6), Cyberpunk 2077 (#7), Hollow Knight (#8), Starfield (#9), God of War Ragnarök (#10)
    radar_ordering = [
        ('r1', 'RADAR001', 'GTA VI', 'plt_ps5'),
        ('r2', 'RADAR002', "Marvel's Wolverine", 'plt_ps5'),
        ('r3', 'RADAR003', 'Phantom Blade Zero', 'plt_ps5'),
        ('g1', 'RADAR004', 'Elden Ring', 'plt_pc'),
        ('g2', 'RADAR005', 'Hades II', 'plt_pc'),
        ('g3', 'RADAR006', "Baldur's Gate 3", 'plt_ps5'),
        ('g4', 'RADAR007', 'Cyberpunk 2077', 'plt_pc'),
        ('g5', 'RADAR008', 'Hollow Knight', 'plt_pc'),
        ('g6', 'RADAR009', 'Starfield', 'plt_pc'),
        ('g7', 'RADAR010', 'God of War Ragnarök', 'plt_ps5')
    ]

    # Add platform_id to radar_games
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='radar_games' AND column_name='platform_id') THEN
                ALTER TABLE radar_games ADD COLUMN platform_id VARCHAR(32);
            END IF;
        END $$;
    """)

    for old_id, new_id, title, plt_id in radar_ordering:
        cur.execute("""
            UPDATE radar_games 
            SET id = %s, platform_id = %s 
            WHERE id = %s OR title = %s;
        """, (new_id, plt_id, old_id, title))
        print(f"  radar_games: {old_id} -> {new_id} ({title})")

    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_radar_games_platform') THEN
                ALTER TABLE radar_games ADD CONSTRAINT fk_radar_games_platform FOREIGN KEY (platform_id) REFERENCES master_platforms(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """)
    print("  [OK] radar_games re-keyed to RADAR001..RADAR010 with FK to master_platforms")

    # 3. Clean game_purchases: Re-key to GPUR001 and add FK to owned_games(id)
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='game_purchases' AND column_name='game_id') THEN
                ALTER TABLE game_purchases ADD COLUMN game_id VARCHAR(36);
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='game_purchases' AND column_name='platform_id') THEN
                ALTER TABLE game_purchases ADD COLUMN platform_id VARCHAR(32);
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='game_purchases' AND column_name='store_id') THEN
                ALTER TABLE game_purchases ADD COLUMN store_id VARCHAR(32);
            END IF;
        END $$;
    """)

    cur.execute("""
        UPDATE game_purchases 
        SET id = 'GPUR001',
            game_id = 'GAME001',
            platform_id = 'plt_pc',
            store_id = 'str_epic'
        WHERE id = 'p_spiderman2' OR game_title LIKE '%Spider-Man%';
    """)

    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_game_purchases_game') THEN
                ALTER TABLE game_purchases ADD CONSTRAINT fk_game_purchases_game FOREIGN KEY (game_id) REFERENCES owned_games(id) ON DELETE CASCADE;
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_game_purchases_platform') THEN
                ALTER TABLE game_purchases ADD CONSTRAINT fk_game_purchases_platform FOREIGN KEY (platform_id) REFERENCES master_platforms(id) ON DELETE SET NULL;
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_game_purchases_store') THEN
                ALTER TABLE game_purchases ADD CONSTRAINT fk_game_purchases_store FOREIGN KEY (store_id) REFERENCES master_stores(id) ON DELETE SET NULL;
            END IF;
        END $$;
    """)
    print("  [OK] game_purchases re-keyed to GPUR001 with FK (game_id -> owned_games.id)")

    # 4. Clean game_play_logs: Add game_id and FK to owned_games(id)
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='game_play_logs' AND column_name='game_id') THEN
                ALTER TABLE game_play_logs ADD COLUMN game_id VARCHAR(36);
            END IF;
        END $$;
    """)
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_game_play_logs_game') THEN
                ALTER TABLE game_play_logs ADD CONSTRAINT fk_game_play_logs_game FOREIGN KEY (game_id) REFERENCES owned_games(id) ON DELETE CASCADE;
            END IF;
        END $$;
    """)
    print("  [OK] game_play_logs FK established to owned_games")

    # 5. Clean game_reminders: Re-key to GREM001.. and link to radar_games / owned_games
    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='game_reminders' AND column_name='radar_game_id') THEN
                ALTER TABLE game_reminders ADD COLUMN radar_game_id VARCHAR(36);
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='game_reminders' AND column_name='owned_game_id') THEN
                ALTER TABLE game_reminders ADD COLUMN owned_game_id VARCHAR(36);
            END IF;
        END $$;
    """)

    cur.execute("""
        UPDATE game_reminders 
        SET id = 'GREM001',
            notes = 'Check Steam Autumn Sale wishlist discounts',
            radar_game_id = 'RADAR004' -- Elden Ring
        WHERE id = 'gr_steam_sale' OR title LIKE '%Steam%';
    """)
    cur.execute("""
        UPDATE game_reminders 
        SET id = 'GREM002',
            game_title = 'GTA VI',
            radar_game_id = 'RADAR001' -- GTA VI
        WHERE id = 'gr_gta_vi_showcase' OR title LIKE '%GTA%';
    """)

    cur.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_game_reminders_radar') THEN
                ALTER TABLE game_reminders ADD CONSTRAINT fk_game_reminders_radar FOREIGN KEY (radar_game_id) REFERENCES radar_games(id) ON DELETE CASCADE;
            END IF;
            IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name='fk_game_reminders_owned') THEN
                ALTER TABLE game_reminders ADD CONSTRAINT fk_game_reminders_owned FOREIGN KEY (owned_game_id) REFERENCES owned_games(id) ON DELETE CASCADE;
            END IF;
        END $$;
    """)
    print("  [OK] game_reminders re-keyed to GREM001, GREM002 with FKs to radar_games")

    # Also update game_items legacy/bridge table so it reflects the new clean IDs
    cur.execute("DELETE FROM game_items;")
    cur.execute("""
        INSERT INTO game_items (
            id, title, platform, genre, status, hours_played, started_date, completed_date,
            is_owned, price, store, purchase_date, is_radar, discovered_year, latest_reveal,
            release_window, video_url, notes, target_price, created_at, updated_at
        )
        SELECT 
            id, title, platform, genre, status, hours_played, started_date, completed_date,
            true, price, store, purchase_date, false, NULL, NULL,
            NULL, NULL, notes, 0, created_at, updated_at
        FROM owned_games;
    """)
    cur.execute("""
        INSERT INTO game_items (
            id, title, platform, genre, status, hours_played, started_date, completed_date,
            is_owned, price, store, purchase_date, is_radar, discovered_year, latest_reveal,
            release_window, video_url, notes, target_price, created_at, updated_at
        )
        SELECT 
            id, title, platform, genre, status, 0, NULL, NULL,
            false, 0, '', '', true, discovered_year, latest_reveal,
            release_window, video_url, notes, target_price, created_at, updated_at
        FROM radar_games;
    """)
    print("  [OK] game_items synchronized with new IDs (GAME001, RADAR001..RADAR010)")

    print("\n=== Step 4: Create Production Supporting Tables ===")
    
    # 1. user_profiles
    cur.execute("""
    CREATE TABLE IF NOT EXISTS user_profiles (
        id VARCHAR(36) PRIMARY KEY,
        username VARCHAR(64) NOT NULL UNIQUE,
        display_name VARCHAR(128) NOT NULL,
        email VARCHAR(255) NOT NULL,
        currency VARCHAR(10) DEFAULT 'INR',
        currency_symbol VARCHAR(5) DEFAULT '₹',
        theme VARCHAR(32) DEFAULT 'dark-obsidian',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cur.execute("""
    INSERT INTO user_profiles (id, username, display_name, email, currency, currency_symbol, theme)
    VALUES ('USR001', 'saikiran', 'Sai Kiran', 'saikiran@ledger-reel.io', 'INR', '₹', 'dark-obsidian')
    ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name, email = EXCLUDED.email;
    """)
    print("  [OK] user_profiles initialized (USR001)")

    # 2. game_dlcs
    cur.execute("""
    CREATE TABLE IF NOT EXISTS game_dlcs (
        id VARCHAR(36) PRIMARY KEY,
        game_id VARCHAR(36) NOT NULL REFERENCES owned_games(id) ON DELETE CASCADE,
        title VARCHAR(255) NOT NULL,
        price NUMERIC(10, 2) DEFAULT 0.0,
        status VARCHAR(32) DEFAULT 'Included',
        release_date VARCHAR(32),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cur.execute("""
    INSERT INTO game_dlcs (id, game_id, title, price, status, release_date)
    VALUES ('GDLC001', 'GAME001', 'Spider-Man 2 Deluxe Upgrade & DLC Suit Pack', 0.0, 'Included', '2026-05-28')
    ON CONFLICT (id) DO NOTHING;
    """)
    print("  [OK] game_dlcs created and linked to owned_games (GAME001)")

    # 3. activity_logs (Audit Trail across Bills, Games, Media)
    cur.execute("""
    CREATE TABLE IF NOT EXISTS activity_logs (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) REFERENCES user_profiles(id) ON DELETE SET NULL,
        domain VARCHAR(32) NOT NULL,
        action_type VARCHAR(64) NOT NULL,
        entity_id VARCHAR(64),
        entity_title VARCHAR(255),
        amount NUMERIC(10, 2),
        details TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cur.execute("""
    INSERT INTO activity_logs (id, user_id, domain, action_type, entity_id, entity_title, amount, details)
    VALUES 
        ('ACT001', 'USR001', 'GAMES', 'GAME_PURCHASED', 'GAME001', 'Marvel''s Spider-Man 2', 3215.33, 'Deluxe Edition purchase logged via Epic Games Store'),
        ('ACT002', 'USR001', 'BILLS', 'PAYMENT_LOGGED', 'bill020', 'ACTfibre', 3600.0, 'Q4 Quarterly Broadband bill cleared via UPI'),
        ('ACT003', 'USR001', 'GAMES', 'RADAR_TRACKED', 'RADAR001', 'GTA VI', 4999.0, 'High priority anticipation added to release calendar for 2027')
    ON CONFLICT (id) DO NOTHING;
    """)
    print("  [OK] activity_logs created with initial audit events")

    # 4. media_reviews
    cur.execute("""
    CREATE TABLE IF NOT EXISTS media_reviews (
        id VARCHAR(36) PRIMARY KEY,
        user_id VARCHAR(36) REFERENCES user_profiles(id) ON DELETE SET NULL,
        media_id VARCHAR(36) NOT NULL,
        media_title VARCHAR(255) NOT NULL,
        category VARCHAR(32) NOT NULL,
        rating NUMERIC(3, 1) NOT NULL,
        review_text TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    """)
    cur.execute("""
    INSERT INTO media_reviews (id, user_id, media_id, media_title, category, rating, review_text)
    VALUES 
        ('REV001', 'USR001', 'indMov001', 'Love OTP', 'Indian Movie', 8.5, 'Engaging modern romantic drama with great pacing.'),
        ('REV002', 'USR001', 'GAME001', 'Marvel''s Spider-Man 2', 'Owned Game', 9.5, 'Phenomenal swinging mechanics and stunning graphics.')
    ON CONFLICT (id) DO NOTHING;
    """)
    print("  [OK] media_reviews created and initialized")

    print("\n=== Step 5: Cluster All Tables by Primary Key for Permanent Disk Heap Order ===")
    all_cluster_tables = [
        'master_platforms',
        'master_stores',
        'master_payment_methods',
        'master_bill_categories',
        'bill_services',
        'bill_logs',
        'bill_reminders',
        'owned_games',
        'radar_games',
        'game_purchases',
        'game_reminders',
        'user_profiles',
        'game_dlcs',
        'activity_logs',
        'media_reviews'
    ]
    for table in all_cluster_tables:
        pkey = f"{table}_pkey"
        try:
            cur.execute(f"CLUSTER {table} USING {pkey};")
            print(f"  [OK] Clustered {table} using {pkey}")
        except Exception as e:
            print(f"  [WARN] Cluster {table}: {e}")

    # Final Check of Foreign Keys
    cur.execute("""
        SELECT
            tc.table_name, kcu.column_name, 
            ccu.table_name AS foreign_table_name,
            ccu.column_name AS foreign_column_name 
        FROM 
            information_schema.table_constraints AS tc 
            JOIN information_schema.key_column_usage AS kcu
              ON tc.constraint_name = kcu.constraint_name
              AND tc.table_schema = kcu.table_schema
            JOIN information_schema.constraint_column_usage AS ccu
              ON ccu.constraint_name = tc.constraint_name
              AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
        ORDER BY tc.table_name, kcu.column_name;
    """)
    fks = cur.fetchall()
    print(f"\n=== Summary: Total Foreign Key Constraints Active: {len(fks)} ===")
    for fk in fks:
        print(f"  {fk[0]}.{fk[1]} ---> {fk[2]}.{fk[3]}")

    cur.close()
    conn.close()
    print("\n=== Professional Industry-Level Migration Successfully Complete! ===")

if __name__ == '__main__':
    run_industry_migration()
