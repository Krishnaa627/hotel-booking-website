import datetime
from flask import Blueprint, request
from db import query, execute
from helpers import success_response, error_response, admin_required, parse_date

rooms_bp = Blueprint("rooms", __name__)

# Valid room types according to schema ENUM
VALID_ROOM_TYPES = {"Single", "Double", "Deluxe", "Suite"}
VALID_STATUSES = {"available", "maintenance"}

# GET /api/rooms — List rooms with filters (type, max_price, capacity, status)
@rooms_bp.route("/api/rooms", methods=["GET"])
def get_rooms():
    room_type = request.args.get("type")
    max_price = request.args.get("max_price")
    capacity = request.args.get("capacity")
    status = request.args.get("status")

    conditions = []
    params = []

    if room_type:
        conditions.append("type = %s")
        params.append(room_type)

    if max_price:
        try:
            conditions.append("price_per_night <= %s")
            params.append(float(max_price))
        except ValueError:
            return error_response("Invalid max_price value", 400)

    if capacity:
        try:
            conditions.append("capacity >= %s")
            params.append(int(capacity))
        except ValueError:
            return error_response("Invalid capacity value", 400)

    if status:
        if status not in VALID_STATUSES:
            return error_response("Invalid status value (must be 'available' or 'maintenance')", 400)
        conditions.append("status = %s")
        params.append(status)

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""
    sql = f"SELECT * FROM rooms {where_clause} ORDER BY room_number ASC"
    rooms = query(sql, tuple(params))
    return success_response(rooms, 200)

# GET /api/rooms/available — Check room availability for given dates & guests
@rooms_bp.route("/api/rooms/available", methods=["GET"])
def get_available_rooms():
    check_in_str = request.args.get("check_in")
    check_out_str = request.args.get("check_out")
    guests_str = request.args.get("guests")
    room_type = request.args.get("type")
    max_price = request.args.get("max_price")

    if not check_in_str or not check_out_str:
        return error_response("check_in and check_out query parameters are required (YYYY-MM-DD)", 400)

    check_in = parse_date(check_in_str)
    check_out = parse_date(check_out_str)

    if not check_in or not check_out:
        return error_response("Invalid date format. Use YYYY-MM-DD", 400)

    if check_out <= check_in:
        return error_response("check_out date must be strictly after check_in date", 400)

    # Base query: status = 'available' and not overlapping any confirmed or pending reservation
    sql = """
        SELECT * FROM rooms
        WHERE status = 'available'
          AND id NOT IN (
              SELECT room_id FROM reservations
              WHERE status IN ('confirmed', 'pending')
                AND check_in < %s
                AND check_out > %s
          )
    """
    params = [check_out.isoformat(), check_in.isoformat()]

    if guests_str:
        try:
            guests = int(guests_str)
            if guests < 1:
                return error_response("guests must be at least 1", 400)
            sql += " AND capacity >= %s"
            params.append(guests)
        except ValueError:
            return error_response("Invalid guests parameter", 400)

    if room_type:
        sql += " AND type = %s"
        params.append(room_type)

    if max_price:
        try:
            sql += " AND price_per_night <= %s"
            params.append(float(max_price))
        except ValueError:
            return error_response("Invalid max_price parameter", 400)

    sql += " ORDER BY price_per_night ASC, room_number ASC"
    available_rooms = query(sql, tuple(params))
    return success_response(available_rooms, 200)

# GET /api/rooms/<id>/booked-dates — Return booked dates for calendar
@rooms_bp.route("/api/rooms/<int:room_id>/booked-dates", methods=["GET"])
def get_booked_dates(room_id):
    # Verify room exists
    room = query("SELECT id, room_number FROM rooms WHERE id = %s", (room_id,), fetchone=True)
    if not room:
        return error_response("Room not found", 404)

    # Fetch all active reservations for this room
    sql = """
        SELECT check_in, check_out, status
        FROM reservations
        WHERE room_id = %s
          AND status IN ('confirmed', 'pending')
        ORDER BY check_in ASC
    """
    reservations = query(sql, (room_id,))

    # Expand reservation date ranges into individual booked date strings
    booked_dates_set = set()
    ranges = []

    for r in reservations:
        c_in = r["check_in"] if isinstance(r["check_in"], datetime.date) else parse_date(r["check_in"])
        c_out = r["check_out"] if isinstance(r["check_out"], datetime.date) else parse_date(r["check_out"])

        if c_in and c_out:
            ranges.append({
                "check_in": c_in.isoformat(),
                "check_out": c_out.isoformat(),
                "status": r["status"]
            })
            curr = c_in
            # Room is occupied up to the day before checkout (checkout frees room for afternoon check-in)
            while curr < c_out:
                booked_dates_set.add(curr.isoformat())
                curr += datetime.timedelta(days=1)

    return success_response({
        "room_id": room_id,
        "room_number": room["room_number"],
        "booked_ranges": ranges,
        "booked_dates": sorted(list(booked_dates_set))
    }, 200)

