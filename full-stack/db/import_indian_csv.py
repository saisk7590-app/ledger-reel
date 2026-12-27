import sys
import os
import csv
import json
import uuid
from datetime import datetime
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent / 'backend'
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models.tracker import IndianMovie, IndianSeries

app = create_app()

def parse_date(d_str):
    if not d_str or not d_str.strip():
        return None
    d_str = d_str.strip()
    for fmt in ('%B %d, %Y', '%b %d, %Y', '%Y-%m-%d', '%m/%d/%Y', '%d-%m-%Y'):
        try:
            return datetime.strptime(d_str, fmt).strftime('%Y-%m-%d')
        except ValueError:
            pass
    return d_str

def classify_title(title, lang_col, notes_col):
    t_clean = title.strip()
    t_lower = t_clean.lower()
    l_clean = (lang_col or '').strip().lower()
    n_lower = (notes_col or '').strip().lower()

    if 'tamil' in l_clean or 'tamil' in n_lower:
        return 'Tamil', 'Kollywood'
    if 'malay' in l_clean or 'malay' in n_lower:
        return 'Malayalam', 'Mollywood'
    if 'hindi' in l_clean or 'hindi' in n_lower:
        return 'Hindi', 'Bollywood'
    if 'telugu' in l_clean or 'telugu' in n_lower:
        return 'Telugu', 'Tollywood'

    # Tamil list
    tamil_titles = {
        'theera kadhal', 'parasakthi', 'marakkuma nenjam', 'thaai kizhavi',
        'thalaivaa', 'minmini', 'bison', 'sathi leelavathi', 'aaromaley',
        'uyir (2026)', 'gatta kusthi 2', 'chinna chinna aasai', 'katalan',
        'anbe diana', 'arulvaan', 'varavu', 'magudam', 'thudakkam',
        'iruttarai', 'irumudi', '#love', 'sardar 2', 'enna vilai (2026)',
        'lenin pandiyan (2026)', 'meesaya murukku 2 (2026)',
        'sattamum needhiyum - season 2'
    }
    if t_lower in tamil_titles:
        return 'Tamil', 'Kollywood'

    # Malayalam list
    malayalam_titles = {
        'adigos amigo', 'vaazha', 'idi mazha kaattu', 'bethlehem kudumba unit',
        'romanchakam', 'pradhama drishtiya kuttakkar',
        'oru anveshanathinte thudakkam - movie (2024)',
        'adinasham vellapokkam', 'avaraachan & sons'
    }
    if t_lower in malayalam_titles:
        return 'Malayalam', 'Mollywood'

    # Hindi list
    hindi_titles = {
        'scam 1992', 'the kerala story', 'maine pyaar kiya',
        'operation safed sagar', 'scam 2003', 'bharat bhhagya viddhaata',
        'vivaah', 'lust stories 3', 'panchanama', 'ameer log',
        'chaar yaar - series'
    }
    if t_lower in hindi_titles:
        return 'Hindi', 'Bollywood'

    # Default to Telugu / Tollywood
    return 'Telugu', 'Tollywood'

