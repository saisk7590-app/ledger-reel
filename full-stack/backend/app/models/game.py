import uuid
from datetime import datetime
from app import db

class OwnedGame(db.Model):
    """Clean production table for purchased / library video games (e.g. Marvel's Spider-Man 2)."""
    __tablename__ = 'owned_games'

    id = db.Column(db.String(36), primary_key=True) # e.g. GAME001
    title = db.Column(db.String(255), nullable=False, unique=True)
    platform = db.Column(db.String(64), nullable=False, default='PC')
    platform_id = db.Column(db.String(32), db.ForeignKey('master_platforms.id', ondelete='SET NULL'), nullable=True)
    genre = db.Column(db.String(64), nullable=True, default='Action')
    status = db.Column(db.String(32), nullable=False, default='Backlog') # Backlog, Playing, Completed, Abandoned
    price = db.Column(db.Float, default=0.0)
    store = db.Column(db.String(64), nullable=True, default='Steam')
    store_id = db.Column(db.String(32), db.ForeignKey('master_stores.id', ondelete='SET NULL'), nullable=True)
    purchase_date = db.Column(db.String(32), nullable=True)
    hours_played = db.Column(db.Integer, default=0)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relational Integrity
    purchases = db.relationship('GamePurchase', backref='game_rel', lazy=True, cascade='all, delete-orphan')
    play_logs = db.relationship('GamePlayLog', backref='game_rel', lazy=True, cascade='all, delete-orphan')
    dlcs = db.relationship('GameDLC', backref='game_rel', lazy=True, cascade='all, delete-orphan')
    reminders = db.relationship('GameReminder', backref='owned_game_rel', foreign_keys='GameReminder.owned_game_id', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'genre': self.genre or '',
            'platform': self.platform,
            'platformId': self.platform_id,
            'status': self.status,
            'hoursPlayed': self.hours_played,
            'hours': self.hours_played,
            'isOwned': True,
            'isRadar': False,
            'price': self.price or 0,
            'store': self.store or '',
            'storeId': self.store_id,
            'purchaseDate': self.purchase_date or '',
            'date': self.purchase_date or self.started_date or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'notes': self.notes or '',
            'targetPrice': 0,
            'releaseStatus': 'Released'
        }

class RadarGame(db.Model):
    """Clean production table for unreleased / wishlist hype radar games (e.g. GTA VI, Wolverine)."""
    __tablename__ = 'radar_games'

    id = db.Column(db.String(36), primary_key=True) # e.g. RADAR001
    title = db.Column(db.String(255), nullable=False, unique=True)
    platform = db.Column(db.String(64), nullable=False, default='PC')
    platform_id = db.Column(db.String(32), db.ForeignKey('master_platforms.id', ondelete='SET NULL'), nullable=True)
    genre = db.Column(db.String(64), nullable=True, default='Action')
    status = db.Column(db.String(32), nullable=False, default='Radar')
    target_price = db.Column(db.Float, default=4999.0)
    discovered_year = db.Column(db.Integer, default=2026)
    release_window = db.Column(db.String(64), default='TBA')
    latest_reveal = db.Column(db.String(64), default='Gameplay Showcase')
    video_url = db.Column(db.String(512), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relational Integrity
    reminders = db.relationship('GameReminder', backref='radar_game_rel', foreign_keys='GameReminder.radar_game_id', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'genre': self.genre or '',
            'platform': self.platform,
            'platformId': self.platform_id,
            'status': 'Radar',
            'hoursPlayed': 0,
            'hours': 0,
            'isOwned': False,
            'isRadar': True,
            'price': 0,
            'store': '',
            'purchaseDate': '',
            'date': '',
            'startedDate': None,
            'completedDate': None,
            'notes': self.notes or '',
            'targetPrice': self.target_price or 0,
            'releaseStatus': 'Upcoming',
            'radar': {
                'discoveredYear': self.discovered_year or 2026,
                'latestReveal': self.latest_reveal or 'Gameplay Showcase',
                'window': self.release_window or 'TBA',
                'videoUrl': self.video_url or '',
                'notes': self.notes or '',
                'targetPrice': int(self.target_price or 4999)
            }
        }

class GamePurchase(db.Model):
    """Permanent financial receipts for video game purchases."""
    __tablename__ = 'game_purchases'

    id = db.Column(db.String(36), primary_key=True) # e.g. GPUR001
    game_id = db.Column(db.String(36), db.ForeignKey('owned_games.id', ondelete='CASCADE'), nullable=False)
    game_title = db.Column(db.String(255), nullable=False)
    platform = db.Column(db.String(64), nullable=False)
    platform_id = db.Column(db.String(32), db.ForeignKey('master_platforms.id', ondelete='SET NULL'), nullable=True)
    store = db.Column(db.String(64), nullable=False)
    store_id = db.Column(db.String(32), db.ForeignKey('master_stores.id', ondelete='SET NULL'), nullable=True)
    price = db.Column(db.Float, nullable=False)
    date = db.Column(db.String(32), nullable=False)
    remark = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'gameId': self.game_id,
            'title': self.game_title,
            'gameTitle': self.game_title,
            'platform': self.platform,
            'store': self.store,
            'price': self.price,
            'date': self.date,
            'remark': self.remark or ''
        }

