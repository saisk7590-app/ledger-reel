import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'ledger-reel-dev-secret-key-replace-in-prod')
    
    # Default to sqlite database in full-stack/db/ledger_reel.db
    DEFAULT_DB_PATH = BASE_DIR.parent / 'db' / 'ledger_reel.db'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL', f'sqlite:///{DEFAULT_DB_PATH}')
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    JSON_SORT_KEYS = False
