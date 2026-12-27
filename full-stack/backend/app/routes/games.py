from flask import Blueprint, jsonify, request
import uuid
from datetime import datetime
from app import db
from app.models.game import GameItem, OwnedGame, RadarGame, GamePurchase, GamePlayLog, GameReminder, GameDLC
from app.models.system import MasterPlatform, MasterStore, ActivityLog

games_bp = Blueprint('games', __name__)

def get_next_owned_game_id():
    """Generates sequential ID: GAME001, GAME002, etc."""
    records = OwnedGame.query.with_entities(OwnedGame.id).all()
    max_num = 0
    for (r_id,) in records:
        if r_id and str(r_id).startswith('GAME'):
            suffix = str(r_id)[4:]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"GAME{max_num + 1:03d}"

def get_next_radar_game_id():
    """Generates sequential ID: RADAR001, RADAR002, etc."""
    records = RadarGame.query.with_entities(RadarGame.id).all()
    max_num = 0
    for (r_id,) in records:
        if r_id and str(r_id).startswith('RADAR'):
            suffix = str(r_id)[5:]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"RADAR{max_num + 1:03d}"

def get_next_purchase_id():
    """Generates sequential ID: GPUR001, GPUR002, etc."""
    records = GamePurchase.query.with_entities(GamePurchase.id).all()
    max_num = 0
    for (r_id,) in records:
        if r_id and str(r_id).startswith('GPUR'):
            suffix = str(r_id)[4:]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"GPUR{max_num + 1:03d}"

def get_next_playlog_id():
    """Generates sequential ID: GPLAY001, GPLAY002, etc."""
    records = GamePlayLog.query.with_entities(GamePlayLog.id).all()
    max_num = 0
    for (r_id,) in records:
        if r_id and str(r_id).startswith('GPLAY'):
            suffix = str(r_id)[5:]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"GPLAY{max_num + 1:03d}"

def get_next_game_reminder_id():
    """Generates sequential ID: GREM001, GREM002, etc."""
    records = GameReminder.query.with_entities(GameReminder.id).all()
    max_num = 0
    for (r_id,) in records:
        if r_id and str(r_id).startswith('GREM'):
            suffix = str(r_id)[4:]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"GREM{max_num + 1:03d}"

def resolve_platform_id(platform_str):
    p_lower = (platform_str or '').lower()
    if 'pc' in p_lower: return 'plt_pc'
    if 'ps5' in p_lower: return 'plt_ps5'
    if 'ps4' in p_lower: return 'plt_ps4'
    if 'xbox' in p_lower: return 'plt_xbox'
    if 'switch' in p_lower: return 'plt_switch'
    if 'mobile' in p_lower: return 'plt_mobile'
    return 'plt_pc'

def resolve_store_id(store_str):
    s_lower = (store_str or '').lower()
    if 'epic' in s_lower: return 'str_epic'
    if 'steam' in s_lower: return 'str_steam'
    if 'playstation' in s_lower or 'ps' in s_lower: return 'str_ps_store'
    if 'microsoft' in s_lower or 'xbox' in s_lower: return 'str_ms_store'
    if 'gog' in s_lower: return 'str_gog'
    return 'str_steam'

@games_bp.route('', methods=['GET'])
def get_games():
    """Retrieve all games (both owned and radar unreleased)."""
    games = GameItem.query.order_by(GameItem.id.asc()).all()
    return jsonify([g.to_dict() for g in games]), 200

@games_bp.route('/owned', methods=['GET'])
def get_owned_games():
    """Retrieve only purchased/owned library games (e.g. GAME001 Spider-Man 2)."""
    games = OwnedGame.query.order_by(OwnedGame.id.asc()).all()
    return jsonify([g.to_dict() for g in games]), 200

@games_bp.route('/radar', methods=['GET'])
def get_radar_games():
    """Retrieve only unreleased/wishlist hype radar games (e.g. RADAR001 GTA VI)."""
    games = RadarGame.query.order_by(RadarGame.id.asc()).all()
    return jsonify([g.to_dict() for g in games]), 200

