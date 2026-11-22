from flask import Blueprint, jsonify, request
from db import query, execute

bookings_bp = Blueprint("bookings", __name__)

# GET /api/bookings  — list all bookings (joins room and customer)
@bookings_bp.route("/api/bookings", methods=["GET"])
def get_bookings():
    sql = """
        SELECT b.*, r.room_number, r.room_type, c.name AS customer_name
        FROM bookings b
        JOIN rooms     r ON b.room_id     = r.id
        JOIN customers c ON b.customer_id = c.id
        ORDER BY b.created_at DESC
    """
    bookings = query(sql)
    return jsonify(bookings)

# GET /api/bookings/<id>  — single booking
@bookings_bp.route("/api/bookings/<int:booking_id>", methods=["GET"])
def get_booking(booking_id):
    sql = """
        SELECT b.*, r.room_number, r.room_type, c.name AS customer_name
        FROM bookings b
        JOIN rooms     r ON b.room_id     = r.id
        JOIN customers c ON b.customer_id = c.id
        WHERE b.id = %s
    """
    booking = query(sql, (booking_id,), fetchone=True)
    if not booking:
        return jsonify({"error": "Booking not found"}), 404
    return jsonify(booking)

# POST /api/bookings  — create a new booking
@bookings_bp.route("/api/bookings", methods=["POST"])
def add_booking():
    data = request.get_json()
    sql = """
        INSERT INTO bookings (customer_id, room_id, check_in, check_out, total_amount, status)
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    new_id = execute(sql, (
        data["customer_id"],
        data["room_id"],
        data["check_in"],
        data["check_out"],
        data["total_amount"],
        data.get("status", "confirmed"),
    ))
    # Mark the room as occupied
    execute("UPDATE rooms SET status='occupied' WHERE id=%s", (data["room_id"],))
    return jsonify({"message": "Booking created", "id": new_id}), 201

# PUT /api/bookings/<id>  — update a booking status
@bookings_bp.route("/api/bookings/<int:booking_id>", methods=["PUT"])
def update_booking(booking_id):
    data = request.get_json()
    execute(
        "UPDATE bookings SET status=%s WHERE id=%s",
        (data["status"], booking_id)
    )
    # If checked out, free the room
    if data["status"] == "checked_out":
        booking = query("SELECT room_id FROM bookings WHERE id=%s", (booking_id,), fetchone=True)
        if booking:
            execute("UPDATE rooms SET status='available' WHERE id=%s", (booking["room_id"],))
    return jsonify({"message": "Booking updated"})

# DELETE /api/bookings/<id>  — cancel a booking
@bookings_bp.route("/api/bookings/<int:booking_id>", methods=["DELETE"])
def delete_booking(booking_id):
    # Free the room before deleting
    booking = query("SELECT room_id FROM bookings WHERE id=%s", (booking_id,), fetchone=True)
    if booking:
        execute("UPDATE rooms SET status='available' WHERE id=%s", (booking["room_id"],))
    execute("DELETE FROM bookings WHERE id=%s", (booking_id,))
    return jsonify({"message": "Booking cancelled"})
