from pathlib import Path as _P
from dotenv import load_dotenv as _ld
_ld(_P(__file__).resolve().parent.parent / "backend" / ".env")
import psycopg2

def migrate():
    conn = psycopg2.connect(__import__("os").environ["DATABASE_URL"])
    cur = conn.cursor()

    # 1. Add missing columns to game_items if not exists
    columns_to_add = [
        ("is_owned", "BOOLEAN DEFAULT TRUE"),
        ("price", "DOUBLE PRECISION DEFAULT 0.0"),
        ("store", "VARCHAR(64)"),
        ("purchase_date", "VARCHAR(32)"),
        ("is_radar", "BOOLEAN DEFAULT FALSE"),
        ("discovered_year", "INTEGER"),
        ("latest_reveal", "VARCHAR(64)"),
        ("release_window", "VARCHAR(64)"),
        ("video_url", "VARCHAR(512)"),
        ("notes", "TEXT"),
        ("target_price", "DOUBLE PRECISION DEFAULT 0.0"),
        ("updated_at", "TIMESTAMP DEFAULT NOW()")
    ]

    for col_name, col_type in columns_to_add:
        try:
            cur.execute(f"ALTER TABLE game_items ADD COLUMN IF NOT EXISTS {col_name} {col_type};")
            print(f"Column {col_name} checked/added to game_items.")
        except Exception as e:
            print(f"Error adding {col_name}:", e)
            conn.rollback()

    conn.commit()

    # 2. Add created_at to game_purchases and game_play_logs if missing
    try:
        cur.execute("ALTER TABLE game_purchases ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW();")
        cur.execute("ALTER TABLE game_play_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW();")
        cur.execute("ALTER TABLE game_play_logs ADD COLUMN IF NOT EXISTS date VARCHAR(32);")
        conn.commit()
        print("Updated game_purchases and game_play_logs columns.")
    except Exception as e:
        print("Error updating helper tables:", e)
        conn.rollback()

    # 3. Seed real games data from preview (2).html
    print("Seeding preview (2).html games data...")
    # Clear old dummy games
    cur.execute("DELETE FROM game_items;")
    cur.execute("DELETE FROM game_purchases;")
    cur.execute("DELETE FROM game_play_logs;")
    conn.commit()

    radar_items = [
        {
            'id': 'r1',
            'title': 'GTA VI',
            'platform': 'PS5',
            'genre': 'Open World Crime',
            'status': 'Radar',
            'is_owned': False,
            'is_radar': True,
            'hours_played': 0,
            'price': 0,
            'discovered_year': 2022,
            'latest_reveal': 'Gameplay Showcase',
            'release_window': '2027',
            'video_url': 'https://youtube.com/watch?v=QdBZY2fkU-0',
            'notes': 'Announced 2022. Loved Vice City trailer. Day 1 buy when budget allows.',
            'target_price': 4999
        },
        {
            'id': 'r2',
            'title': "Marvel's Wolverine",
            'platform': 'PS5',
            'genre': 'Action Adventure',
            'status': 'Radar',
            'is_owned': False,
            'is_radar': True,
            'hours_played': 0,
            'price': 0,
            'discovered_year': 2021,
            'latest_reveal': 'Teaser Video',
            'release_window': 'TBA',
            'video_url': 'https://youtube.com/watch?v=wRVvXy2FjS4',
            'notes': 'Insomniac teaser. Waiting for full gameplay showcase.',
            'target_price': 3999
        },
        {
            'id': 'r3',
            'title': 'Phantom Blade Zero',
            'platform': 'PC',
            'genre': 'Hack & Slash Action',
            'status': 'Radar',
            'is_owned': False,
            'is_radar': True,
            'hours_played': 0,
            'price': 0,
            'discovered_year': 2024,
            'latest_reveal': 'Gameplay Showcase',
            'release_window': '2027',
            'video_url': 'https://youtube.com/watch?v=F_fKekqO8vM',
            'notes': 'Saw gameplay on Insta reel. Fast paced combat like Wukong.',
            'target_price': 2499
        }
    ]

    owned_items = [
        {
            'id': 'g1',
            'title': 'Elden Ring',
            'platform': 'PC',
            'genre': 'Action RPG',
            'status': 'Playing',
            'is_owned': True,
            'is_radar': False,
            'hours_played': 64,
            'price': 3999,
            'store': 'Steam',
            'purchase_date': '2026-06-12',
            'started_date': '2026-06-12',
            'completed_date': None,
            'notes': "Use Bloodhound's Fang build."
        },
        {
            'id': 'g2',
            'title': 'Hades II',
            'platform': 'PC',
            'genre': 'Rogue-lite',
            'status': 'Completed',
            'is_owned': True,
            'is_radar': False,
            'hours_played': 22,
            'price': 899,
            'store': 'Steam',
            'purchase_date': '2026-05-02',
            'started_date': '2026-05-02',
            'completed_date': '2026-05-20',
            'notes': 'Beat Chronos on 16 Heat.'
        },
        {
            'id': 'g3',
            'title': "Baldur's Gate 3",
            'platform': 'PS5',
            'genre': 'CRPG',
            'status': 'Backlog',
            'is_owned': True,
            'is_radar': False,
            'hours_played': 0,
            'price': 3499,
            'store': 'PlayStation Store',
            'purchase_date': '2026-07-05',
            'started_date': None,
            'completed_date': None,
            'notes': 'Unplayed backlog.'
        },
        {
            'id': 'g4',
            'title': 'Cyberpunk 2077',
            'platform': 'PC',
            'genre': 'Action RPG',
            'status': 'Playing',
            'is_owned': True,
            'is_radar': False,
            'hours_played': 31,
            'price': 2499,
            'store': 'Steam',
            'purchase_date': '2026-08-01',
            'started_date': '2026-08-01',
            'completed_date': None,
            'notes': 'Phantom Liberty DLC playthrough.'
        },
        {
            'id': 'g5',
            'title': 'Hollow Knight',
            'platform': 'PC',
            'genre': 'Metroidvania',
            'status': 'Completed',
            'is_owned': True,
            'is_radar': False,
            'hours_played': 18,
            'price': 349,
            'store': 'Steam',
            'purchase_date': '2026-04-18',
            'started_date': '2026-04-18',
            'completed_date': '2026-04-30',
            'notes': 'Value champion at ₹19/hr.'
        },
        {
            'id': 'g6',
            'title': 'Starfield',
            'platform': 'Xbox Series X|S',
            'genre': 'Sci-Fi RPG',
            'status': 'Dropped',
            'is_owned': True,
            'is_radar': False,
            'hours_played': 8,
            'price': 4999,
            'store': 'Microsoft Store',
            'purchase_date': '2026-03-22',
            'started_date': '2026-03-22',
            'completed_date': None,
            'notes': 'Lost interest after exploration felt repetitive.'
        },
        {
            'id': 'g7',
            'title': 'God of War Ragnarök',
            'platform': 'PS5',
            'genre': 'Action',
            'status': 'Backlog',
            'is_owned': True,
            'is_radar': False,
            'hours_played': 0,
            'price': 2999,
            'store': 'PlayStation Store',
            'purchase_date': '2026-02-14',
            'started_date': None,
            'completed_date': None,
            'notes': 'Unplayed backlog.'
        }
    ]

    for r in radar_items:
        cur.execute("""
            INSERT INTO game_items (
                id, title, platform, genre, status, is_owned, is_radar,
                hours_played, price, discovered_year, latest_reveal,
                release_window, video_url, notes, target_price
            ) VALUES (
                %(id)s, %(title)s, %(platform)s, %(genre)s, %(status)s, %(is_owned)s, %(is_radar)s,
                %(hours_played)s, %(price)s, %(discovered_year)s, %(latest_reveal)s,
                %(release_window)s, %(video_url)s, %(notes)s, %(target_price)s
            );
        """, r)

    for o in owned_items:
        cur.execute("""
            INSERT INTO game_items (
                id, title, platform, genre, status, is_owned, is_radar,
                hours_played, price, store, purchase_date, started_date, completed_date, notes
            ) VALUES (
                %(id)s, %(title)s, %(platform)s, %(genre)s, %(status)s, %(is_owned)s, %(is_radar)s,
                %(hours_played)s, %(price)s, %(store)s, %(purchase_date)s, %(started_date)s, %(completed_date)s, %(notes)s
            );
        """, o)

        # Also add to game_purchases
        cur.execute("""
            INSERT INTO game_purchases (id, game_title, platform, store, price, date)
            VALUES (%(id)s, %(title)s, %(platform)s, %(store)s, %(price)s, %(purchase_date)s);
        """, {
            'id': 'p_' + o['id'],
            'title': o['title'],
            'platform': o['platform'],
            'store': o['store'],
            'price': o['price'],
            'purchase_date': o['purchase_date']
        })

        # If played, add to game_play_logs
        if o['hours_played'] > 0 and o['started_date']:
            cur.execute("""
                INSERT INTO game_play_logs (id, game_title, started, completed, hours, status, date)
                VALUES (%(id)s, %(title)s, %(started)s, %(completed)s, %(hours)s, %(status)s, %(date)s);
            """, {
                'id': 'l_' + o['id'],
                'title': o['title'],
                'started': o['started_date'],
                'completed': o['completed_date'],
                'hours': o['hours_played'],
                'status': o['status'],
                'date': o['purchase_date']
            })

    conn.commit()
    print("Successfully seeded preview (2).html games, purchases, and play logs into PostgreSQL!")

    cur.execute("SELECT COUNT(*) FROM game_items;")
    print("New game_items count:", cur.fetchone()[0])
    cur.execute("SELECT COUNT(*) FROM game_purchases;")
    print("New game_purchases count:", cur.fetchone()[0])
    cur.execute("SELECT COUNT(*) FROM game_play_logs;")
    print("New game_play_logs count:", cur.fetchone()[0])

    conn.close()

if __name__ == '__main__':
    migrate()