@games_bp.route('', methods=['POST'])
def create_game():
    """
    Unified Master Game Creator:
    Supports:
    - 'Radar' (Unreleased Hype Radar prospect) -> RADAR001..
    - 'Owned' (Purchased / Backlog / Playing) -> GAME001..
    - 'Finished' (Completed with hours and completion history)
    """
    data = request.get_json() or {}
    title = (data.get('title') or '').strip()
    if not title:
        return jsonify({'error': 'Game title is required'}), 400

    entry_type = data.get('type') or data.get('entryType')
    platform = data.get('platform', 'PC')
    genre = data.get('genre', 'Action')
    status = data.get('status', 'Backlog')

    if entry_type == 'Radar' or status == 'Radar':
        radar_data = data.get('radar') or {}
        r_id = data.get('id') or get_next_radar_game_id()
        target_price = float(radar_data.get('targetPrice') or data.get('targetPrice') or 4999)
        discovered_year = int(radar_data.get('discoveredYear') or data.get('discoveredYear') or datetime.now().year)
        release_window = radar_data.get('window') or data.get('releaseWindow') or 'TBA'
        latest_reveal = radar_data.get('latestReveal') or data.get('latestReveal') or 'Gameplay Showcase'
        video_url = radar_data.get('videoUrl') or data.get('videoUrl') or ''
        notes = radar_data.get('notes') or data.get('notes') or ''
        plt_id = resolve_platform_id(platform)

        game = GameItem(
            id=r_id,
            title=title,
            platform=platform,
            genre=genre,
            status='Radar',
            is_owned=False,
            is_radar=True,
            hours_played=0,
            price=0,
            discovered_year=discovered_year,
            latest_reveal=latest_reveal,
            release_window=release_window,
            video_url=video_url,
            notes=notes,
            target_price=target_price
        )
        db.session.add(game)

        radar_entry = RadarGame(
            id=r_id,
            title=title,
            platform=platform,
            platform_id=plt_id,
            genre=genre,
            status='Radar',
            target_price=target_price,
            discovered_year=discovered_year,
            release_window=release_window,
            latest_reveal=latest_reveal,
            video_url=video_url,
            notes=notes
        )
        db.session.add(radar_entry)

        # Log Activity
        act = ActivityLog(
            id=f"ACT{int(datetime.utcnow().timestamp()*1000)%1000000:06d}",
            domain='GAMES',
            action_type='RADAR_TRACKED',
            entity_id=r_id,
            entity_title=title,
            amount=target_price,
            details=f"Tracked radar prospect: {title} ({platform})"
        )
        db.session.add(act)

        db.session.commit()
        return jsonify(game.to_dict()), 201

    # Owned or Finished
    game_id = data.get('id') or get_next_owned_game_id()
    is_finished = (entry_type == 'Finished' or status == 'Completed')
    placement = 'Completed' if is_finished else (data.get('activePlacement') or status or 'Backlog')
    price = float(data.get('price') or data.get('pricePaid') or data.get('finishedPrice') or 0)
    store = data.get('store') or data.get('storefront') or data.get('finishedStore') or 'Steam'
    date_str = data.get('date') or data.get('purchaseDate') or data.get('completedDate') or datetime.now().strftime('%Y-%m-%d')
    hours = int(data.get('hours') or data.get('hoursPlayed') or data.get('finishedHours') or 0)
    notes = data.get('notes', '')
    plt_id = resolve_platform_id(platform)
    str_id = resolve_store_id(store)

    game = GameItem(
        id=game_id,
        title=title,
        platform=platform,
        genre=genre,
        status=placement,
        is_owned=True,
        is_radar=False,
        hours_played=hours,
        price=price,
        store=store,
        purchase_date=date_str,
        started_date=date_str if hours > 0 else None,
        completed_date=date_str if is_finished else None,
        notes=notes
    )
    db.session.add(game)

    owned_entry = OwnedGame(
        id=game_id,
        title=title,
        platform=platform,
        platform_id=plt_id,
        genre=genre,
        status=placement,
        price=price,
        store=store,
        store_id=str_id,
        purchase_date=date_str,
        hours_played=hours,
        started_date=date_str if hours > 0 else None,
        completed_date=date_str if is_finished else None,
        notes=notes
    )
    db.session.add(owned_entry)

    # Automatically create a purchase log receipt
    if price > 0 or store:
        pur_id = get_next_purchase_id()
        purchase = GamePurchase(
            id=pur_id,
            game_id=game_id,
            game_title=title,
            platform=platform,
            platform_id=plt_id,
            store=store,
            store_id=str_id,
            price=price,
            date=date_str,
            remark=data.get('remark') or notes or ''
        )
        db.session.add(purchase)

    # If completed or has hours, create a play session entry
    if hours > 0:
        play_log = GamePlayLog(
            id=get_next_playlog_id(),
            game_id=game_id,
            game_title=title,
            started=date_str,
            completed=date_str if is_finished else None,
            hours=hours,
            status=placement,
            date=date_str,
            remark=data.get('remark') or notes or ''
        )
        db.session.add(play_log)

    # Log Activity
    act = ActivityLog(
        id=f"ACT{int(datetime.utcnow().timestamp()*1000)%1000000:06d}",
        domain='GAMES',
        action_type='GAME_PURCHASED',
        entity_id=game_id,
        entity_title=title,
        amount=price,
        details=f"Purchased: {title} on {store} for ₹{price:.2f}"
    )
    db.session.add(act)

    db.session.commit()
    return jsonify(game.to_dict()), 201

