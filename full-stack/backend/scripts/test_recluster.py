import sys, os
sys.path.insert(0, os.path.abspath('.'))
from app import create_app, db
from sqlalchemy import text

app = create_app()
with app.app_context():
    print("Rewriting indian_movies in physical sequential order...")
    db.session.execute(text("""
        CREATE TEMP TABLE tmp_sort AS 
        SELECT * FROM indian_movies 
        ORDER BY (substring(id from '[0-9]+')::integer);

        TRUNCATE indian_movies;

        INSERT INTO indian_movies 
        SELECT * FROM tmp_sort;

        DROP TABLE tmp_sort;
    """))
    db.session.commit()

    # Now run raw SELECT without ORDER BY (just like pgAdmin 4!)
    rows = db.session.execute(text("SELECT id, title FROM indian_movies LIMIT 10")).fetchall()
    print("Raw SELECT without ORDER BY:")
    for r in rows:
        print(" ", r)
