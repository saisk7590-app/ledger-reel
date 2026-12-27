"""
Backup all local PostgreSQL (pgAdmin 4 · ledger_reel_db) base tables to Supabase PostgreSQL.

Usage:
    python full-stack/db/backup_to_supabase.py

Security:
    - Reads DATABASE_URL (local primary) and SUPABASE_DATABASE_URL (cloud backup) from full-stack/backend/.env
    - Enables Row Level Security (RLS) with NO public policies on every backed-up table in Supabase
      so personal bills/media/games cannot be read via Supabase's public Data API.
"""
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

import psycopg2
from psycopg2 import sql
from psycopg2.extras import execute_values
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = ROOT_DIR / 'backend' / '.env'

TYPE_SQL_MAP = {
    'boolean': 'BOOLEAN',
    'smallint': 'SMALLINT',
    'integer': 'INTEGER',
    'bigint': 'BIGINT',
    'real': 'REAL',
    'double precision': 'DOUBLE PRECISION',
    'text': 'TEXT',
    'timestamp without time zone': 'TIMESTAMP',
    'timestamp with time zone': 'TIMESTAMPTZ',
    'date': 'DATE',
    'json': 'JSON',
    'jsonb': 'JSONB',
    'uuid': 'UUID',
}


def _load_urls():
    load_dotenv(ENV_PATH, override=False)
    return os.environ.get('DATABASE_URL'), os.environ.get('SUPABASE_DATABASE_URL')


def column_type_sql(data_type, char_max_len, num_prec, num_scale, udt_name):
    if data_type == 'character varying':
        return f'VARCHAR({char_max_len})' if char_max_len else 'TEXT'
    if data_type == 'character':
        return f'CHAR({char_max_len})' if char_max_len else 'CHAR(1)'
    if data_type == 'numeric':
        if num_prec is not None and num_scale is not None:
            return f'NUMERIC({num_prec},{num_scale})'
        if num_prec is not None:
            return f'NUMERIC({num_prec})'
        return 'NUMERIC'
    if data_type in TYPE_SQL_MAP:
        return TYPE_SQL_MAP[data_type]
    if data_type == 'ARRAY':
        return 'TEXT[]'
    return udt_name.upper() if udt_name else 'TEXT'


def get_base_tables(cur):
    cur.execute(
        """
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_type = 'BASE TABLE'
          AND table_name <> '_backup_meta'
        ORDER BY table_name
        """
    )
    return [r[0] for r in cur.fetchall()]


def get_columns(cur, table):
    cur.execute(
        """
        SELECT column_name, data_type, character_maximum_length,
               numeric_precision, numeric_scale, udt_name, is_nullable
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = %s
        ORDER BY ordinal_position
        """,
        (table,),
    )
    return cur.fetchall()


def get_primary_key_cols(cur, table):
    cur.execute(
        """
        SELECT kcu.column_name
        FROM information_schema.table_constraints tc
        JOIN information_schema.key_column_usage kcu
          ON tc.constraint_name = kcu.constraint_name
         AND tc.table_schema = kcu.table_schema
        WHERE tc.table_schema = 'public'
          AND tc.table_name = %s
          AND tc.constraint_type = 'PRIMARY KEY'
        ORDER BY kcu.ordinal_position
        """,
        (table,),
    )
    return [r[0] for r in cur.fetchall()]


def ensure_target_table(dst_cur, table, cols, pk_cols):
    dst_cur.execute(
        """
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = %s
        """,
        (table,),
    )
    existing_cols = {r[0] for r in dst_cur.fetchall()}

    if not existing_cols:
        col_defs = []
        for name, dtype, c_len, n_prec, n_scale, udt, _nullable in cols:
            tsql = column_type_sql(dtype, c_len, n_prec, n_scale, udt)
            col_defs.append(sql.SQL('{} {}').format(sql.Identifier(name), sql.SQL(tsql)))
        if pk_cols:
            pk_idents = sql.SQL(', ').join(sql.Identifier(c) for c in pk_cols)
            col_defs.append(sql.SQL('PRIMARY KEY ({})').format(pk_idents))
        stmt = sql.SQL('CREATE TABLE public.{} ({})').format(
            sql.Identifier(table),
            sql.SQL(', ').join(col_defs),
        )
        dst_cur.execute(stmt)
    else:
        for name, dtype, c_len, n_prec, n_scale, udt, _nullable in cols:
            if name not in existing_cols:
                tsql = column_type_sql(dtype, c_len, n_prec, n_scale, udt)
                dst_cur.execute(
                    sql.SQL('ALTER TABLE public.{} ADD COLUMN {} {}').format(
                        sql.Identifier(table),
                        sql.Identifier(name),
                        sql.SQL(tsql),
                    )
                )