@games_bp.route('/<game_id>', methods=['GET'])
def get_game(game_id):
    game = GameItem.query.get_or_404(game_id)
    return jsonify(game.to_dict()), 200

@games_bp.route('/<game_id>', methods=['PUT'])
def update_game(game_id):
    game = GameItem.query.get(game_id)
    data = request.get_json() or {}

    if game:
        if 'title' in data: game.title = data['title']
        if 'genre' in data: game.genre = data['genre']
        if 'platform' in data: game.platform = data['platform']
        if 'status' in data: game.status = data['status']
        if 'hoursPlayed' in data or 'hours' in data:
            game.hours_played = int(data.get('hoursPlayed') if 'hoursPlayed' in data else data.get('hours'))
        if 'price' in data: game.price = float(data['price'])
        if 'store' in data: game.store = data['store']
        if 'purchaseDate' in data: game.purchase_date = data['purchaseDate']
        if 'startedDate' in data: game.started_date = data['startedDate']
        if 'completedDate' in data: game.completed_date = data['completedDate']
        if 'notes' in data: game.notes = data['notes']
        if 'isOwned' in data: game.is_owned = bool(data['isOwned'])
        if 'isRadar' in data: game.is_radar = bool(data['isRadar'])
        if 'latestReveal' in data: game.latest_reveal = data['latestReveal']
        if 'releaseWindow' in data: game.release_window = data['releaseWindow']
        if 'videoUrl' in data: game.video_url = data['videoUrl']
        if 'targetPrice' in data: game.target_price = float(data['targetPrice'])
        if 'discoveredYear' in data: game.discovered_year = int(data['discoveredYear'])

    owned_rec = OwnedGame.query.get(game_id)
    if owned_rec:
        if 'title' in data: owned_rec.title = data['title']
        if 'genre' in data: owned_rec.genre = data['genre']
        if 'platform' in data:
            owned_rec.platform = data['platform']
            owned_rec.platform_id = resolve_platform_id(data['platform'])
        if 'status' in data: owned_rec.status = data['status']
        if 'hoursPlayed' in data or 'hours' in data:
            owned_rec.hours_played = int(data.get('hoursPlayed') if 'hoursPlayed' in data else data.get('hours'))
        if 'price' in data: owned_rec.price = float(data['price'])
        if 'store' in data:
            owned_rec.store = data['store']
            owned_rec.store_id = resolve_store_id(data['store'])
        if 'purchaseDate' in data: owned_rec.purchase_date = data['purchaseDate']
        if 'startedDate' in data: owned_rec.started_date = data['startedDate']
        if 'completedDate' in data: owned_rec.completed_date = data['completedDate']
        if 'notes' in data: owned_rec.notes = data['notes']

    radar_rec = RadarGame.query.get(game_id)
    if radar_rec:
        if 'title' in data: radar_rec.title = data['title']
        if 'genre' in data: radar_rec.genre = data['genre']
        if 'platform' in data:
            radar_rec.platform = data['platform']
            radar_rec.platform_id = resolve_platform_id(data['platform'])
        if 'status' in data: radar_rec.status = data['status']
        if 'latestReveal' in data: radar_rec.latest_reveal = data['latestReveal']
        if 'releaseWindow' in data: radar_rec.release_window = data['releaseWindow']
        if 'videoUrl' in data: radar_rec.video_url = data['videoUrl']
        if 'targetPrice' in data: radar_rec.target_price = float(data['targetPrice'])
        if 'discoveredYear' in data: radar_rec.discovered_year = int(data['discoveredYear'])
        if 'notes' in data: radar_rec.notes = data['notes']

    db.session.commit()
    result = game.to_dict() if game else (owned_rec.to_dict() if owned_rec else (radar_rec.to_dict() if radar_rec else {}))
    return jsonify(result), 200

