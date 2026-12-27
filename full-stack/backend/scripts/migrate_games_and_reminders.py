import sys, os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + '/..'))
from app import create_app, db
from app.models.bill import BillReminder
from app.models.game import GameItem, GamePurchase, GamePlayLog, GameReminder

app = create_app()
with app.app_context():
    # 1. Create tables if not exist
    db.create_all()
    print('DB tables created successfully.')

    # 2. Add or update Marvel's Spider-Man 2
    spidey = GameItem.query.filter_by(title="Marvel's Spider-Man 2").first()
    if not spidey:
        spidey = GameItem(
            id='g_spiderman2',
            title="Marvel's Spider-Man 2",
            platform='PC',
            genre='Action Adventure',
            status='Backlog',
            is_owned=True,
            is_radar=False,
            hours_played=0,
            price=3215.33,
            store='Epic Games',
            purchase_date='2026-05-28',
            notes='Epic games sale (from Bills Excel Gaming_Records)'
        )
        db.session.add(spidey)
    else:
        spidey.is_owned = True
        spidey.is_radar = False
        spidey.status = 'Backlog'
        spidey.price = 3215.33
        spidey.store = 'Epic Games'
        spidey.purchase_date = '2026-05-28'
        spidey.notes = 'Epic games sale'

    # 3. Move all other games to Radar
    other_games = GameItem.query.filter(GameItem.title != "Marvel's Spider-Man 2").all()
    for g in other_games:
        g.is_owned = False
        g.is_radar = True
        g.status = 'Radar'
        g.hours_played = 0
        if not g.target_price or g.target_price == 0:
            g.target_price = g.price or 2999
        if not g.release_window:
            g.release_window = 'Wait for Sale'
        if not g.discovered_year:
            g.discovered_year = 2026

    # 4. Purchases: Keep only Spider-Man 2
    GamePurchase.query.delete()
    spidey_purchase = GamePurchase(
        id='p_spiderman2',
        game_title="Marvel's Spider-Man 2",
        platform='PC',
        store='Epic Games',
        price=3215.33,
        date='2026-05-28'
    )
    db.session.add(spidey_purchase)

    # 5. Play logs: clean dummy logs
    GamePlayLog.query.delete()

    db.session.commit()
    print('Game collection migrated successfully!')
    print('Owned Games:', [(g.id, g.title) for g in GameItem.query.filter_by(is_owned=True).all()])
    print('Radar Games count:', len(GameItem.query.filter_by(is_radar=True).all()))
    print('Purchases:', [(p.id, p.game_title, p.price) for p in GamePurchase.query.all()])
