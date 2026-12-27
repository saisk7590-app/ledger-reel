from flask import Blueprint, jsonify, request
import uuid
import json
from app import db
from app.models.tracker import (
    HollywoodSeries,
    HollywoodMovie,
    IndianMovie,
    IndianSeries,
    WesternAnime,
    AnimeSeries,
    AnimeMovie,
    TRACKER_MODELS,
)

tracker_bp = Blueprint('tracker', __name__)

def determine_model(data):
    """Determine the appropriate model based on payload metadata."""
    catalog = (data.get('catalog') or '').lower()
    fmt = (data.get('format') or '').capitalize()
    t = (data.get('type') or '').lower()
    region = (data.get('region') or '').lower()

    # Western Anime / Animation
    if 'western' in catalog or 'western' in t or catalog == 'western_anime':
        return WesternAnime

    # Eastern Anime
    if 'anime' in t or catalog == 'anime' or catalog == 'eastern_anime':
        if 'movie' in t or fmt == 'Movie':
            return AnimeMovie
        return AnimeSeries

    # Indian
    if 'indian' in t or region == 'indian' or catalog == 'indian':
        if 'series' in t or fmt == 'Series':
            return IndianSeries
        return IndianMovie

    # Default to Hollywood / Non-Indian
    if 'series' in t or fmt == 'Series':
        return HollywoodSeries
    return HollywoodMovie

def get_next_tracker_id(model, fmt='Series'):
    """
    Generate next prefixed ID for each model:
    - IndianMovie: indMov01, indMov02, ...
    - IndianSeries: INDSER01, INDSER02, ...
    - HollywoodMovie: HOLLYMOV01, HOLLYMOV02, ...
    - HollywoodSeries: HOLLYSER01, HOLLYSER02, ...
    - WesternAnime (Series): WestANI01, WestANI02, ...
    - WesternAnime (Movie): WESTANIMOV01, WESTANIMOV02, ...
    - AnimeSeries: EASTANISER01, EASTANISER02, ...
    - AnimeMovie: EASTANIMOV01, EASTANIMOV02, ...
    """
    if model == IndianMovie:
        prefix = 'indMov'
    elif model == IndianSeries:
        prefix = 'INDSER'
    elif model == HollywoodMovie:
        prefix = 'HOLLYMOV'
    elif model == HollywoodSeries:
        prefix = 'HOLLYSER'
    elif model == WesternAnime:
        prefix = 'WESTANIMOV' if fmt == 'Movie' else 'WestANI'
    elif model == AnimeMovie:
        prefix = 'EASTANIMOV'
    elif model == AnimeSeries:
        prefix = 'EASTANISER'
    else:
        prefix = 'TITLE'

    records = model.query.with_entities(model.id).all()
    max_num = 0
    for (r_id,) in records:
        if r_id and str(r_id).startswith(prefix):
            suffix = str(r_id)[len(prefix):]
            if suffix.isdigit():
                max_num = max(max_num, int(suffix))
    return f"{prefix}{max_num + 1:03d}"

def find_item_and_model(item_id):
    """Search for item across all categorized tables."""
    for table_name, model in TRACKER_MODELS.items():
        item = model.query.get(str(item_id))
        if item:
            return item, model
    return None, None

@tracker_bp.route('', methods=['GET'])
def get_all_tracker_items():
    """Retrieve all tracker items merged across all categorized tables, sorted newest added first."""
    items = []
    for model in TRACKER_MODELS.values():
        records = model.query.all()
        items.extend([r.to_dict() for r in records])
    # Sort so that titles added most recently appear first
    items.sort(
        key=lambda x: (
            x.get('addedDate') or '',
            x.get('createdAt') or '',
            x.get('completedDate') or '',
            x.get('startedDate') or '',
            str(x.get('id') or '')
        ),
        reverse=True
    )
    return jsonify(items), 200

@tracker_bp.route('', methods=['POST'])
def create_tracker_item():
    """Create item in the appropriate categorized table."""
    data = request.get_json() or {}
    fmt = (data.get('format') or 'Series').capitalize()
    model = determine_model(data)

    raw_id = data.get('id')
    if raw_id and any(raw_id.startswith(p) for p in ['indMov', 'INDSER', 'HOLLYMOV', 'HOLLYSER', 'WestANI', 'WESTANIMOV', 'EASTANISER', 'EASTANIMOV']):
        item_id = str(raw_id)
    else:
        item_id = get_next_tracker_id(model, fmt)

    title = data.get('title', '').strip()
    status = data.get('status', 'Want to Watch')
    rating = data.get('rating')
    release_year = data.get('releaseYear') or data.get('release_year')
    industry = data.get('industry', '')
    language = data.get('language', '')
    availability = data.get('availability', 'Available')
    rewatch_count = data.get('rewatchCount') or 0
    franchise = data.get('franchise') or ''
    started_date = data.get('startedDate') or data.get('started_date')
    completed_date = data.get('completedDate') or data.get('completed_date')
    added_date = data.get('addedDate') or data.get('added_date')
    if not added_date:
        from datetime import datetime
        added_date = datetime.utcnow().strftime('%Y-%m-%d')

    if added_date and completed_date and added_date > completed_date:
        return jsonify({'error': f'addedDate ({added_date}) must be <= completedDate ({completed_date})'}), 400

    kwargs = {
        'id': item_id,
        'title': title,
        'status': status,
        'rating': rating,
        'release_year': release_year,
        'industry': industry,
        'language': language,
        'availability': availability,
        'rewatch_count': rewatch_count,
        'franchise': franchise,
        'started_date': started_date,
        'completed_date': completed_date,
        'added_date': added_date,
    }

    if model in [HollywoodSeries, IndianSeries, AnimeSeries, WesternAnime]:
        kwargs['episodes_watched'] = data.get('epW') or data.get('episodes_watched') or 0
        kwargs['episodes_total'] = data.get('epT') or data.get('episodes_total') or 0
        kwargs['total_seasons'] = data.get('totalSeasons') or 1
        seasons = data.get('seasons')
        if seasons:
            kwargs['seasons_json'] = json.dumps(seasons)

    if model == WesternAnime:
        kwargs['format'] = fmt
        kwargs['notes'] = data.get('notes')
        kwargs['progress'] = data.get('progress')

    item = model(**kwargs)
    db.session.add(item)
    db.session.commit()
    return jsonify(item.to_dict()), 201

