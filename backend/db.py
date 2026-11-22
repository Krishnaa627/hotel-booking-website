import mysql.connector
from config import DB_CONFIG

def get_connection():
    """
    Opens and returns a new MySQL connection.
    Call this at the start of every route that needs the database.
    """
    conn = mysql.connector.connect(**DB_CONFIG)
    return conn

def query(sql, params=(), fetchone=False):
    """
    Helper: run a SELECT and return results.
    - sql      : SQL string with %s placeholders
    - params   : tuple of values to substitute
    - fetchone : True → return one row dict, False → return list of dicts
    """
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)   # rows come back as dicts
    cursor.execute(sql, params)
    result = cursor.fetchone() if fetchone else cursor.fetchall()
    cursor.close()
    conn.close()
    return result

def execute(sql, params=()):
    """
    Helper: run INSERT / UPDATE / DELETE.
    Returns the lastrowid (useful after INSERT).
    """
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(sql, params)
    conn.commit()
    last_id = cursor.lastrowid
    cursor.close()
    conn.close()
    return last_id
