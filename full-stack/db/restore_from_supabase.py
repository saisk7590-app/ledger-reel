"""
Restore all backed-up tables from Supabase PostgreSQL into local PostgreSQL (ledger_reel_db).

Safety:
    Requires the --confirm flag (CLI) or {"confirm": true} (API) so local data is never overwritten accidentally.

Usage:
    python full-stack/db/restore_from_supabase.py --confirm
"""
import os
import sys
from pathlib import Path

import psycopg2
from psycopg2 import sql
from psycopg2.extras import execute_values
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = ROOT_DIR / 'backend' / '.env'


def _load_urls():
    load_dotenv(ENV_PATH, override=False)
    return os.environ.get('DATABASE_URL'), os.environ.get('SUPABASE_DATABASE_URL')


def run_restore(verbose=False):
    """Restore all backed-up public base tables from Supabase into local PostgreSQL."""
    local_url, supabase_url = _load_urls()
    if not local_url or not supabase_url:
        raise RuntimeError('Both DATABASE_URL and SUPABASE_DATABASE_URL must be set in full-stack/backend/.env')

    if verbose:
        print('Connecting to Supabase (source) and local PostgreSQL (destination)...')

    with psycopg2.connect(supabase_url, connect_timeout=15) as src_conn, \
         psycopg2.connect(local_url, connect_timeout=10) as dst_conn:
        src_cur = src_conn.cursor()
        dst_cur = dst_conn.cursor()

        src_cur.execute(
            """
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_type = 'BASE TABLE'
              AND table_name <> '_backup_meta'
            ORDER BY table_name
            """
        )
        tables = [r[0] for r in src_cur.fetchall()]
        if verbose:
            print(f'Found {len(tables)} backed-up tables in Supabase.')

        restored_tables = 0
        skipped_tables = []
        total_rows = 0

        dst_cur.execute("SET session_replication_role = 'replica'")
        try:
            for table in tables:
                dst_cur.execute(
                    """
                    SELECT column_name
                    FROM information_schema.columns
                    WHERE table_schema = 'public' AND table_name = %s
                    ORDER BY ordinal_position
                    """,
                    (table,),
                )
                dst_cols = {r[0] for r in dst_cur.fetchall()}
                if not dst_cols:
                    skipped_tables.append(table)
                    if verbose:
                        print(f'  [SKIP] {table:<28} (missing locally — run init_db.py/schema.sql first)')
                    continue

                src_cur.execute(
                    """
                    SELECT column_name
                    FROM information_schema.columns
                    WHERE table_schema = 'public' AND table_name = %s
                    ORDER BY ordinal_position
                    """,
                    (table,),
                )
                common_cols = [r[0] for r in src_cur.fetchall() if r[0] in dst_cols]

                src_cur.execute(
                    sql.SQL('SELECT {} FROM public.{}').format(
                        sql.SQL(', ').join(sql.Identifier(c) for c in common_cols),
                        sql.Identifier(table),
                    )
                )
                rows = src_cur.fetchall()

                dst_cur.execute(sql.SQL('TRUNCATE TABLE public.{} CASCADE').format(sql.Identifier(table)))
                if rows:
                    insert_sql = sql.SQL('INSERT INTO public.{} ({}) VALUES %s').format(
                        sql.Identifier(table),
                        sql.SQL(', ').join(sql.Identifier(c) for c in common_cols),
                    )
                    execute_values(dst_cur, insert_sql, rows, page_size=200)

                restored_tables += 1
                total_rows += len(rows)
                if verbose:
                    print(f'  [OK] {table:<28} restored={len(rows):>4}')
        finally:
            dst_cur.execute("SET session_replication_role = 'origin'")

        dst_conn.commit()
        return {
            'success': True,
            'tableCount': restored_tables,
            'skippedTables': skipped_tables,
            'totalRows': total_rows,
        }


def main():
    if '--confirm' not in sys.argv:
        print('Safety check: restoring overwrites local tables with Supabase backup data.')
        print('Re-run with: python full-stack/db/restore_from_supabase.py --confirm')
        sys.exit(1)

    try:
        res = run_restore(verbose=True)
        print(f"\nRESTORE COMPLETE: {res['tableCount']} tables, {res['totalRows']} rows restored into local PostgreSQL.")
    except Exception as e:
        print(f'\nERROR: {e}')
        sys.exit(1)


if __name__ == '__main__':
    main()
