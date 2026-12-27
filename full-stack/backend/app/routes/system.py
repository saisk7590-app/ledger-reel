import uuid
from flask import Blueprint, request, jsonify
from app import db
from app.models.system import (
    MasterDataItem, AppSetting, MasterPlatform, MasterStore, 
    MasterPaymentMethod, MasterBillCategory, UserProfile, ActivityLog, MediaReview
)
from collections import defaultdict

system_bp = Blueprint('system', __name__)

# ==================== MASTER DATA ENDPOINTS ====================

@system_bp.route('/master-data', methods=['GET'])
def get_master_data():
    """Return all master data grouped by section."""
    section = request.args.get('section')
    query = MasterDataItem.query.filter_by(is_active=True).order_by(MasterDataItem.sort_order, MasterDataItem.value)
    if section:
        items = query.filter_by(section=section).all()
        return jsonify([item.to_dict() for item in items]), 200

    all_items = query.all()
    grouped = defaultdict(list)
    for item in all_items:
        grouped[item.section].append(item.value)

    detailed = [item.to_dict() for item in all_items]

    return jsonify({
        'sections': dict(grouped),
        'items': detailed
    }), 200

@system_bp.route('/master-data', methods=['POST'])
def add_master_data_item():
    """Add a new master data entry into PostgreSQL."""
    data = request.get_json() or {}
    section = data.get('section')
    value = data.get('value', '').strip()

    if not section or not value:
        return jsonify({'error': 'Section and value are required'}), 400

    existing = MasterDataItem.query.filter_by(section=section, value=value, is_active=True).first()
    if existing:
        return jsonify(existing.to_dict()), 200

    item = MasterDataItem(
        id=str(uuid.uuid4()),
        section=section,
        value=value,
        label=data.get('label') or value,
        category=data.get('category'),
        sort_order=int(data.get('sortOrder', 0)),
        is_active=True
    )
    db.session.add(item)
    db.session.commit()
    return jsonify(item.to_dict()), 201

@system_bp.route('/master-data/<item_id>', methods=['DELETE'])
def delete_master_data_by_id(item_id):
    """Delete a master data item by ID."""
    item = MasterDataItem.query.get(item_id)
    if not item:
        return jsonify({'error': 'Item not found'}), 404

    db.session.delete(item)
    db.session.commit()
    return jsonify({'success': True, 'id': item_id}), 200

@system_bp.route('/master-data', methods=['DELETE'])
def delete_master_data_by_value():
    """Delete a master data item by section and value."""
    data = request.get_json() or {}
    section = data.get('section')
    value = data.get('value')

    if not section or not value:
        return jsonify({'error': 'Section and value required'}), 400

    items = MasterDataItem.query.filter_by(section=section, value=value).all()
    count = len(items)
    for item in items:
        db.session.delete(item)
    db.session.commit()
    return jsonify({'success': True, 'deleted': count}), 200


# ==================== SETTINGS ENDPOINTS ====================

@system_bp.route('/settings', methods=['GET'])
def get_settings():
    """Return all app settings as key-value pairs."""
    records = AppSetting.query.all()
    settings_map = {r.key: r.value for r in records}
    return jsonify({
        'settings': settings_map,
        'records': [r.to_dict() for r in records]
    }), 200

@system_bp.route('/settings', methods=['POST', 'PUT'])
def update_settings():
    """Save or update one or multiple settings into PostgreSQL."""
    data = request.get_json() or {}
    if not data:
        return jsonify({'error': 'No settings provided'}), 400

    updated = {}
    for key, val in data.items():
        val_str = str(val) if not isinstance(val, str) else val
        setting = AppSetting.query.get(key)
        if setting:
            setting.value = val_str
        else:
            setting = AppSetting(key=key, value=val_str)
            db.session.add(setting)
        updated[key] = val_str

    db.session.commit()
    return jsonify({'success': True, 'updated': updated}), 200


# ==================== MASTER REFERENCE TABLES ====================

@system_bp.route('/platforms', methods=['GET'])
def get_platforms():
    platforms = MasterPlatform.query.all()
    return jsonify([p.to_dict() for p in platforms]), 200

@system_bp.route('/stores', methods=['GET'])
def get_stores():
    stores = MasterStore.query.all()
    return jsonify([s.to_dict() for s in stores]), 200

@system_bp.route('/payment-methods', methods=['GET'])
def get_payment_methods():
    pmethods = MasterPaymentMethod.query.all()
    return jsonify([p.to_dict() for p in pmethods]), 200

@system_bp.route('/bill-categories', methods=['GET'])
def get_bill_categories():
    cats = MasterBillCategory.query.all()
    return jsonify([c.to_dict() for c in cats]), 200

# ==================== USER PROFILE & AUDIT LOGS ====================

@system_bp.route('/profile', methods=['GET'])
def get_profile():
    profile = UserProfile.query.first()
    if not profile:
        profile = UserProfile(
            id='USR001', username='saikiran', display_name='Sai Kiran',
            email='saikiran@ledger-reel.io', currency='INR', currency_symbol='₹', theme='dark-obsidian'
        )
        db.session.add(profile)
        db.session.commit()
    return jsonify(profile.to_dict()), 200

