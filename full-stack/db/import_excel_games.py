import sys, datetime
from pathlib import Path

backend_dir = Path(r'd:\Projects\ledger-reel\full-stack\backend')
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models.game import GameItem, GamePurchase, GamePlayLog
import openpyxl

excel_path = r'D:\Projects\ledger-reel\Bills_and_Entertainment_Tracker.xlsx'
wb = openpyxl.load_workbook(excel_path, data_only=True)
s_gaming = wb['Gaming_Records']

app = create_app()

with app.app_context():
    print('Connecting to database:', app.config['SQLALCHEMY_DATABASE_URI'])

    # Clear existing game data to populate with real Excel records
    GamePlayLog.query.delete()
    GamePurchase.query.delete()
    GameItem.query.delete()
    db.session.commit()
    print('Cleared existing dummy games, purchases, and play logs.')

    games_added = 0
    purchases_added = 0

    for r in range(5, s_gaming.max_row + 1):
        name = s_gaming.cell(row=r, column=2).value
        if not name or not str(name).strip():
            continue

        pdate = s_gaming.cell(row=r, column=1).value
        edition = s_gaming.cell(row=r, column=3).value
        platform = s_gaming.cell(row=r, column=4).value or 'PC'
        store = s_gaming.cell(row=r, column=5).value or 'Digital'
        price = s_gaming.cell(row=r, column=6).value or 0
        method = s_gaming.cell(row=r, column=7).value or 'UPI'
        status = s_gaming.cell(row=r, column=8).value or 'Backlog'
        notes = s_gaming.cell(row=r, column=10).value or ''

        date_str = pdate.strftime('%Y-%m-%d') if isinstance(pdate, datetime.datetime) else str(pdate or '2026-05-28')

        game_title = str(name).strip()
        status_clean = str(status).strip()
        if status_clean not in ['Wishlist', 'Backlog', 'Playing', 'Completed', 'Dropped']:
            status_clean = 'Backlog'

        price_val = float(price) if price else 0.0

        # Create GameItem
        game_item = GameItem(
            id=f'game_{games_added + 1}',
            title=game_title,
            genre='Action / Adventure',
            platform=str(platform).strip(),
            status=status_clean,
            hours_played=0,
            started_date=date_str if status_clean == 'Playing' else None,
            completed_date=None
        )
        db.session.add(game_item)
        games_added += 1

        # Create GamePurchase
        if price_val > 0 or status_clean != 'Wishlist':
            purchase = GamePurchase(
                id=f'purch_{purchases_added + 1}',
                game_title=game_title,
                platform=str(platform).strip(),
                store=str(store).strip(),
                price=price_val,
                date=date_str
            )
            db.session.add(purchase)
            purchases_added += 1

        # If playing, add play log
        if status_clean == 'Playing':
            play_log = GamePlayLog(
                id=f'play_{games_added}',
                game_title=game_title,
                started=date_str,
                completed=None,
                hours=0,
                status='Playing'
            )
            db.session.add(play_log)

    db.session.commit()
    print(f'Successfully imported {games_added} games and {purchases_added} purchases from Excel into PostgreSQL!')

