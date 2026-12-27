import sys, os
sys.path.insert(0, os.path.abspath('.'))
from app import create_app, db
from sqlalchemy import text

app = create_app()
with app.app_context():
    tables = [
        'bill_services', 'bill_logs', 'bill_reminders',
        'game_items', 'game_purchases', 'game_play_logs', 'game_reminders',
        'hollywood_movies', 'hollywood_series', 'indian_movies', 'indian_series',
        'anime_series', 'anime_movies', 'western_anime',
        'monthly_spending_summary', 'yearly_spending_summary', 'service_comparisons',
        'master_data', 'app_settings'
    ]
    for t in tables:
        cnt = db.session.execute(text(f"SELECT COUNT(*) FROM {t}")).scalar()
        print(f"{t}: {cnt}")
