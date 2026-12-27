import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import inspect, text

db = SQLAlchemy()

def ensure_remark_columns(app):
    """Idempotently ensure remark columns exist on all log/service tables (PostgreSQL & SQLite)."""
    target_tables = ('bill_services', 'bill_logs', 'game_purchases', 'game_play_logs', 'game_dlcs')
    try:
        with app.app_context():
            inspector = inspect(db.engine)
            existing_tables = set(inspector.get_table_names())
            with db.engine.begin() as conn:
                for table in target_tables:
                    if table not in existing_tables:
                        continue
                    cols = {c['name'] for c in inspector.get_columns(table)}
                    if 'remark' not in cols:
                        conn.execute(text(f'ALTER TABLE {table} ADD COLUMN remark TEXT'))
    except Exception as e:
        print(f'[startup migration] Could not verify remark columns: {e}')

def create_app(config_class=None):
    app = Flask(__name__)
    
    if config_class is None:
        from app.config import Config
        app.config.from_object(Config)
    else:
        app.config.from_object(config_class)

    # Enable CORS
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize extensions
    db.init_app(app)

    # Auto-add missing remark columns on startup without touching existing data
    ensure_remark_columns(app)

    # Register blueprints
    from app.routes.tracker import tracker_bp
    from app.routes.bills import bills_bp
    from app.routes.games import games_bp
    from app.routes.system import system_bp

    app.register_blueprint(tracker_bp, url_prefix='/api/tracker')
    app.register_blueprint(bills_bp, url_prefix='/api/bills')
    app.register_blueprint(games_bp, url_prefix='/api/games')
    app.register_blueprint(system_bp, url_prefix='/api')

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'status': 'healthy',
            'service': 'ledger-reel-backend',
            'version': '1.0.0'
        }), 200

    return app
