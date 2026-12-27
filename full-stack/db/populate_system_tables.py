import sys
import uuid
from pathlib import Path

backend_dir = Path(r'd:\Projects\ledger-reel\full-stack\backend')
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models.system import MasterDataItem, AppSetting

app = create_app()

with app.app_context():
    print('Creating Master Data and Settings tables in PostgreSQL...')
    db.create_all()

    # Clear existing to populate clean real data
    MasterDataItem.query.delete()
    AppSetting.query.delete()
    db.session.commit()

    # 1. Real Master Data from Excel 'Lists' & Tracker/Gaming models
    master_data_seed = {
        'ottServices': [
            'Netflix', 'AppleTV', 'Airtel Xstream', 'Prime Video', 'ETVwin',
            'Aha', 'Zee5', 'SonyLiv', 'Crunchyroll', 'JioHotstar', 'Sun NXT', 'Lionsgate Play'
        ],
        'billServices': [
            {'val': 'Jio', 'cat': 'Mobile'},
            {'val': 'Airtel', 'cat': 'Mobile'},
            {'val': 'ACTfibre', 'cat': 'Broadband'},
            {'val': 'Tata Sky', 'cat': 'DTH'}
        ],
        'billCategories': [
            'OTT', 'Utilities', 'Recharges', 'Mobile', 'Broadband', 'DTH'
        ],
        'trackerCatalogs': [
            'Hollywood Series',
            'Hollywood Movies',
            'Indian Movies',
            'Indian Series',
            'Anime Series',
            'Anime Movies'
        ],
        'types': [
            'Movie', 'Anime Movie', 'Indian Movie', 'OTT Original Movie',
            'Web Series', 'Anime Series', 'K-Drama', 'C-Drama', 'J-Drama',
            'Indian Series', 'OTT Original Series'
        ],
        'regions': [
            'Indian', 'Non-Indian'
        ],
        'industries': [
            'Tollywood', 'Bollywood', 'Kollywood', 'Mollywood', 'Sandalwood', 'Hollywood', 'Other'
        ],
        'languages': [
            'Telugu', 'Hindi', 'Tamil', 'Malayalam', 'Kannada', 'English', 'Japanese', 'Korean', 'Spanish'
        ],
        'gamePlatforms': [
            'PC', 'PS5', 'PS4', 'Xbox', 'Xbox Series X|S', 'Nintendo Switch', 'Mobile'
        ],
        'gameStores': [
            'Epic Games', 'PS Store', 'Steam', 'GOG', 'Microsoft Store', 'Nintendo eShop'
        ],
        'genres': [
            'Action', 'RPG', 'Sports', 'Strategy', 'Simulation', 'Adventure', 'Fighting', 'Puzzle', 'Horror'
        ]
    }

    total_md = 0
    for section, items in master_data_seed.items():
        for order, item in enumerate(items):
            val = item['val'] if isinstance(item, dict) else item
            cat = item.get('cat') if isinstance(item, dict) else None
            m = MasterDataItem(
                id=str(uuid.uuid4()),
                section=section,
                value=val,
                label=val,
                category=cat,
                sort_order=order,
                is_active=True
            )
            db.session.add(m)
            total_md += 1

    # 2. Real Settings from Excel 'Lists' Sheet (Cols 5 & 6) + App Preferences
    settings_seed = [
        ('due_soon_days_monthly_ott', '7', "Due soon' days - monthly OTT (from Excel Lists sheet)"),
        ('due_soon_days_yearly_ott', '30', "Due soon' days - yearly OTT (from Excel Lists sheet)"),
        ('due_soon_days_recharges', '7', "Due soon' days - recharges (from Excel Lists sheet)"),
        ('theme', 'dark', 'Active UI theme'),
        ('currency', 'INR', 'Display currency code'),
        ('dateFormat', 'DD/MM/YYYY', 'Active date display format'),
        ('itemsPerPage', '25', 'Default table pagination limit'),
        ('notif_enabled', 'true', 'Master notification toggle'),
        ('notif_bills', 'true', 'Price changes and bill due alerts'),
        ('notif_renewals', 'true', 'Upcoming renewal alerts'),
        ('notif_releases', 'true', 'Tracker and game release reminders'),
        ('notif_offers', 'false', 'Special subscription deals and bundles')
    ]

    for key, val, desc in settings_seed:
        db.session.add(AppSetting(key=key, value=val, description=desc))

    db.session.commit()
    print(f'Successfully populated {total_md} Master Data items and {len(settings_seed)} Settings records into PostgreSQL!')

