import sys, os
sys.path.insert(0, os.path.abspath('.'))
from app import create_app, db
from app.models.bill import BillReminder
from app.models.game import GameReminder

app = create_app()
with app.app_context():
    if BillReminder.query.count() == 0:
        rem1 = BillReminder(
            id='br_airtel_offer',
            title='Check Airtel renewal offer',
            date='2026-09-18',
            notes='They usually run a discount before renewal',
            is_completed=False
        )
        rem2 = BillReminder(
            id='br_actfibre_q4',
            title='ACTfibre Q4 Quarterly Renewal (₹3,600)',
            date='2026-11-28',
            notes='Advance renewal check to prevent internet downtime',
            is_completed=False
        )
        db.session.add_all([rem1, rem2])
        print("Seeded 2 bill reminders.")

    if GameReminder.query.count() == 0:
        grem1 = GameReminder(
            id='gr_steam_sale',
            title='Steam Autumn Sale usually starts',
            date='2026-11-25',
            notes='Check wishlist prices for radar titles',
            is_completed=False
        )
        grem2 = GameReminder(
            id='gr_gta_vi_showcase',
            title='GTA VI Next Trailer / Pre-Order Window',
            date='2026-12-15',
            notes='Anticipated Rockstar marketing beats for 2027 release',
            is_completed=False
        )
        db.session.add_all([grem1, grem2])
        print("Seeded 2 game reminders.")

    db.session.commit()
    print("Commit complete.")
