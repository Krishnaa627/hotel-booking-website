from flask import Blueprint, request, session
from werkzeug.security import check_password_hash
from db import query
from helpers import success_response, error_response, generate_token, admin_required, get_current_admin

auth_bp = Blueprint("auth", __name__)

# POST /api/auth/login — Admin login
@auth_bp.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username or not password:
        return error_response("Username and password are required", 400)

    # Query the admins table
    admin = query("SELECT * FROM admins WHERE username = %s", (username,), fetchone=True)
    if not admin or not check_password_hash(admin["password_hash"], password):
        return error_response("Invalid username or password", 401)

    # Start a fresh session after authentication.
    session.clear()
    session["admin_id"] = admin["id"]
    session["username"] = admin["username"]
    token = generate_token(admin["id"], admin["username"])

    return success_response({
        "token": token,
        "admin": {
            "id": admin["id"],
            "username": admin["username"]
        },
        "message": "Logged in successfully"
    }, 200)

# POST /api/auth/logout — Admin logout
@auth_bp.route("/api/auth/logout", methods=["POST"])
def logout():
    session.clear()
    return success_response({"message": "Logged out successfully"}, 200)

# GET /api/auth/me — Return current logged-in admin
@auth_bp.route("/api/auth/me", methods=["GET"])
def me():
    admin = get_current_admin()
    if not admin:
        return error_response("Not authenticated", 401)
    return success_response({"id": admin["id"], "username": admin["username"]}, 200)

# GET /api/admin/stats — Dashboard summary metrics
@auth_bp.route("/api/admin/stats", methods=["GET"])
@admin_required
def admin_stats():
    # 1. Total bookings count
    res_count = query("SELECT COUNT(*) AS total FROM reservations", fetchone=True)
    total_bookings = res_count["total"] if res_count else 0

    # 2. Revenue: sum of paid payments
    rev_row = query("SELECT COALESCE(SUM(amount), 0) AS total_revenue FROM payments WHERE status = 'paid'", fetchone=True)
    revenue = float(rev_row["total_revenue"]) if rev_row else 0.0

    # 3. Available rooms count
    rooms_row = query("SELECT COUNT(*) AS available_count FROM rooms WHERE status = 'available'", fetchone=True)
    available_rooms = rooms_row["available_count"] if rooms_row else 0

    # 4. Confirmed stays count
    conf_row = query("SELECT COUNT(*) AS confirmed_count FROM reservations WHERE status = 'confirmed'", fetchone=True)
    confirmed_stays = conf_row["confirmed_count"] if conf_row else 0

    # 5. 5 latest reservations joined with customer name and room number
    latest_sql = """
        SELECT r.id, r.booking_code, r.check_in, r.check_out, r.guests,
               r.total_amount, r.status, r.created_at,
               c.full_name AS customer_name, c.email AS customer_email,
               rm.room_number, rm.type AS room_type
        FROM reservations r
        JOIN customers c ON r.customer_id = c.id
        JOIN rooms rm ON r.room_id = rm.id
        ORDER BY r.created_at DESC, r.id DESC
        LIMIT 5
    """
    latest_reservations = query(latest_sql)

    return success_response({
        "total_bookings": int(total_bookings or 0),
        "total_revenue": float(revenue or 0),
        "revenue": float(revenue or 0),
        "available_rooms": int(available_rooms or 0),
        "confirmed_stays": int(confirmed_stays or 0),
        "latest_reservations": latest_reservations
    }, 200)
