import sys
import os
import csv
import json
from datetime import datetime
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent / 'backend'
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models.tracker import HollywoodMovie

app = create_app()

def parse_date(d_str):
    if not d_str or not str(d_str).strip():
        return None
    s = str(d_str).strip()
    # Try formats
    for fmt in (
        '%B %d, %Y %I:%M %p',
        '%B %d, %Y',
        '%b %d, %Y',
        '%Y-%m-%d',
        '%m/%d/%Y',
        '%d/%m/%Y',
        '%d-%m-%Y'
    ):
        try:
            return datetime.strptime(s, fmt).strftime('%Y-%m-%d')
        except ValueError:
            pass
    # If it contains month name and year
    return s[:10] if len(s) >= 10 else s

# Release years for the 26 movies
RELEASE_YEARS = {
    'Ready or Not': 2019,
    'The Bad Guys': 2022,
    'The Bad Guys 2': 2025,
    'The Devil Wears Prada': 2006,
    'F1': 2025,
    'Omniscient Reader': 2025,
    'Nosferatu': 2024,
    'Mickey 17': 2025,
    'Weapons': 2026,
    'Avatar: Aang, The Last Airbender (2026)': 2026,
    'Zootopia 2': 2025,
    'Ratatouille': 2007,
    'Project Hail Mary': 2026,
    'Fight Club': 1999,
    'Drop': 2025,
    'Obsession': 2024,
    'Mortal Kombat': 2021,
    'The Colony (2026)': 2026,
    'The Runner': 2025,
    'The Shadow Strays': 2024,
    'The End of Oak Street': 2025,
    'Supergirl': 2026,
    'Disclosure Day': 2025,
    'Super Mario Bros 1': 2023,
    'Super Mario Bros 2': 2026,
    'Apocalypse z the new world': 2024,
}

FRANCHISES = {
    'The Bad Guys': 'Bad Guys',
    'The Bad Guys 2': 'Bad Guys',
    'Super Mario Bros 1': 'Super Mario',
    'Super Mario Bros 2': 'Super Mario',
    'Supergirl': 'DC',
}

def import_hollywood_data():
    csv_path = Path(__file__).resolve().parent.parent / 'Hollywood movies.csv'
    if not csv_path.exists():
        csv_path = Path('D:/Projects/ledger-reel/full-stack/Hollywood movies.csv')
    if not csv_path.exists():
        print(f"Error: {csv_path} not found.")
        return

    with open(csv_path, mode='r', encoding='utf-8-sig') as f:
        rows = list(csv.DictReader(f))

    print(f"Loaded {len(rows)} rows from Hollywood movies.csv.")

    with app.app_context():
        # 1. Clear existing dummy rows in HollywoodMovie
        deleted_movies = HollywoodMovie.query.delete()
        db.session.commit()
        print(f"Cleared existing placeholder records in hollywood_movies: {deleted_movies} records deleted.")

        ts_items = []

        for idx, r in enumerate(rows, start=1):
            title = r['Title'].strip()
            raw_catalog = (r.get('Catalog') or '').strip()
            is_western_anim = (raw_catalog.lower() == 'western animation')

            completed_on = parse_date(r.get('Completed On'))
            added_on = parse_date(r.get('Added On')) or completed_on or '2026-10-23'
            started_on = parse_date(r.get('Started On'))

            lang = (r.get('Language') or 'English').strip()
            notes = (r.get('Notes') or '').strip()
            rel_year = RELEASE_YEARS.get(title, 2026)
            franchise = FRANCHISES.get(title, '')

            # Industry
            if is_western_anim:
                industry = 'Western Animation'
                catalog = 'western_anime'
                item_type = 'Western Animation'
            else:
                industry = 'Hollywood'
                catalog = 'hollywood'
                item_type = 'Movie'

            # ID scheme: HOLLYMOV01 to HOLLYMOV26
            item_id = f"HOLLYMOV{idx:02d}"

            movie_obj = HollywoodMovie(
                id=item_id,
                title=title,
                status='Completed',
                rating=8,
                release_year=rel_year,
                language=lang,
                industry=industry,
                availability='Available',
                rewatch_count=1,
                franchise=franchise,
                started_date=started_on or completed_on,
                completed_date=completed_on,
                added_date=added_on,
                notes=notes
            )
            db.session.add(movie_obj)

            ts_items.append({
                'id': 2000 + idx,
                'dbId': item_id,
                'title': title,
                'type': item_type,
                'catalog': catalog,
                'format': 'Movie',
                'region': 'Non-Indian',
                'industry': industry,
                'language': lang,
                'status': 'Completed',
                'releaseYear': rel_year,
                'releaseStatus': 'Released' if rel_year <= 2026 else 'Upcoming',
                'availability': 'Available',
                'epW': 1,
                'epT': 1,
                'rating': 8,
                'completedDate': completed_on,
                'startedDate': started_on or completed_on,
                'addedDate': added_on,
                'rewatchCount': 1,
                'franchise': franchise,
                'notes': notes,
                'seasons': []
            })

        db.session.commit()
        print(f"Successfully inserted {len(rows)} Hollywood/Non-Indian movies into PostgreSQL 'hollywood_movies' table!")

        # Output TS snippet for frontend synchronization
        out_json_path = Path(__file__).resolve().parent / 'hollywood_imported.json'
        with open(out_json_path, 'w', encoding='utf-8') as jf:
            json.dump(ts_items, jf, indent=2)
        print(f"Saved {len(ts_items)} items to {out_json_path}")

if __name__ == '__main__':
    import_hollywood_data()

