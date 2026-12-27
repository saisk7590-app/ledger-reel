import uuid
import json
from datetime import datetime
from app import db

class HollywoodSeries(db.Model):
    __tablename__ = 'hollywood_series'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Want to Watch')
    rating = db.Column(db.Integer, nullable=True)
    release_year = db.Column(db.Integer, nullable=True)
    language = db.Column(db.String(64), default='English')
    industry = db.Column(db.String(64), default='Hollywood')
    episodes_watched = db.Column(db.Integer, default=0)
    episodes_total = db.Column(db.Integer, default=0)
    current_season = db.Column(db.String(64), nullable=True)
    total_seasons = db.Column(db.Integer, default=1)
    seasons_json = db.Column(db.Text, nullable=True)
    availability = db.Column(db.String(64), default='Available')
    rewatch_count = db.Column(db.Integer, default=0)
    franchise = db.Column(db.String(128), nullable=True)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    added_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        seasons = []
        if self.seasons_json:
            try:
                seasons = json.loads(self.seasons_json)
            except Exception:
                pass
        return {
            'id': self.id,
            'title': self.title,
            'type': 'Web Series',
            'catalog': 'hollywood',
            'format': 'Series',
            'region': 'Non-Indian',
            'status': self.status,
            'rating': self.rating,
            'releaseYear': self.release_year or 0,
            'releaseStatus': 'Released' if (self.release_year or 2026) <= 2026 else 'Upcoming',
            'industry': self.industry or 'Hollywood',
            'language': self.language or 'English',
            'availability': self.availability or 'Available',
            'rewatchCount': self.rewatch_count or 0,
            'franchise': self.franchise or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'addedDate': self.added_date or '',
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'epW': self.episodes_watched or 0,
            'epT': self.episodes_total or 0,
            'totalSeasons': self.total_seasons or 1,
            'seasons': seasons,
            'notes': self.notes or ''
        }

class HollywoodMovie(db.Model):
    __tablename__ = 'hollywood_movies'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Want to Watch')
    rating = db.Column(db.Integer, nullable=True)
    release_year = db.Column(db.Integer, nullable=True)
    language = db.Column(db.String(64), default='English')
    industry = db.Column(db.String(64), default='Hollywood')
    availability = db.Column(db.String(64), default='Available')
    rewatch_count = db.Column(db.Integer, default=0)
    franchise = db.Column(db.String(128), nullable=True)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    added_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        is_western = (self.industry or '').strip() == 'Western Animation'
        return {
            'id': self.id,
            'title': self.title,
            'type': 'Western Animation' if is_western else 'Movie',
            'catalog': 'western_anime' if is_western else 'hollywood',
            'format': 'Movie',
            'region': 'Non-Indian',
            'status': self.status,
            'rating': self.rating,
            'releaseYear': self.release_year or 0,
            'releaseStatus': 'Released' if (self.release_year or 2026) <= 2026 else 'Upcoming',
            'industry': self.industry or 'Hollywood',
            'language': self.language or 'English',
            'availability': self.availability or 'Available',
            'rewatchCount': self.rewatch_count or 0,
            'franchise': self.franchise or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'addedDate': self.added_date or '',
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'epW': 1 if self.status == 'Completed' else 0,
            'epT': 1,
            'seasons': [],
            'notes': self.notes or ''
        }