# GET /api/rooms/<id> — Get single room details
@rooms_bp.route("/api/rooms/<int:room_id>", methods=["GET"])
def get_room(room_id):
    room = query("SELECT * FROM rooms WHERE id = %s", (room_id,), fetchone=True)
    if not room:
        return error_response("Room not found", 404)
    return success_response(room, 200)

# POST /api/rooms — Create a room (Admin only)
@rooms_bp.route("/api/rooms", methods=["POST"])
@admin_required
def create_room():
    data = request.get_json() or {}
    room_number = str(data.get("room_number", "")).strip()
    room_type = data.get("type")
    price = data.get("price_per_night")
    capacity = data.get("capacity", 1)
    status = data.get("status", "available")
    description = data.get("description", "")
    image_url = data.get("image_url", None)

    # Validation
    if not room_number:
        return error_response("room_number is required", 400)
    if room_type not in VALID_ROOM_TYPES:
        return error_response(f"type must be one of: {', '.join(sorted(VALID_ROOM_TYPES))}", 400)
    try:
        price = float(price)
        if price <= 0:
            return error_response("price_per_night must be greater than 0", 400)
    except (TypeError, ValueError):
        return error_response("Valid price_per_night is required", 400)

    try:
        capacity = int(capacity)
        if capacity < 1:
            return error_response("capacity must be at least 1", 400)
    except (TypeError, ValueError):
        return error_response("capacity must be an integer", 400)

    if status not in VALID_STATUSES:
        return error_response("status must be 'available' or 'maintenance'", 400)

    # Check for unique room_number
    existing = query("SELECT id FROM rooms WHERE room_number = %s", (room_number,), fetchone=True)
    if existing:
        return error_response(f"Room number '{room_number}' already exists", 409)

    sql = """
        INSERT INTO rooms (room_number, type, price_per_night, capacity, status, description, image_url)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """
    new_id = execute(sql, (room_number, room_type, price, capacity, status, description, image_url))
    new_room = query("SELECT * FROM rooms WHERE id = %s", (new_id,), fetchone=True)
    return success_response(new_room, 201)

# PUT /api/rooms/<id> — Update a room (Admin only)
@rooms_bp.route("/api/rooms/<int:room_id>", methods=["PUT"])
@admin_required
def update_room(room_id):
    existing = query("SELECT * FROM rooms WHERE id = %s", (room_id,), fetchone=True)
    if not existing:
        return error_response("Room not found", 404)

    data = request.get_json() or {}
    room_number = str(data.get("room_number", existing["room_number"])).strip()
    room_type = data.get("type", existing["type"])
    price = data.get("price_per_night", existing["price_per_night"])
    capacity = data.get("capacity", existing["capacity"])
    status = data.get("status", existing["status"])
    description = data.get("description", existing["description"])
    image_url = data.get("image_url", existing["image_url"])

    # Validation
    if not room_number:
        return error_response("room_number cannot be empty", 400)
    if room_type not in VALID_ROOM_TYPES:
        return error_response(f"type must be one of: {', '.join(sorted(VALID_ROOM_TYPES))}", 400)
    try:
        price = float(price)
        if price <= 0:
            return error_response("price_per_night must be greater than 0", 400)
    except (TypeError, ValueError):
        return error_response("price_per_night must be a valid number", 400)

    try:
        capacity = int(capacity)
        if capacity < 1:
            return error_response("capacity must be at least 1", 400)
    except (TypeError, ValueError):
        return error_response("capacity must be an integer", 400)

    if status not in VALID_STATUSES:
        return error_response("status must be 'available' or 'maintenance'", 400)

    # Check unique room_number constraint
    duplicate = query("SELECT id FROM rooms WHERE room_number = %s AND id != %s", (room_number, room_id), fetchone=True)
    if duplicate:
        return error_response(f"Room number '{room_number}' is already in use", 409)

    sql = """
        UPDATE rooms
        SET room_number=%s, type=%s, price_per_night=%s, capacity=%s, status=%s, description=%s, image_url=%s
        WHERE id=%s
    """
    execute(sql, (room_number, room_type, price, capacity, status, description, image_url, room_id))
    updated_room = query("SELECT * FROM rooms WHERE id = %s", (room_id,), fetchone=True)
    return success_response(updated_room, 200)

# DELETE /api/rooms/<id> — Delete a room (Admin only)
@rooms_bp.route("/api/rooms/<int:room_id>", methods=["DELETE"])
@admin_required
def delete_room(room_id):
    existing = query("SELECT id FROM rooms WHERE id = %s", (room_id,), fetchone=True)
    if not existing:
        return error_response("Room not found", 404)

    # Check foreign key reference in reservations table
    res_count = query("SELECT COUNT(*) AS cnt FROM reservations WHERE room_id = %s", (room_id,), fetchone=True)
    if res_count and res_count["cnt"] > 0:
        return error_response("Cannot delete room: it has existing reservations", 400)

    execute("DELETE FROM rooms WHERE id = %s", (room_id,))
    return success_response({"message": "Room deleted successfully"}, 200)
