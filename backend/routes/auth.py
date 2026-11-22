from flask import Blueprint, jsonify, request, session
from db import query, execute
import hashlib

auth_bp = Blueprint("auth", __name__)

def hash_password(password):
    """Simple SHA-256 hash. Use bcrypt in production."""
    return hashlib.sha256(password.encode()).hexdigest()

# POST /api/auth/register  — create an admin user
@auth_bp.route("/api/auth/register", methods=["POST"])
def register():
    data = request.get_json()
    # Check if username already exists
    existing = query("SELECT id FROM users WHERE username=%s", (data["username"],), fetchone=True)
    if existing:
        return jsonify({"error": "Username already taken"}), 409

    new_id = execute(
        "INSERT INTO users (username, password_hash, role) VALUES (%s, %s, %s)",
        (data["username"], hash_password(data["password"]), data.get("role", "staff"))
    )
    return jsonify({"message": "User created", "id": new_id}), 201

# POST /api/auth/login  — log in
@auth_bp.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json()
    user = query(
        "SELECT * FROM users WHERE username=%s AND password_hash=%s",
        (data["username"], hash_password(data["password"])),
        fetchone=True
    )
    if not user:
        return jsonify({"error": "Invalid username or password"}), 401

    # Save user info in the server session
    session["user_id"]   = user["id"]
    session["username"]  = user["username"]
    session["role"]      = user["role"]

    return jsonify({
        "message":  "Logged in",
        "username": user["username"],
        "role":     user["role"],
    })

# POST /api/auth/logout  — log out
@auth_bp.route("/api/auth/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out"})

# GET /api/auth/me  — who is currently logged in?
@auth_bp.route("/api/auth/me", methods=["GET"])
def me():
    if "user_id" not in session:
        return jsonify({"error": "Not logged in"}), 401
    return jsonify({
        "user_id":  session["user_id"],
        "username": session["username"],
        "role":     session["role"],
    })