@tracker_bp.route('/<item_id>', methods=['GET'])
def get_tracker_item(item_id):
    item, _ = find_item_and_model(item_id)
    if not item:
        return jsonify({'error': 'Item not found'}), 404
    return jsonify(item.to_dict()), 200

@tracker_bp.route('/<item_id>', methods=['PUT'])
def update_tracker_item(item_id):
    item, model = find_item_and_model(item_id)
    if not item:
        return jsonify({'error': 'Item not found'}), 404

    data = request.get_json() or {}
    next_added = data.get('addedDate', data.get('added_date', item.added_date))
    next_completed = data.get('completedDate', data.get('completed_date', item.completed_date))
    if next_added and next_completed and next_added > next_completed:
        return jsonify({'error': f'addedDate ({next_added}) must be <= completedDate ({next_completed})'}), 400

    if 'title' in data and str(data['title']).strip():
        item.title = str(data['title']).strip()
    if 'status' in data: item.status = data['status']
    if 'rating' in data: item.rating = data['rating']
    if 'releaseYear' in data: item.release_year = data['releaseYear']
    elif 'release_year' in data: item.release_year = data['release_year']
    if 'industry' in data: item.industry = data['industry']
    if 'language' in data: item.language = data['language']
    if 'availability' in data: item.availability = data['availability']
    if 'rewatchCount' in data: item.rewatch_count = data['rewatchCount']
    if 'franchise' in data: item.franchise = data['franchise']
    if 'startedDate' in data: item.started_date = data['startedDate']
    elif 'started_date' in data: item.started_date = data['started_date']
    if 'completedDate' in data: item.completed_date = data['completedDate']
    elif 'completed_date' in data: item.completed_date = data['completed_date']
    if 'addedDate' in data: item.added_date = data['addedDate']
    elif 'added_date' in data: item.added_date = data['added_date']
    if 'notes' in data and hasattr(item, 'notes'): item.notes = data['notes']

    if model in [HollywoodSeries, IndianSeries, AnimeSeries, WesternAnime]:
        if 'epW' in data: item.episodes_watched = data['epW']
        if 'epT' in data: item.episodes_total = data['epT']
        if 'totalSeasons' in data: item.total_seasons = data['totalSeasons']
        if 'seasons' in data: item.seasons_json = json.dumps(data['seasons'])

    db.session.commit()
    return jsonify(item.to_dict()), 200

@tracker_bp.route('/<item_id>', methods=['DELETE'])
def delete_tracker_item(item_id):
    item, _ = find_item_and_model(item_id)
    if not item:
        return jsonify({'error': 'Item not found'}), 404

    db.session.delete(item)
    db.session.commit()
    return jsonify({'message': 'Deleted successfully'}), 200

# Dedicated endpoints per table
@tracker_bp.route('/hollywood-series', methods=['GET'])
def get_hollywood_series():
    items = HollywoodSeries.query.order_by(HollywoodSeries.created_at.desc()).all()
    return jsonify([i.to_dict() for i in items]), 200

@tracker_bp.route('/hollywood-movies', methods=['GET'])
def get_hollywood_movies():
    items = HollywoodMovie.query.order_by(HollywoodMovie.created_at.desc()).all()
    return jsonify([i.to_dict() for i in items]), 200

@tracker_bp.route('/indian-movies', methods=['GET'])
def get_indian_movies():
    items = IndianMovie.query.order_by(IndianMovie.id.asc()).all()
    return jsonify([i.to_dict() for i in items]), 200

@tracker_bp.route('/indian-series', methods=['GET'])
def get_indian_series():
    items = IndianSeries.query.order_by(IndianSeries.id.asc()).all()
    return jsonify([i.to_dict() for i in items]), 200

@tracker_bp.route('/western-anime', methods=['GET'])
def get_western_anime():
    items = WesternAnime.query.order_by(WesternAnime.id.asc()).all()
    return jsonify([i.to_dict() for i in items]), 200

@tracker_bp.route('/anime-series', methods=['GET'])
def get_anime_series():
    items = AnimeSeries.query.order_by(AnimeSeries.id.asc()).all()
    return jsonify([i.to_dict() for i in items]), 200

@tracker_bp.route('/anime-movies', methods=['GET'])
def get_anime_movies():
    items = AnimeMovie.query.order_by(AnimeMovie.id.asc()).all()
    return jsonify([i.to_dict() for i in items]), 200
