from flask import Blueprint, request
from db import query
from helpers import success_response, error_response

payments_bp = Blueprint("payments", __name__)

VALID_STATUSES = {"paid", "pending", "refunded"}
VALID_METHODS = {"card", "upi", "cash"}

# GET /api/payments — List payments with optional filters
@payments_bp.route("/api/payments", methods=["GET"])
def get_payments():
    reservation_id = request.args.get("reservation_id")
    status = request.args.get("status")
    method = request.args.get("method")

    conditions = []
    params = []

    if reservation_id:
        conditions.append("p.reservation_id = %s")
        params.append(reservation_id)

    if status:
        if status not in VALID_STATUSES:
            return error_response(f"Invalid status. Must be one of: {', '.join(sorted(VALID_STATUSES))}", 400)
        conditions.append("p.status = %s")
        params.append(status)

    if method:
        if method not in VALID_METHODS:
            return error_response(f"Invalid method. Must be one of: {', '.join(sorted(VALID_METHODS))}", 400)
        conditions.append("p.method = %s")
        params.append(method)

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    sql = f"""
        SELECT p.*,
               r.booking_code, r.check_in, r.check_out, r.total_amount AS reservation_total,
               c.full_name AS customer_name, c.email AS customer_email,
               rm.room_number, rm.type AS room_type
        FROM payments p
        JOIN reservations r ON p.reservation_id = r.id
        JOIN customers c ON r.customer_id = c.id
        JOIN rooms rm ON r.room_id = rm.id
        {where_clause}
        ORDER BY p.paid_at DESC, p.id DESC
    """
    payments = query(sql, tuple(params))
    return success_response(payments, 200)

# GET /api/payments/<id> — Get single payment by ID
@payments_bp.route("/api/payments/<int:payment_id>", methods=["GET"])
def get_payment(payment_id):
    sql = """
        SELECT p.*,
               r.booking_code, r.check_in, r.check_out, r.total_amount AS reservation_total,
               c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
               rm.room_number, rm.type AS room_type
        FROM payments p
        JOIN reservations r ON p.reservation_id = r.id
        JOIN customers c ON r.customer_id = c.id
        JOIN rooms rm ON r.room_id = rm.id
        WHERE p.id = %s
    """
    payment = query(sql, (payment_id,), fetchone=True)
    if not payment:
        return error_response("Payment not found", 404)
    return success_response(payment, 200)