@games_bp.route('/<game_id>/convert-to-purchased', methods=['POST'])
def convert_to_purchased(game_id):
    """
    Converts a Radar unreleased prospect into an Owned Backlog asset.
    Auto-appends financial receipt to GamePurchase table and migrates from radar_games to owned_games.
    """
    radar_rec = RadarGame.query.get(game_id)
    game_item = GameItem.query.get(game_id)
    title = (radar_rec.title if radar_rec else (game_item.title if game_item else ''))
    data = request.get_json() or {}

    price = float(data.get('price') or (radar_rec.target_price if radar_rec else 3999))
    store = data.get('store') or 'Steam'
    date_str = data.get('date') or datetime.now().strftime('%Y-%m-%d')
    new_status = data.get('status') or 'Backlog'
    platform = data.get('platform') or (radar_rec.platform if radar_rec else 'PC')
    plt_id = resolve_platform_id(platform)
    str_id = resolve_store_id(store)

    # Generate next clean Owned Game ID
    new_owned_id = get_next_owned_game_id()

    # Create owned_games record
    owned_entry = OwnedGame(
        id=new_owned_id,
        title=title,
        platform=platform,
        platform_id=plt_id,
        genre=radar_rec.genre if radar_rec else 'Action',
        status=new_status,
        price=price,
        store=store,
        store_id=str_id,
        purchase_date=date_str,
        hours_played=0,
        notes=radar_rec.notes if radar_rec else ''
    )
    db.session.add(owned_entry)

    # Create purchase receipt
    pur_id = get_next_purchase_id()
    purchase = GamePurchase(
        id=pur_id,
        game_id=new_owned_id,
        game_title=title,
        platform=platform,
        platform_id=plt_id,
        store=store,
        store_id=str_id,
        price=price,
        date=date_str,
        remark=data.get('remark') or (radar_rec.notes if radar_rec else '')
    )
    db.session.add(purchase)

    # Delete from radar_games
    if radar_rec:
        db.session.delete(radar_rec)

    # Update or recreate GameItem bridge
    if game_item:
        game_item.id = new_owned_id
        game_item.is_owned = True
        game_item.is_radar = False
        game_item.status = new_status
        game_item.price = price
        game_item.store = store
        game_item.purchase_date = date_str
    else:
        game_item = GameItem(
            id=new_owned_id,
            title=title,
            platform=platform,
            status=new_status,
            is_owned=True,
            is_radar=False,
            price=price,
            store=store,
            purchase_date=date_str
        )
        db.session.add(game_item)

    # Audit Log
    act = ActivityLog(
        id=f"ACT{int(datetime.utcnow().timestamp()*1000)%1000000:06d}",
        domain='GAMES',
        action_type='RADAR_CONVERTED_TO_OWNED',
        entity_id=new_owned_id,
        entity_title=title,
        amount=price,
        details=f"Radar prospect {title} bought for ₹{price:.2f} on {store}"
    )
    db.session.add(act)

    db.session.commit()
    return jsonify(owned_entry.to_dict()), 200

@games_bp.route('/<game_id>', methods=['DELETE'])
def delete_game(game_id):
    game = GameItem.query.get(game_id)
    if game: db.session.delete(game)
    owned_rec = OwnedGame.query.get(game_id)
    if owned_rec: db.session.delete(owned_rec)
    radar_rec = RadarGame.query.get(game_id)
    if radar_rec: db.session.delete(radar_rec)
    db.session.commit()
    return jsonify({'message': 'Deleted successfully', 'id': game_id}), 200

@games_bp.route('/purchases', methods=['GET'])
def get_purchases():
    purchases = GamePurchase.query.order_by(GamePurchase.id.asc()).all()
    return jsonify([p.to_dict() for p in purchases]), 200

@games_bp.route('/purchases', methods=['POST'])
def create_purchase():
    data = request.get_json() or {}
    game_title = data.get('title') or data.get('game_title', '')
    platform = data.get('platform', 'PC')
    store = data.get('store', 'Steam')
    game_id = data.get('gameId') or data.get('game_id')
    if not game_id:
        # Match game by title
        matched_game = OwnedGame.query.filter_by(title=game_title).first()
        game_id = matched_game.id if matched_game else 'GAME001'

    purchase = GamePurchase(
        id=data.get('id') or get_next_purchase_id(),
        game_id=game_id,
        game_title=game_title,
        platform=platform,
        platform_id=resolve_platform_id(platform),
        store=store,
        store_id=resolve_store_id(store),
        price=float(data.get('price', 0)),
        date=data.get('date', datetime.now().strftime('%Y-%m-%d')),
        remark=data.get('remark') or ''
    )
    db.session.add(purchase)
    db.session.commit()
    return jsonify(purchase.to_dict()), 201