class IndianMovie(db.Model):
    __tablename__ = 'indian_movies'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Want to Watch')
    rating = db.Column(db.Integer, nullable=True)
    release_year = db.Column(db.Integer, nullable=True)
    language = db.Column(db.String(64), default='Telugu')
    industry = db.Column(db.String(64), default='Tollywood')
    availability = db.Column(db.String(64), default='Available')
    rewatch_count = db.Column(db.Integer, default=0)
    franchise = db.Column(db.String(128), nullable=True)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    added_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'type': 'Indian Movie',
            'catalog': 'indian',
            'format': 'Movie',
            'region': 'Indian',
            'status': self.status,
            'rating': self.rating,
            'releaseYear': self.release_year or 0,
            'releaseStatus': 'Released' if (self.release_year or 2026) <= 2026 else 'Upcoming',
            'industry': self.industry or 'Tollywood',
            'language': self.language or 'Telugu',
            'availability': self.availability or 'Available',
            'rewatchCount': self.rewatch_count or 0,
            'franchise': self.franchise or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'addedDate': self.added_date or '',
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'epW': 1 if self.status == 'Completed' else 0,
            'epT': 1,
            'seasons': [],
            'notes': self.notes or ''
        }

class IndianSeries(db.Model):
    __tablename__ = 'indian_series'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Want to Watch')
    rating = db.Column(db.Integer, nullable=True)
    release_year = db.Column(db.Integer, nullable=True)
    language = db.Column(db.String(64), default='Hindi')
    industry = db.Column(db.String(64), default='Bollywood')
    episodes_watched = db.Column(db.Integer, default=0)
    episodes_total = db.Column(db.Integer, default=0)
    current_season = db.Column(db.String(64), nullable=True)
    total_seasons = db.Column(db.Integer, default=1)
    seasons_json = db.Column(db.Text, nullable=True)
    availability = db.Column(db.String(64), default='Available')
    rewatch_count = db.Column(db.Integer, default=0)
    franchise = db.Column(db.String(128), nullable=True)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    added_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        seasons = []
        if self.seasons_json:
            try:
                seasons = json.loads(self.seasons_json)
            except Exception:
                pass
        return {
            'id': self.id,
            'title': self.title,
            'type': 'Indian Series',
            'catalog': 'indian',
            'format': 'Series',
            'region': 'Indian',
            'status': self.status,
            'rating': self.rating,
            'releaseYear': self.release_year or 0,
            'releaseStatus': 'Released' if (self.release_year or 2026) <= 2026 else 'Upcoming',
            'industry': self.industry or 'Bollywood',
            'language': self.language or 'Hindi',
            'availability': self.availability or 'Available',
            'rewatchCount': self.rewatch_count or 0,
            'franchise': self.franchise or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'addedDate': self.added_date or '',
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'epW': self.episodes_watched or 0,
            'epT': self.episodes_total or 0,
            'totalSeasons': self.total_seasons or 1,
            'seasons': seasons,
            'notes': self.notes or ''
        }

