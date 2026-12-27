import os
import sys
from pathlib import Path

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent / 'backend'
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models import BillService, GameItem
from init_tracker_tables import migrate_and_seed_trackers

app = create_app()

def init():
    with app.app_context():
        db_uri = app.config['SQLALCHEMY_DATABASE_URI']
        print(f'Connecting to database: {db_uri}')
        db.create_all()
        print('All database tables created successfully via SQLAlchemy!')

        # Migrate and seed 6 dedicated tracker tables
        migrate_and_seed_trackers()

            # Seed Bills
            b1 = BillService(id='b1', name='Netflix', category='OTT', cost=649, cycle='Monthly', status='Active', next_renewal='2026-09-14')
            b2 = BillService(id='b2', name='Airtel Broadband', category='Utilities', cost=999, cycle='Monthly', status='Active', next_renewal='2026-09-20')
            b3 = BillService(id='b3', name='Prime Video', category='OTT', cost=299, cycle='Monthly', status='Active', next_renewal='2026-10-02')
            db.session.add_all([b1, b2, b3])

            # Seed Games
            g1 = GameItem(id='g1', title='Elden Ring', genre='RPG', platform='PC', status='Playing', hours_played=64)
            g2 = GameItem(id='g2', title='Hades II', genre='Action', platform='PC', status='Completed', hours_played=22)
            g3 = GameItem(id='g3', title="Baldur's Gate 3", genre='RPG', platform='PS5', status='Backlog', hours_played=0)
            db.session.add_all([g1, g2, g3])

            db.session.commit()
            print('Initial sample data seeded successfully!')
        else:
            print('Database already contains records. Skipping seed.')

if __name__ == '__main__':
    init()