@games_bp.route('/play-logs', methods=['GET'])
def get_play_logs():
    logs = GamePlayLog.query.order_by(GamePlayLog.id.asc()).all()
    return jsonify([l.to_dict() for l in logs]), 200

@games_bp.route('/play-logs', methods=['POST'])
def create_play_log():
    data = request.get_json() or {}
    game_title = data.get('gameTitle') or data.get('game_title', '')
    game_id = data.get('gameId') or data.get('game_id')
    if not game_id:
        matched_game = OwnedGame.query.filter_by(title=game_title).first()
        game_id = matched_game.id if matched_game else 'GAME001'

    log = GamePlayLog(
        id=data.get('id') or get_next_playlog_id(),
        game_id=game_id,
        game_title=game_title,
        started=data.get('started', datetime.now().strftime('%Y-%m-%d')),
        completed=data.get('completed'),
        hours=int(data.get('hours', 0)),
        status=data.get('status', 'Playing'),
        date=data.get('date', datetime.now().strftime('%Y-%m-%d')),
        remark=data.get('remark') or ''
    )
    db.session.add(log)
    db.session.commit()
    return jsonify(log.to_dict()), 201

@games_bp.route('/reminders', methods=['GET'])
def get_game_reminders():
    reminders = GameReminder.query.order_by(GameReminder.id.asc()).all()
    return jsonify([r.to_dict() for r in reminders]), 200

@games_bp.route('/reminders', methods=['POST'])
def create_game_reminder():
    data = request.get_json() or {}
    title = data.get('title')
    date = data.get('date')
    if not title or not date:
        return jsonify({'error': 'Title and date are required'}), 400

    r_id = data.get('id') or get_next_game_reminder_id()
    game_id = data.get('gameId') or data.get('game_id')
    radar_id = game_id if (game_id and str(game_id).startswith('RADAR')) else None
    owned_id = game_id if (game_id and str(game_id).startswith('GAME')) else None

    rem = GameReminder(
        id=r_id,
        title=title,
        date=date,
        radar_game_id=radar_id,
        owned_game_id=owned_id,
        game_id=game_id,
        game_title=data.get('gameTitle'),
        notes=data.get('notes'),
        is_completed=bool(data.get('isCompleted', False))
    )
    db.session.add(rem)
    db.session.commit()
    return jsonify(rem.to_dict()), 201

@games_bp.route('/reminders/<rem_id>', methods=['PUT'])
def update_game_reminder(rem_id):
    rem = GameReminder.query.get(rem_id)
    if not rem:
        return jsonify({'error': 'Reminder not found'}), 404

    data = request.get_json() or {}
    if 'title' in data: rem.title = data['title']
    if 'date' in data: rem.date = data['date']
    if 'gameId' in data:
        gid = data['gameId']
        rem.game_id = gid
        if str(gid).startswith('RADAR'): rem.radar_game_id = gid
        elif str(gid).startswith('GAME'): rem.owned_game_id = gid
    if 'gameTitle' in data: rem.game_title = data['gameTitle']
    if 'notes' in data: rem.notes = data['notes']
    if 'isCompleted' in data: rem.is_completed = bool(data['isCompleted'])

    db.session.commit()
    return jsonify(rem.to_dict()), 200

@games_bp.route('/reminders/<rem_id>', methods=['DELETE'])
def delete_game_reminder(rem_id):
    rem = GameReminder.query.get(rem_id)
    if not rem:
        return jsonify({'error': 'Reminder not found'}), 404
    db.session.delete(rem)
    db.session.commit()
    return jsonify({'message': 'Reminder deleted successfully', 'id': rem_id}), 200

@games_bp.route('/dlcs', methods=['GET'])
def get_game_dlcs():
    """Retrieve all DLCs, expansions, and season passes linked to owned games."""
    dlcs = GameDLC.query.order_by(GameDLC.id.asc()).all()
    return jsonify([d.to_dict() for d in dlcs]), 200