class WesternAnime(db.Model):
    __tablename__ = 'western_anime'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Want to Watch')
    rating = db.Column(db.Integer, nullable=True)
    release_year = db.Column(db.Integer, nullable=True)
    language = db.Column(db.String(64), default='English')
    industry = db.Column(db.String(64), default='Western Animation')
    format = db.Column(db.String(32), default='Series')
    episodes_watched = db.Column(db.Integer, default=0)
    episodes_total = db.Column(db.Integer, default=0)
    current_season = db.Column(db.String(64), nullable=True)
    total_seasons = db.Column(db.Integer, default=1)
    seasons_json = db.Column(db.Text, nullable=True)
    availability = db.Column(db.String(64), default='Available')
    rewatch_count = db.Column(db.Integer, default=0)
    franchise = db.Column(db.String(128), nullable=True)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    added_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    progress = db.Column(db.String(64), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        seasons = []
        if self.seasons_json:
            try:
                seasons = json.loads(self.seasons_json)
            except Exception:
                pass
        return {
            'id': self.id,
            'title': self.title,
            'type': 'Western Animation' if (self.format or 'Series') == 'Series' else 'Western Anime Movie',
            'catalog': 'western_anime',
            'format': self.format or 'Series',
            'region': 'Non-Indian',
            'status': self.status,
            'rating': self.rating,
            'releaseYear': self.release_year or 0,
            'releaseStatus': 'Released' if (self.release_year or 2026) <= 2026 else 'Upcoming',
            'industry': self.industry or 'Western Animation',
            'language': self.language or 'English',
            'availability': self.availability or 'Available',
            'rewatchCount': self.rewatch_count or 0,
            'franchise': self.franchise or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'addedDate': self.added_date or '',
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'epW': self.episodes_watched or (1 if self.status == 'Completed' and self.format == 'Movie' else 0),
            'epT': self.episodes_total or 1,
            'totalSeasons': self.total_seasons or 1,
            'seasons': seasons,
            'notes': self.notes or '',
            'progress': self.progress or ''
        }

class AnimeSeries(db.Model):
    __tablename__ = 'anime_series'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Want to Watch')
    rating = db.Column(db.Integer, nullable=True)
    release_year = db.Column(db.Integer, nullable=True)
    language = db.Column(db.String(64), default='Japanese')
    industry = db.Column(db.String(64), default='Anime')
    episodes_watched = db.Column(db.Integer, default=0)
    episodes_total = db.Column(db.Integer, default=0)
    current_season = db.Column(db.String(64), nullable=True)
    total_seasons = db.Column(db.Integer, default=1)
    seasons_json = db.Column(db.Text, nullable=True)
    availability = db.Column(db.String(64), default='Available')
    rewatch_count = db.Column(db.Integer, default=0)
    franchise = db.Column(db.String(128), nullable=True)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    added_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        seasons = []
        if self.seasons_json:
            try:
                seasons = json.loads(self.seasons_json)
            except Exception:
                pass
        return {
            'id': self.id,
            'title': self.title,
            'type': 'Anime Series',
            'catalog': 'anime',
            'format': 'Series',
            'region': 'Non-Indian',
            'status': self.status,
            'rating': self.rating,
            'releaseYear': self.release_year or 0,
            'releaseStatus': 'Released' if (self.release_year or 2026) <= 2026 else 'Upcoming',
            'industry': self.industry or 'Anime',
            'language': self.language or 'Japanese',
            'availability': self.availability or 'Available',
            'rewatchCount': self.rewatch_count or 0,
            'franchise': self.franchise or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'addedDate': self.added_date or '',
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'epW': self.episodes_watched or 0,
            'epT': self.episodes_total or 0,
            'totalSeasons': self.total_seasons or 1,
            'seasons': seasons,
            'notes': self.notes or ''
        }

class AnimeMovie(db.Model):
    __tablename__ = 'anime_movies'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Want to Watch')
    rating = db.Column(db.Integer, nullable=True)
    release_year = db.Column(db.Integer, nullable=True)
    language = db.Column(db.String(64), default='Japanese')
    industry = db.Column(db.String(64), default='Anime')
    availability = db.Column(db.String(64), default='Available')
    rewatch_count = db.Column(db.Integer, default=0)
    franchise = db.Column(db.String(128), nullable=True)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    added_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'type': 'Anime Movie',
            'catalog': 'anime',
            'format': 'Movie',
            'region': 'Non-Indian',
            'status': self.status,
            'rating': self.rating,
            'releaseYear': self.release_year or 0,
            'releaseStatus': 'Released' if (self.release_year or 2026) <= 2026 else 'Upcoming',
            'industry': self.industry or 'Anime',
            'language': self.language or 'Japanese',
            'availability': self.availability or 'Available',
            'rewatchCount': self.rewatch_count or 0,
            'franchise': self.franchise or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'addedDate': self.added_date or '',
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'epW': 1 if self.status == 'Completed' else 0,
            'epT': 1,
            'seasons': [],
            'notes': self.notes or ''
        }

# Helper mapping for dynamic table lookup
TRACKER_MODELS = {
    'hollywood_series': HollywoodSeries,
    'hollywood_movies': HollywoodMovie,
    'indian_movies': IndianMovie,
    'indian_series': IndianSeries,
    'western_anime': WesternAnime,
    'anime_series': AnimeSeries,
    'anime_movies': AnimeMovie,
}