def import_indian_data():
    csv_path = Path('d:/Projects/ledger-reel/Inidamn movies and series.csv')
    if not csv_path.exists():
        csv_path = Path(__file__).resolve().parent.parent.parent / 'Inidamn movies and series.csv'
    if not csv_path.exists():
        print(f"Error: {csv_path} not found.")
        return

    with open(csv_path, mode='r', encoding='utf-8-sig') as f:
        rows = list(csv.DictReader(f))

    print(f"Loaded {len(rows)} rows from CSV.")

    with app.app_context():
        # 1. Clear existing rows in IndianMovie and IndianSeries
        deleted_movies = IndianMovie.query.delete()
        deleted_series = IndianSeries.query.delete()
        db.session.commit()
        print(f"Cleared existing placeholder Indian records: {deleted_movies} movies, {deleted_series} series.")

        ts_items = []
        movie_count = 0
        series_count = 0

        for idx, r in enumerate(rows, start=1):
            title = r['Title'].strip()
            raw_type = (r.get('Type') or '').strip().lower()
            is_series = (raw_type == 'series')

            added_on = parse_date(r.get('Added On'))
            started_on = parse_date(r.get('Started On'))
            completed_on = parse_date(r.get('Completed On'))

            csv_status = (r.get('Status') or '').strip()
            if csv_status == 'Completed' or completed_on:
                status = 'Completed'
            elif csv_status == 'Watchlist':
                status = 'Want to Watch'
            elif started_on:
                status = 'Watching'
            else:
                status = 'Want to Watch'

            language, industry = classify_title(title, r.get('Language'), r.get('Notes'))

            # ID scheme: deterministic 1001 + idx
            item_id = str(1000 + idx)
            num_id = 1000 + idx

            if is_series:
                series_count += 1
                episodes_watched = 8 if status == 'Completed' else 0
                episodes_total = 8
                seasons = []
                if status == 'Completed':
                    seasons = [{
                        'season': 'Season 1',
                        'from': started_on or added_on,
                        'to': completed_on
                    }]

                series_obj = IndianSeries(
                    id=item_id,
                    title=title,
                    status=status,
                    rating=9 if status == 'Completed' else None,
                    release_year=2026,
                    language=language,
                    industry=industry,
                    episodes_watched=episodes_watched,
                    episodes_total=episodes_total,
                    current_season='Season 1',
                    total_seasons=1,
                    seasons_json=json.dumps(seasons) if seasons else None,
                    availability='Available',
                    rewatch_count=0,
                    franchise='',
                    started_date=started_on,
                    completed_date=completed_on,
                    added_date=added_on
                )
                db.session.add(series_obj)

                ts_items.append({
                    'id': num_id,
                    'title': title,
                    'type': 'Indian Series',
                    'catalog': 'indian',
                    'format': 'Series',
                    'region': 'Indian',
                    'industry': industry,
                    'language': language,
                    'status': status,
                    'releaseStatus': 'Released',
                    'availability': 'Available',
                    'epW': episodes_watched,
                    'epT': episodes_total,
                    'rating': 9 if status == 'Completed' else 0,
                    'completedDate': completed_on,
                    'startedDate': started_on,
                    'addedDate': added_on or '2026-04-01',
                    'releaseYear': 2026,
                    'rewatchCount': 0,
                    'seasons': seasons
                })
            else:
                movie_count += 1
                movie_obj = IndianMovie(
                    id=item_id,
                    title=title,
                    status=status,
                    rating=8 if status == 'Completed' else None,
                    release_year=2026,
                    language=language,
                    industry=industry,
                    availability='Available',
                    rewatch_count=1 if status == 'Completed' else 0,
                    franchise='',
                    started_date=started_on,
                    completed_date=completed_on,
                    added_date=added_on
                )
                db.session.add(movie_obj)

                ts_items.append({
                    'id': num_id,
                    'title': title,
                    'type': 'Indian Movie',
                    'catalog': 'indian',
                    'format': 'Movie',
                    'region': 'Indian',
                    'industry': industry,
                    'language': language,
                    'status': status,
                    'releaseStatus': 'Released',
                    'availability': 'Available',
                    'epW': 1 if status == 'Completed' else 0,
                    'epT': 1,
                    'rating': 8 if status == 'Completed' else 0,
                    'completedDate': completed_on,
                    'startedDate': started_on,
                    'addedDate': added_on or '2026-04-01',
                    'releaseYear': 2026,
                    'rewatchCount': 1 if status == 'Completed' else 0,
                    'seasons': []
                })

        db.session.commit()
        print(f"Successfully inserted into PostgreSQL:")
        print(f" - {IndianMovie.query.count()} rows in 'indian_movies'")
        print(f" - {IndianSeries.query.count()} rows in 'indian_series'")

        # Save JSON output for frontend store
        json_out_path = Path(__file__).resolve().parent / 'indian_tracker_seed.json'
        with open(json_out_path, 'w', encoding='utf-8') as out_f:
            json.dump(ts_items, out_f, indent=2)
        print(f"Exported {len(ts_items)} items to {json_out_path}")

if __name__ == '__main__':
    import_indian_data()