def get_backup_status():
    """Return Supabase backup configuration and last backup metadata (never exposes credentials)."""
    _local_url, supabase_url = _load_urls()
    if not supabase_url:
        return {
            'configured': False,
            'online': False,
            'lastBackupAt': None,
            'sourceDb': None,
            'tableCount': 0,
            'totalRows': 0,
            'message': 'SUPABASE_DATABASE_URL is not configured in full-stack/backend/.env',
        }
    try:
        with psycopg2.connect(supabase_url, connect_timeout=6) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT EXISTS (
                        SELECT 1 FROM information_schema.tables
                        WHERE table_schema = 'public' AND table_name = '_backup_meta'
                    )
                    """
                )
                has_meta = cur.fetchone()[0]
                if not has_meta:
                    return {
                        'configured': True,
                        'online': True,
                        'lastBackupAt': None,
                        'sourceDb': None,
                        'tableCount': 0,
                        'totalRows': 0,
                        'message': 'Connected to Supabase (no backup recorded yet).',
                    }
                cur.execute(
                    'SELECT last_backup_at, source_db, table_count, total_rows FROM public._backup_meta WHERE id = 1'
                )
                row = cur.fetchone()
                if not row:
                    return {
                        'configured': True,
                        'online': True,
                        'lastBackupAt': None,
                        'sourceDb': None,
                        'tableCount': 0,
                        'totalRows': 0,
                        'message': 'Connected to Supabase (no backup recorded yet).',
                    }
                return {
                    'configured': True,
                    'online': True,
                    'lastBackupAt': row[0].isoformat(),
                    'sourceDb': row[1],
                    'tableCount': row[2],
                    'totalRows': row[3],
                }
    except Exception as e:
        return {
            'configured': True,
            'online': False,
            'lastBackupAt': None,
            'sourceDb': None,
            'tableCount': 0,
            'totalRows': 0,
            'message': str(e),
        }


def run_backup(verbose=False):
    """Sync all local PostgreSQL public base tables to Supabase and enable RLS on every table."""
    local_url, supabase_url = _load_urls()
    if not local_url or not supabase_url:
        raise RuntimeError('Both DATABASE_URL and SUPABASE_DATABASE_URL must be set in full-stack/backend/.env')
    if 'sqlite' in local_url.lower():
        raise RuntimeError('DATABASE_URL is pointing to SQLite, expected local PostgreSQL.')

    now_utc = datetime.now(timezone.utc)
    if verbose:
        print('Connecting to local PostgreSQL and Supabase...')

    with psycopg2.connect(local_url, connect_timeout=10) as src_conn, \
         psycopg2.connect(supabase_url, connect_timeout=15) as dst_conn:
        src_cur = src_conn.cursor()
        dst_cur = dst_conn.cursor()

        tables = get_base_tables(src_cur)
        if verbose:
            print(f'Found {len(tables)} base tables in local public schema.')

        total_rows = 0
        mismatches = []

        for table in tables:
            cols = get_columns(src_cur, table)
            pk_cols = get_primary_key_cols(src_cur, table)
            col_names = [c[0] for c in cols]

            ensure_target_table(dst_cur, table, cols, pk_cols)

            select_sql = sql.SQL('SELECT {} FROM public.{}').format(
                sql.SQL(', ').join(sql.Identifier(c) for c in col_names),
                sql.Identifier(table),
            )
            src_cur.execute(select_sql)
            rows = src_cur.fetchall()

            dst_cur.execute(sql.SQL('TRUNCATE TABLE public.{} CASCADE').format(sql.Identifier(table)))
            if rows:
                insert_sql = sql.SQL('INSERT INTO public.{} ({}) VALUES %s').format(
                    sql.Identifier(table),
                    sql.SQL(', ').join(sql.Identifier(c) for c in col_names),
                )
                execute_values(dst_cur, insert_sql, rows, page_size=200)

            dst_cur.execute(sql.SQL('ALTER TABLE public.{} ENABLE ROW LEVEL SECURITY').format(sql.Identifier(table)))

            dst_cur.execute(sql.SQL('SELECT count(*) FROM public.{}').format(sql.Identifier(table)))
            dst_count = dst_cur.fetchone()[0]
            src_count = len(rows)
            total_rows += src_count

            status = 'OK' if src_count == dst_count else 'MISMATCH'
            if status != 'OK':
                mismatches.append((table, src_count, dst_count))
            if verbose:
                print(f'  [{status}] {table:<28} local={src_count:>4}  supabase={dst_count:>4}')

        dst_cur.execute(
            """
            CREATE TABLE IF NOT EXISTS public._backup_meta (
                id INTEGER PRIMARY KEY,
                last_backup_at TIMESTAMPTZ NOT NULL,
                source_db TEXT NOT NULL,
                table_count INTEGER NOT NULL,
                total_rows INTEGER NOT NULL
            )
            """
        )
        dst_cur.execute('ALTER TABLE public._backup_meta ENABLE ROW LEVEL SECURITY')
        dst_cur.execute(
            """
            INSERT INTO public._backup_meta (id, last_backup_at, source_db, table_count, total_rows)
            VALUES (1, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
                last_backup_at = EXCLUDED.last_backup_at,
                source_db = EXCLUDED.source_db,
                table_count = EXCLUDED.table_count,
                total_rows = EXCLUDED.total_rows
            """,
            (now_utc, 'ledger_reel_db', len(tables), total_rows),
        )

        if mismatches:
            dst_conn.rollback()
            raise RuntimeError(f'Row count mismatches detected; rolled back backup: {mismatches}')

        dst_conn.commit()
        return {
            'success': True,
            'lastBackupAt': now_utc.isoformat(),
            'sourceDb': 'ledger_reel_db',
            'tableCount': len(tables),
            'totalRows': total_rows,
        }


def main():
    try:
        res = run_backup(verbose=True)
        print(
            f"\nBACKUP COMPLETE: {res['tableCount']} tables, {res['totalRows']} rows synced to Supabase (RLS enabled on all tables)."
        )
    except Exception as e:
        print(f'\nERROR: {e}')
        sys.exit(1)


if __name__ == '__main__':
    main()
