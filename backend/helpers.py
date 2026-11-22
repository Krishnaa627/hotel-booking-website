import datetime
import decimal
from functools import wraps
from flask import session, request, jsonify, g
from flask.json.provider import DefaultJSONProvider
from itsdangerous import URLSafeTimedSerializer
import config

# Token serializer using Flask secret key
serializer = URLSafeTimedSerializer(config.SECRET_KEY)

class CustomJSONProvider(DefaultJSONProvider):
    """
    Custom JSON provider for Flask 3.
    Formats dates as YYYY-MM-DD and Decimals as floats so frontend gets clean JSON.
    """
    def default(self, obj):
        if isinstance(obj, datetime.date) and not isinstance(obj, datetime.datetime):
            return obj.isoformat()
        if isinstance(obj, datetime.datetime):
            return obj.strftime("%Y-%m-%d %H:%M:%S")
        if isinstance(obj, decimal.Decimal):
            return float(obj)
        return super().default(obj)

def success_response(data=None, status_code=200):
    """Standard success response: {'success': True, 'data': ...}"""
    return jsonify({"success": True, "data": data}), status_code

def error_response(message="An error occurred", status_code=400):
    """Standard error response: {'success': False, 'error': message}"""
    return jsonify({"success": False, "error": str(message)}), status_code

def generate_token(admin_id, username):
    """Generate a signed auth token valid across restarts."""
    return serializer.dumps({"admin_id": admin_id, "username": username}, salt="admin-auth")

def verify_token(token, max_age=86400 * 7):
    """Verify signed token (defaults to 7 days validity)."""
    try:
        return serializer.loads(token, salt="admin-auth", max_age=max_age)
    except Exception:
        return None

def get_current_admin():
    """
    Identify logged-in admin from Flask session or Authorization Bearer header.
    Returns dict {'id': int, 'username': str} or None.
    """
    # 1. Check Flask session
    if session.get("admin_id"):
        return {"id": session.get("admin_id"), "username": session.get("username")}

    # 2. Check Authorization header (Bearer <token>)
    auth_header = request.headers.get("Authorization")
    if auth_header:
        parts = auth_header.split(" ")
        raw_token = parts[1] if len(parts) == 2 and parts[0].lower() == "bearer" else parts[0]
        data = verify_token(raw_token)
        if data:
            return {"id": data["admin_id"], "username": data["username"]}

    # 3. Check X-Auth-Token header
    token = request.headers.get("X-Auth-Token")
    if token:
        data = verify_token(token)
        if data:
            return {"id": data["admin_id"], "username": data["username"]}

    return None

def admin_required(f):
    """Decorator to protect admin-only routes."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        admin = get_current_admin()
        if not admin:
            return error_response("Unauthorized: admin login required", 401)
        g.admin = admin
        return f(*args, **kwargs)
    return decorated_function

def parse_date(date_str):
    """Parse 'YYYY-MM-DD' string to datetime.date object. Returns None on error."""
    if not date_str:
        return None
    try:
        return datetime.date.fromisoformat(str(date_str).strip())
    except (ValueError, TypeError):
        return None
