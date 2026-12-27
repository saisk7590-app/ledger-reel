import sys
import uuid
import json
from pathlib import Path

# Add backend directory to path
backend_dir = Path(__file__).resolve().parent.parent / 'backend'
sys.path.insert(0, str(backend_dir))

from app import create_app, db
from app.models.tracker import (
    HollywoodSeries,
    HollywoodMovie,
    IndianMovie,
    IndianSeries,
    AnimeSeries,
    AnimeMovie,
)
from app.models.system import MasterDataItem

app = create_app()

def migrate_and_seed_trackers():
    with app.app_context():
        print('Connecting to database:', app.config['SQLALCHEMY_DATABASE_URI'])

        # 1. Remove old unused tracker tables if present
        with db.engine.connect() as conn:
            conn.execute(db.text("DROP TABLE IF EXISTS tracker_seasons CASCADE;"))
            conn.execute(db.text("DROP TABLE IF EXISTS tracker_items CASCADE;"))
            conn.commit()
            print('Cleaned up old unused tracker tables (tracker_seasons, tracker_items).')

        # 2. Create the 6 new dedicated tables
        db.create_all()
        print('Created 6 new dedicated tracker tables:')
        print(' - hollywood_series')
        print(' - hollywood_movies')
        print(' - indian_movies')
        print(' - indian_series')
        print(' - anime_series')
        print(' - anime_movies')

        # Clear any existing rows to reseed cleanly
        HollywoodSeries.query.delete()
        HollywoodMovie.query.delete()
        IndianMovie.query.delete()
        IndianSeries.query.delete()
        AnimeSeries.query.delete()
        AnimeMovie.query.delete()
        db.session.commit()

        # 3. Seed Indian Movies
        indian_movies_data = [
            {'title': 'RRR', 'industry': 'Tollywood', 'language': 'Telugu', 'status': 'Completed', 'rating': 9, 'release_year': 2022, 'completed_date': '2022-04-10', 'rewatch_count': 2, 'franchise': ''},
            {'title': 'Salaar', 'industry': 'Tollywood', 'language': 'Telugu', 'status': 'Watching', 'rating': 8, 'release_year': 2023, 'started_date': '2023-12-25', 'rewatch_count': 0, 'franchise': ''},
            {'title': 'Kaithi', 'industry': 'Kollywood', 'language': 'Tamil', 'status': 'Completed', 'rating': 9, 'release_year': 2019, 'completed_date': '2019-11-05', 'rewatch_count': 1, 'franchise': 'LCU'},
            {'title': 'Vikram', 'industry': 'Kollywood', 'language': 'Tamil', 'status': 'Completed', 'rating': 10, 'release_year': 2022, 'completed_date': '2022-06-20', 'rewatch_count': 1, 'franchise': 'LCU'},
            {'title': 'Leo', 'industry': 'Kollywood', 'language': 'Tamil', 'status': 'Completed', 'rating': 8, 'release_year': 2023, 'completed_date': '2023-11-10', 'rewatch_count': 1, 'franchise': 'LCU'},
            {'title': 'Kalki 2898 AD', 'industry': 'Tollywood', 'language': 'Telugu', 'status': 'Completed', 'rating': 9, 'release_year': 2024, 'completed_date': '2024-07-15', 'rewatch_count': 1, 'franchise': ''},
            {'title': 'Pushpa: The Rise', 'industry': 'Tollywood', 'language': 'Telugu', 'status': 'Completed', 'rating': 9, 'release_year': 2021, 'completed_date': '2022-01-08', 'rewatch_count': 2, 'franchise': ''},
            {'title': 'Jawan', 'industry': 'Bollywood', 'language': 'Hindi', 'status': 'Completed', 'rating': 8, 'release_year': 2023, 'completed_date': '2023-09-15', 'rewatch_count': 1, 'franchise': ''},
        ]
        for m in indian_movies_data:
            db.session.add(IndianMovie(id=str(uuid.uuid4()), **m))

        # 4. Seed Indian Series
        indian_series_data = [
            {'title': 'Sacred Games', 'industry': 'Bollywood', 'language': 'Hindi', 'status': 'Completed', 'rating': 9, 'release_year': 2018, 'episodes_watched': 16, 'episodes_total': 16, 'total_seasons': 2, 'completed_date': '2019-09-01', 'seasons_json': json.dumps([{'season': 'Season 1', 'from': '2018-07-06', 'to': '2018-07-10'}, {'season': 'Season 2', 'from': '2019-08-15', 'to': '2019-08-20'}])},
            {'title': 'Mirzapur', 'industry': 'Bollywood', 'language': 'Hindi', 'status': 'Completed', 'rating': 9, 'release_year': 2018, 'episodes_watched': 29, 'episodes_total': 29, 'total_seasons': 3, 'completed_date': '2024-07-12', 'seasons_json': json.dumps([{'season': 'Season 1', 'from': '2018-11-16', 'to': '2018-11-20'}, {'season': 'Season 2', 'from': '2020-10-23', 'to': '2020-10-28'}, {'season': 'Season 3', 'from': '2024-07-05', 'to': '2024-07-12'}])},
            {'title': 'The Family Man', 'industry': 'Bollywood', 'language': 'Hindi', 'status': 'Completed', 'rating': 10, 'release_year': 2019, 'episodes_watched': 19, 'episodes_total': 19, 'total_seasons': 2, 'completed_date': '2021-06-10', 'seasons_json': json.dumps([{'season': 'Season 1', 'from': '2019-09-20', 'to': '2019-09-25'}, {'season': 'Season 2', 'from': '2021-06-04', 'to': '2021-06-10'}])},
            {'title': 'Panchayat', 'industry': 'Bollywood', 'language': 'Hindi', 'status': 'Completed', 'rating': 9, 'release_year': 2020, 'episodes_watched': 24, 'episodes_total': 24, 'total_seasons': 3, 'completed_date': '2024-05-30', 'seasons_json': json.dumps([{'season': 'Season 1', 'from': '2020-04-03', 'to': '2020-04-05'}, {'season': 'Season 2', 'from': '2022-05-20', 'to': '2022-05-23'}, {'season': 'Season 3', 'from': '2024-05-28', 'to': '2024-05-30'}])},
            {'title': 'Paatal Lok', 'industry': 'Bollywood', 'language': 'Hindi', 'status': 'Completed', 'rating': 9, 'release_year': 2020, 'episodes_watched': 9, 'episodes_total': 9, 'total_seasons': 1, 'completed_date': '2020-05-22'},
        ]
        for s in indian_series_data:
            db.session.add(IndianSeries(id=str(uuid.uuid4()), **s))

        # 5. Seed Hollywood Movies
        hollywood_movies_data = [
            {'title': 'Oppenheimer', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 10, 'release_year': 2023, 'completed_date': '2023-08-10', 'rewatch_count': 1, 'franchise': ''},
            {'title': 'The Batman', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 9, 'release_year': 2022, 'completed_date': '2022-03-20', 'rewatch_count': 2, 'franchise': 'DC'},
            {'title': 'Dune: Part Two', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 10, 'release_year': 2024, 'completed_date': '2024-03-15', 'rewatch_count': 1, 'franchise': ''},
            {'title': 'Avengers: Endgame', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 10, 'release_year': 2019, 'completed_date': '2019-05-02', 'rewatch_count': 3, 'franchise': 'MCU'},
            {'title': 'Interstellar', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 10, 'release_year': 2014, 'completed_date': '2015-01-10', 'rewatch_count': 4, 'franchise': ''},
            {'title': 'Inception', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 10, 'release_year': 2010, 'completed_date': '2011-02-14', 'rewatch_count': 3, 'franchise': ''},
        ]
        for m in hollywood_movies_data:
            db.session.add(HollywoodMovie(id=str(uuid.uuid4()), **m))

        # 6. Seed Hollywood Series
        hollywood_series_data = [
            {'title': 'Money Heist', 'industry': 'Other', 'language': 'Spanish', 'status': 'Completed', 'rating': 9, 'release_year': 2017, 'episodes_watched': 41, 'episodes_total': 41, 'total_seasons': 5, 'completed_date': '2021-12-05', 'seasons_json': json.dumps([{'season': 'Part 1', 'from': '2018-01-10', 'to': '2018-01-15'}, {'season': 'Part 2', 'from': '2018-04-10', 'to': '2018-04-15'}])},
            {'title': 'Breaking Bad', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 10, 'release_year': 2008, 'episodes_watched': 62, 'episodes_total': 62, 'total_seasons': 5, 'completed_date': '2020-04-18'},
            {'title': 'Stranger Things', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 9, 'release_year': 2016, 'episodes_watched': 34, 'episodes_total': 34, 'total_seasons': 4, 'completed_date': '2022-07-08'},
            {'title': 'Game of Thrones', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 9, 'release_year': 2011, 'episodes_watched': 73, 'episodes_total': 73, 'total_seasons': 8, 'completed_date': '2019-05-25'},
            {'title': 'Succession', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 10, 'release_year': 2018, 'episodes_watched': 39, 'episodes_total': 39, 'total_seasons': 4, 'completed_date': '2023-06-02'},
            {'title': 'The Last of Us', 'industry': 'Hollywood', 'language': 'English', 'status': 'Completed', 'rating': 9, 'release_year': 2023, 'episodes_watched': 9, 'episodes_total': 9, 'total_seasons': 1, 'completed_date': '2023-03-14'},
        ]
        for s in hollywood_series_data:
            db.session.add(HollywoodSeries(id=str(uuid.uuid4()), **s))

        # 7. Seed Anime Movies
        anime_movies_data = [
            {'title': 'Demon Slayer: Mugen Train', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 9, 'release_year': 2020, 'completed_date': '2021-05-12', 'rewatch_count': 1, 'franchise': 'DEMON_SLAYER'},
            {'title': 'Your Name', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 10, 'release_year': 2016, 'completed_date': '2017-08-20', 'rewatch_count': 2, 'franchise': ''},
            {'title': 'Suzume', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 9, 'release_year': 2022, 'completed_date': '2023-05-10', 'rewatch_count': 1, 'franchise': ''},
            {'title': 'Spirited Away', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 10, 'release_year': 2001, 'completed_date': '2018-09-12', 'rewatch_count': 2, 'franchise': ''},
            {'title': 'Jujutsu Kaisen 0', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 9, 'release_year': 2021, 'completed_date': '2022-09-22', 'rewatch_count': 1, 'franchise': ''},
        ]
        for m in anime_movies_data:
            db.session.add(AnimeMovie(id=str(uuid.uuid4()), **m))

        # 8. Seed Anime Series
        anime_series_data = [
            {'title': 'Demon Slayer: Kimetsu no Yaiba', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 9, 'release_year': 2019, 'episodes_watched': 55, 'episodes_total': 55, 'total_seasons': 4, 'completed_date': '2024-07-02', 'franchise': 'DEMON_SLAYER'},
            {'title': 'Attack on Titan', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 10, 'release_year': 2013, 'episodes_watched': 89, 'episodes_total': 89, 'total_seasons': 4, 'completed_date': '2023-11-10'},
            {'title': 'Jujutsu Kaisen', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 9, 'release_year': 2020, 'episodes_watched': 47, 'episodes_total': 47, 'total_seasons': 2, 'completed_date': '2024-01-05'},
            {'title': 'One Piece', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Watching', 'rating': 10, 'release_year': 1999, 'episodes_watched': 1100, 'episodes_total': 1120, 'total_seasons': 21, 'started_date': '2020-03-01'},
            {'title': 'Death Note', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 10, 'release_year': 2006, 'episodes_watched': 37, 'episodes_total': 37, 'total_seasons': 1, 'completed_date': '2016-04-15'},
            {'title': 'Solo Leveling', 'industry': 'Anime', 'language': 'Japanese', 'status': 'Completed', 'rating': 9, 'release_year': 2024, 'episodes_watched': 12, 'episodes_total': 12, 'total_seasons': 1, 'completed_date': '2024-03-31'},
        ]
        for s in anime_series_data:
            db.session.add(AnimeSeries(id=str(uuid.uuid4()), **s))

        # 9. Update Master Data table with the 6 tracker categories
        MasterDataItem.query.filter_by(section='trackerCatalogs').delete()
        catalogs = [
            'Hollywood Series',
            'Hollywood Movies',
            'Indian Movies',
            'Indian Series',
            'Anime Series',
            'Anime Movies'
        ]
        for idx, cat in enumerate(catalogs):
            db.session.add(MasterDataItem(
                id=str(uuid.uuid4()),
                section='trackerCatalogs',
                value=cat,
                label=cat,
                sort_order=idx,
                is_active=True
            ))

        db.session.commit()
        print('Successfully populated all 6 dedicated tracker tables and updated master_data in PostgreSQL!')
        print(f" - Hollywood Series: {HollywoodSeries.query.count()} rows")
        print(f" - Hollywood Movies: {HollywoodMovie.query.count()} rows")
        print(f" - Indian Movies:    {IndianMovie.query.count()} rows")
        print(f" - Indian Series:    {IndianSeries.query.count()} rows")
        print(f" - Anime Series:     {AnimeSeries.query.count()} rows")
        print(f" - Anime Movies:     {AnimeMovie.query.count()} rows")

if __name__ == '__main__':
    migrate_and_seed_trackers()

