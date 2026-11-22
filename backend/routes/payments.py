from flask import Blueprint, jsonify, request
from db import query, execute

payments_bp = Blueprint("payments", __name__)

# GET /api/payments  — list all payments
@payments_bp.route("/api/payments", methods=["GET"])
def get_payments():
    sql = """
        SELECT p.*, b.check_in, b.check_out, c.name AS customer_name
        FROM payments p
        JOIN bookings  b ON p.booking_id  = b.id
        JOIN customers c ON b.customer_id = c.id
        ORDER BY p.paid_at DESC
    """
    payments = query(sql)
    return jsonify(payments)

# GET /api/payments/<id>  — single payment
@payments_bp.route("/api/payments/<int:payment_id>", methods=["GET"])
def get_payment(payment_id):
    payment = query("SELECT * FROM payments WHERE id=%s", (payment_id,), fetchone=True)
    if not payment:
        return jsonify({"error": "Payment not found"}), 404
    return jsonify(payment)

# POST /api/payments  — record a payment
@payments_bp.route("/api/payments", methods=["POST"])
def add_payment():
    data = request.get_json()
    sql = """
        INSERT INTO payments (booking_id, amount, method, status)
        VALUES (%s, %s, %s, %s)
    """
    new_id = execute(sql, (
        data["booking_id"],
        data["amount"],
        data.get("method", "cash"),
        data.get("status", "paid"),
    ))
    return jsonify({"message": "Payment recorded", "id": new_id}), 201