@system_bp.route('/profile', methods=['PUT', 'POST'])
def update_profile():
    data = request.get_json() or {}
    profile = UserProfile.query.first()
    if not profile:
        profile = UserProfile(id='USR001', username='saikiran', display_name='Sai Kiran', email='saikiran@ledger-reel.io')
        db.session.add(profile)

    if 'displayName' in data: profile.display_name = data['displayName']
    if 'email' in data: profile.email = data['email']
    if 'currency' in data: profile.currency = data['currency']
    if 'currencySymbol' in data: profile.currency_symbol = data['currencySymbol']
    if 'theme' in data: profile.theme = data['theme']

    db.session.commit()
    return jsonify(profile.to_dict()), 200

@system_bp.route('/activity', methods=['GET'])
def get_activity_logs():
    logs = ActivityLog.query.order_by(ActivityLog.created_at.desc()).limit(50).all()
    return jsonify([l.to_dict() for l in logs]), 200

@system_bp.route('/reviews', methods=['GET'])
def get_media_reviews():
    reviews = MediaReview.query.order_by(MediaReview.created_at.desc()).all()
    return jsonify([r.to_dict() for r in reviews]), 200


@system_bp.route('/reports/summary', methods=['GET'])
def get_reports_summary():
    """Return live Quarterly, Half-Yearly, and Yearly cross-module report summaries from PostgreSQL."""
    from app.models.bill import BillLog, BillService
    from app.models.game import GamePurchase, OwnedGame
    from app.models.tracker import (
        HollywoodSeries, HollywoodMovie, IndianMovie, IndianSeries,
        WesternAnime, AnimeSeries, AnimeMovie
    )

    year = str(request.args.get('year', '2026'))
    logs = BillLog.query.all()
    svcs = {s.name.lower(): s.category for s in BillService.query.all()}
    purchases = GamePurchase.query.all()
    tracker_models = [HollywoodSeries, HollywoodMovie, IndianMovie, IndianSeries, WesternAnime, AnimeSeries, AnimeMovie]
    tracker_items = []
    for m in tracker_models:
        tracker_items.extend([r.to_dict() for r in m.query.all()])

    def get_q(mo):
        return (mo - 1) // 3 + 1

    def get_h(mo):
        return 1 if mo <= 6 else 2

    def build_buckets(labels, match_fn):
        out = []
        for lbl, idx in labels:
            b_list = [l for l in logs if l.date and l.date.startswith(year) and match_fn(int(l.date[5:7]), idx)]
            g_list = [p for p in purchases if p.date and p.date.startswith(year) and match_fn(int(p.date[5:7]), idx)]
            c_list = [
                t for t in tracker_items
                if (t.get('status') or '').lower() in ('completed', 'watched')
                and t.get('completedDate') and t['completedDate'].startswith(year)
                and match_fn(int(t['completedDate'][5:7]), idx)
            ]
            bills_total = round(sum(l.amount or 0 for l in b_list), 2)
            games_total = round(sum(p.price or 0 for p in g_list), 2)
            out.append({
                'period': lbl,
                'billsTotal': bills_total,
                'gamesTotal': games_total,
                'totalOutflow': round(bills_total + games_total, 2),
                'billsCount': len(b_list),
                'gamesCount': len(g_list),
                'completedTitlesCount': len(c_list),
            })
        return out

    quarterly = build_buckets([('Q1', 1), ('Q2', 2), ('Q3', 3), ('Q4', 4)], lambda m, i: get_q(m) == i)
    half_yearly = build_buckets([('H1', 1), ('H2', 2)], lambda m, i: get_h(m) == i)
    yearly = build_buckets([(f'FY {year}', 1)], lambda m, i: True)

    return jsonify({
        'year': year,
        'quarterly': quarterly,
        'halfYearly': half_yearly,
        'yearly': yearly,
        'ownedGamesCount': OwnedGame.query.count(),
        'servicesCount': len(svcs),
        'trackerCount': len(tracker_items),
    }), 200


# ==================== SUPABASE CLOUD BACKUP ENDPOINTS ====================

def _load_backup_module(module_name, filename):
    import importlib.util
    from pathlib import Path
    script_path = Path(__file__).resolve().parents[3] / 'db' / filename
    spec = importlib.util.spec_from_file_location(module_name, script_path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


@system_bp.route('/backup/supabase/status', methods=['GET'])
def supabase_backup_status():
    """Return Supabase backup status & last backup metadata without exposing credentials."""
    try:
        mod = _load_backup_module('backup_to_supabase', 'backup_to_supabase.py')
        return jsonify(mod.get_backup_status()), 200
    except Exception as e:
        return jsonify({'configured': False, 'online': False, 'message': str(e)}), 500


@system_bp.route('/backup/supabase', methods=['POST'])
def supabase_backup_now():
    """Trigger a full backup from local PostgreSQL (ledger_reel_db) to Supabase."""
    try:
        mod = _load_backup_module('backup_to_supabase', 'backup_to_supabase.py')
        result = mod.run_backup(verbose=False)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@system_bp.route('/backup/supabase/restore', methods=['POST'])
def supabase_restore_now():
    """Restore backed-up tables from Supabase into local PostgreSQL (requires confirm=true)."""
    data = request.get_json() or {}
    if not data.get('confirm'):
        return jsonify({'success': False, 'error': 'Confirmation required to overwrite local database.'}), 400
    try:
        mod = _load_backup_module('restore_from_supabase', 'restore_from_supabase.py')
        result = mod.run_restore(verbose=False)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500
