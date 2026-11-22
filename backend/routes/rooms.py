from flask import Blueprint, jsonify, request
from db import query, execute

rooms_bp = Blueprint("rooms", __name__)

# GET /api/rooms  — list all rooms
@rooms_bp.route("/api/rooms", methods=["GET"])
def get_rooms():
    rooms = query("SELECT * FROM rooms ORDER BY room_number")
    return jsonify(rooms)

# GET /api/rooms/<id>  — single room
@rooms_bp.route("/api/rooms/<int:room_id>", methods=["GET"])
def get_room(room_id):
    room = query("SELECT * FROM rooms WHERE id = %s", (room_id,), fetchone=True)
    if not room:
        return jsonify({"error": "Room not found"}), 404
    return jsonify(room)

# POST /api/rooms  — add a new room
@rooms_bp.route("/api/rooms", methods=["POST"])
def add_room():
    data = request.get_json()
    sql = """
        INSERT INTO rooms (room_number, room_type, price_per_night, status, description)
        VALUES (%s, %s, %s, %s, %s)
    """
    new_id = execute(sql, (
        data["room_number"],
        data["room_type"],
        data["price_per_night"],
        data.get("status", "available"),
        data.get("description", ""),
    ))
    return jsonify({"message": "Room added", "id": new_id}), 201

# PUT /api/rooms/<id>  — update a room
@rooms_bp.route("/api/rooms/<int:room_id>", methods=["PUT"])
def update_room(room_id):
    data = request.get_json()
    sql = """
        UPDATE rooms
        SET room_number=%s, room_type=%s, price_per_night=%s, status=%s, description=%s
        WHERE id=%s
    """
    execute(sql, (
        data["room_number"],
        data["room_type"],
        data["price_per_night"],
        data["status"],
        data.get("description", ""),
        room_id,
    ))
    return jsonify({"message": "Room updated"})

# DELETE /api/rooms/<id>  — remove a room
@rooms_bp.route("/api/rooms/<int:room_id>", methods=["DELETE"])
def delete_room(room_id):
    execute("DELETE FROM rooms WHERE id = %s", (room_id,))
    return jsonify({"message": "Room deleted"})
