import sys, os
sys.path.insert(0, os.path.abspath('.'))
from app import create_app, db
from sqlalchemy import text

app = create_app()

def reorder_table(table_name, order_clause):
    print(f"[*] Re-ordering table '{table_name}' using: {order_clause}...")
    sql = f"""
    CREATE TEMP TABLE tmp_{table_name} AS 
    SELECT * FROM {table_name} 
    ORDER BY {order_clause};

    TRUNCATE {table_name};

    INSERT INTO {table_name} 
    SELECT * FROM tmp_{table_name};

    DROP TABLE tmp_{table_name};
    """
    db.session.execute(text(sql))
    db.session.commit()
    print(f"    [+] '{table_name}' physically rewritten and ordered.")

def create_views():
    print("[*] Creating sorted convenience views for pgAdmin 4...")
    views = [
        ("v_indian_movies", "SELECT * FROM indian_movies ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_indian_series", "SELECT * FROM indian_series ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_hollywood_movies", "SELECT * FROM hollywood_movies ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_hollywood_series", "SELECT * FROM hollywood_series ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_anime_series", "SELECT * FROM anime_series ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_anime_movies", "SELECT * FROM anime_movies ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_western_anime", "SELECT * FROM western_anime ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_bill_logs", "SELECT * FROM bill_logs ORDER BY (substring(id from '[0-9]+')::integer)"),
        ("v_bill_services", "SELECT * FROM bill_services ORDER BY (CASE category WHEN 'OTT' THEN 1 WHEN 'Recharges' THEN 2 WHEN 'Utilities' THEN 3 ELSE 4 END), name ASC"),
        ("v_game_items", "SELECT * FROM game_items ORDER BY is_owned DESC, (substring(id from '[0-9]+')::integer)"),
        ("v_monthly_spending", "SELECT * FROM monthly_spending_summary ORDER BY year ASC, month_num ASC"),
        ("v_yearly_summary", "SELECT * FROM yearly_spending_summary ORDER BY year ASC"),
        ("v_service_comparisons", "SELECT * FROM service_comparisons ORDER BY (CASE category WHEN 'OTT' THEN 1 WHEN 'Recharges' THEN 2 WHEN 'Utilities' THEN 3 ELSE 4 END), service_name ASC")
    ]
    for vname, vquery in views:
        db.session.execute(text(f"CREATE OR REPLACE VIEW {vname} AS {vquery};"))
    db.session.commit()
    print("    [+] 13 sorted views created/updated.")

def vacuum_analyze():
    print("[*] Vacuuming and analyzing database tables...")
    from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
    conn = db.engine.raw_connection()
    try:
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        cur = conn.cursor()
        tables = [
            'indian_movies', 'indian_series', 'hollywood_movies', 'hollywood_series',
            'anime_series', 'anime_movies', 'western_anime',
            'bill_services', 'bill_logs', 'game_items', 'master_data',
            'monthly_spending_summary', 'yearly_spending_summary', 'service_comparisons'
        ]
        for t in tables:
            cur.execute(f"VACUUM ANALYZE {t};")
        cur.close()
    finally:
        conn.close()
    print("    [+] Vacuum analyze complete.")

def verify_all():
    print("\n" + "="*50)
    print("VERIFICATION OF PHYSICAL STORAGE ORDER (First 5 rows of each table without ORDER BY)")
    print("="*50)
    checks = [
        ('indian_movies', 'id, title'),
        ('indian_series', 'id, title'),
        ('hollywood_movies', 'id, title'),
        ('hollywood_series', 'id, title'),
        ('anime_series', 'id, title'),
        ('anime_movies', 'id, title'),
        ('western_anime', 'id, title'),
        ('bill_logs', 'id, date, service_name, amount'),
        ('bill_services', 'id, category, name'),
        ('game_items', 'id, title, is_owned, status'),
        ('monthly_spending_summary', 'year, month, total_amount'),
        ('yearly_spending_summary', 'year, overall_total'),
    ]
    for t, cols in checks:
        rows = db.session.execute(text(f"SELECT {cols} FROM {t} LIMIT 5")).fetchall()
        print(f"\n--- {t} ---")
        for r in rows:
            print(" ", r)

with app.app_context():
    # 1. Tracker Tables
    reorder_table('indian_movies', "(substring(id from '[0-9]+')::integer)")
    reorder_table('indian_series', "(substring(id from '[0-9]+')::integer)")
    reorder_table('hollywood_movies', "(substring(id from '[0-9]+')::integer)")
    reorder_table('hollywood_series', "(substring(id from '[0-9]+')::integer)")
    reorder_table('anime_series', "(substring(id from '[0-9]+')::integer)")
    reorder_table('anime_movies', "(substring(id from '[0-9]+')::integer)")
    reorder_table('western_anime', "(substring(id from '[0-9]+')::integer)")

    # 2. Bills Tables
    reorder_table('bill_logs', "(substring(id from '[0-9]+')::integer)")
    reorder_table('bill_services', "(CASE category WHEN 'OTT' THEN 1 WHEN 'Recharges' THEN 2 WHEN 'Utilities' THEN 3 ELSE 4 END), name ASC")
    reorder_table('monthly_spending_summary', "year ASC, month_num ASC")
    reorder_table('yearly_spending_summary', "year ASC")
    reorder_table('service_comparisons', "(CASE category WHEN 'OTT' THEN 1 WHEN 'Recharges' THEN 2 WHEN 'Utilities' THEN 3 ELSE 4 END), service_name ASC")

    # 3. Gaming Tables
    reorder_table('game_items', "is_owned DESC, (substring(id from '[0-9]+')::integer) ASC")

    # 4. Master Data
    reorder_table('master_data', "section ASC, sort_order ASC, value ASC")

    # 5. Create Views
    create_views()

    # 6. Vacuum Analyze
    vacuum_analyze()

    # 7. Verify
    verify_all()
    print("\n✅ Database physical re-ordering and views setup complete!")