class GamePlayLog(db.Model):
    """Playthrough session logs linked to owned library games."""
    __tablename__ = 'game_play_logs'

    id = db.Column(db.String(36), primary_key=True) # e.g. GPLAY001
    game_id = db.Column(db.String(36), db.ForeignKey('owned_games.id', ondelete='CASCADE'), nullable=False)
    game_title = db.Column(db.String(255), nullable=False)
    started = db.Column(db.String(32), nullable=False)
    completed = db.Column(db.String(32), nullable=True)
    hours = db.Column(db.Integer, default=0)
    status = db.Column(db.String(32), nullable=False, default='Playing')
    date = db.Column(db.String(32), nullable=True)
    remark = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'gameId': self.game_id,
            'gameTitle': self.game_title,
            'title': self.game_title,
            'started': self.started,
            'completed': self.completed,
            'hours': self.hours,
            'status': self.status,
            'date': self.date or self.started or '',
            'remark': self.remark or ''
        }

class GameDLC(db.Model):
    """DLCs, season passes, and expansions linked to owned games."""
    __tablename__ = 'game_dlcs'

    id = db.Column(db.String(36), primary_key=True) # e.g. GDLC001
    game_id = db.Column(db.String(36), db.ForeignKey('owned_games.id', ondelete='CASCADE'), nullable=False)
    title = db.Column(db.String(255), nullable=False)
    price = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(32), default='Included')
    release_date = db.Column(db.String(32), nullable=True)
    remark = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'gameId': self.game_id,
            'title': self.title,
            'price': self.price,
            'status': self.status,
            'releaseDate': self.release_date,
            'remark': self.remark or ''
        }

class GameReminder(db.Model):
    """Event & release notifications linked to radar or owned games."""
    __tablename__ = 'game_reminders'

    id = db.Column(db.String(36), primary_key=True) # e.g. GREM001
    title = db.Column(db.String(255), nullable=False)
    date = db.Column(db.String(32), nullable=False)
    radar_game_id = db.Column(db.String(36), db.ForeignKey('radar_games.id', ondelete='CASCADE'), nullable=True)
    owned_game_id = db.Column(db.String(36), db.ForeignKey('owned_games.id', ondelete='CASCADE'), nullable=True)
    game_id = db.Column(db.String(64), nullable=True)
    game_title = db.Column(db.String(128), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    is_completed = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'date': self.date,
            'gameId': self.radar_game_id or self.owned_game_id or self.game_id,
            'radarGameId': self.radar_game_id,
            'ownedGameId': self.owned_game_id,
            'gameTitle': self.game_title,
            'notes': self.notes or '',
            'note': self.notes or '',
            'isCompleted': self.is_completed
        }

class GameItem(db.Model):
    """Backward-compatible merged view table for the entire games library."""
    __tablename__ = 'game_items'

    id = db.Column(db.String(36), primary_key=True)
    title = db.Column(db.String(255), nullable=False)
    genre = db.Column(db.String(64), nullable=True)
    platform = db.Column(db.String(64), nullable=False)
    status = db.Column(db.String(32), nullable=False, default='Backlog')
    hours_played = db.Column(db.Integer, default=0)
    started_date = db.Column(db.String(32), nullable=True)
    completed_date = db.Column(db.String(32), nullable=True)
    is_owned = db.Column(db.Boolean, default=True)
    price = db.Column(db.Float, default=0.0)
    store = db.Column(db.String(64), nullable=True)
    purchase_date = db.Column(db.String(32), nullable=True)
    is_radar = db.Column(db.Boolean, default=False)
    discovered_year = db.Column(db.Integer, nullable=True)
    latest_reveal = db.Column(db.String(64), nullable=True)
    release_window = db.Column(db.String(64), nullable=True)
    video_url = db.Column(db.String(512), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    target_price = db.Column(db.Float, default=0.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        res = {
            'id': self.id,
            'title': self.title,
            'genre': self.genre or '',
            'platform': self.platform,
            'status': self.status,
            'hoursPlayed': self.hours_played,
            'hours': self.hours_played,
            'isOwned': self.is_owned,
            'isRadar': self.is_radar,
            'price': self.price or 0,
            'store': self.store or '',
            'purchaseDate': self.purchase_date or '',
            'date': self.purchase_date or self.started_date or '',
            'startedDate': self.started_date,
            'completedDate': self.completed_date,
            'notes': self.notes or '',
            'targetPrice': self.target_price or 0,
            'releaseStatus': 'Released' if self.is_owned else 'Upcoming'
        }
        if self.is_radar or self.status == 'Radar':
            res['radar'] = {
                'discoveredYear': self.discovered_year or 2026,
                'latestReveal': self.latest_reveal or 'Gameplay Showcase',
                'window': self.release_window or 'TBA',
                'videoUrl': self.video_url or '',
                'notes': self.notes or '',
                'targetPrice': int(self.target_price or 4999)
            }
        return res
