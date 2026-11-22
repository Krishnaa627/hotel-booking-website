import datetime
import re
from flask import Blueprint, request
from db import query, execute
from helpers import success_response, error_response, parse_date, admin_required

bookings_bp = Blueprint("bookings", __name__)

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_STATUSES = {"pending", "confirmed", "cancelled", "completed"}
VALID_PAY_METHODS = {"card", "upi", "cash"}

def generate_next_booking_code(year):
    """
    Generates a unique booking code like HB-2026-0011.
    Finds the highest sequence number for the given year and increments it.
    """
    prefix = f"HB-{year}-"
    # Find the latest booking code for this year
    last_res = query(
        "SELECT booking_code FROM reservations WHERE booking_code LIKE %s ORDER BY id DESC LIMIT 1",
        (f"{prefix}%",),
        fetchone=True
    )
    if last_res and last_res.get("booking_code"):
        try:
            last_seq = int(last_res["booking_code"].split("-")[-1])
            next_seq = last_seq + 1
        except (ValueError, IndexError):
            next_seq = 1
    else:
        next_seq = 1

    # Ensure uniqueness in case of gaps or manual entries
    candidate = f"{prefix}{next_seq:04d}"
    while query("SELECT id FROM reservations WHERE booking_code = %s", (candidate,), fetchone=True):
        next_seq += 1
        candidate = f"{prefix}{next_seq:04d}"

    return candidate

def find_reservation(identifier):
    """Find reservation by integer id or string booking_code."""
    if str(identifier).isdigit():
        return query("SELECT * FROM reservations WHERE id = %s", (int(identifier),), fetchone=True)
    return query("SELECT * FROM reservations WHERE booking_code = %s", (str(identifier),), fetchone=True)

# ─────────────────────────────────────────────────────────────
# LIST RESERVATIONS: GET /api/reservations & GET /api/bookings
# ─────────────────────────────────────────────────────────────
@bookings_bp.route("/api/reservations", methods=["GET"])
@bookings_bp.route("/api/bookings", methods=["GET"])
def get_reservations():
    status = request.args.get("status")
    customer_id = request.args.get("customer_id")
    room_id = request.args.get("room_id")
    from_date = request.args.get("from_date")
    to_date = request.args.get("to_date")
    search = request.args.get("search", "").strip()

    conditions = []
    params = []

    if status:
        if status not in VALID_STATUSES:
            return error_response(f"Invalid status. Must be one of: {', '.join(sorted(VALID_STATUSES))}", 400)
        conditions.append("r.status = %s")
        params.append(status)

    if customer_id:
        conditions.append("r.customer_id = %s")
        params.append(customer_id)

    if room_id:
        conditions.append("r.room_id = %s")
        params.append(room_id)

    if from_date:
        parsed_from = parse_date(from_date)
        if parsed_from:
            conditions.append("r.check_in >= %s")
            params.append(parsed_from.isoformat())

    if to_date:
        parsed_to = parse_date(to_date)
        if parsed_to:
            conditions.append("r.check_out <= %s")
            params.append(parsed_to.isoformat())

    if search:
        term = f"%{search}%"
        conditions.append("(r.booking_code LIKE %s OR c.full_name LIKE %s OR c.email LIKE %s)")
        params.extend([term, term, term])

    where_clause = f"WHERE {' AND '.join(conditions)}" if conditions else ""

    sql = f"""
        SELECT r.*,
               c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
               rm.room_number, rm.type AS room_type, rm.price_per_night, rm.image_url
        FROM reservations r
        JOIN customers c ON r.customer_id = c.id
        JOIN rooms rm ON r.room_id = rm.id
        {where_clause}
        ORDER BY r.created_at DESC, r.id DESC
    """
    reservations = query(sql, tuple(params))
    return success_response(reservations, 200)

# ─────────────────────────────────────────────────────────────
# GET SINGLE RESERVATION: GET /api/reservations/<id_or_code>
# ─────────────────────────────────────────────────────────────
@bookings_bp.route("/api/reservations/<identifier>", methods=["GET"])
@bookings_bp.route("/api/bookings/<identifier>", methods=["GET"])
def get_reservation(identifier):
    sql = """
        SELECT r.*,
               c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone, c.id_proof,
               rm.room_number, rm.type AS room_type, rm.price_per_night, rm.capacity, rm.description AS room_description, rm.image_url
        FROM reservations r
        JOIN customers c ON r.customer_id = c.id
        JOIN rooms rm ON r.room_id = rm.id
        WHERE r.id = %s OR r.booking_code = %s
    """
    res = query(sql, (int(identifier) if str(identifier).isdigit() else 0, str(identifier)), fetchone=True)
    if not res:
        return error_response("Reservation not found", 404)

    # Include related payment records
    payments = query("SELECT * FROM payments WHERE reservation_id = %s ORDER BY paid_at DESC, id DESC", (res["id"],))
    res["payments"] = payments

    return success_response(res, 200)

# ─────────────────────────────────────────────────────────────
# CREATE RESERVATION: POST /api/reservations & POST /api/bookings
# ─────────────────────────────────────────────────────────────
@bookings_bp.route("/api/reservations", methods=["POST"])
@bookings_bp.route("/api/bookings", methods=["POST"])
def create_reservation():
    data = request.get_json() or {}

    room_id = data.get("room_id")
    check_in_str = data.get("check_in")
    check_out_str = data.get("check_out")
    guests = data.get("guests", 1)

    # 1. Validate dates
    if not check_in_str or not check_out_str:
        return error_response("check_in and check_out are required (YYYY-MM-DD)", 400)

    check_in = parse_date(check_in_str)
    check_out = parse_date(check_out_str)
    if not check_in or not check_out:
        return error_response("Invalid date format. Use YYYY-MM-DD", 400)

    if check_out <= check_in:
        return error_response("check_out date must be strictly after check_in date", 400)

    # 2. Validate guests
    try:
        guests = int(guests)
        if guests < 1:
            return error_response("guests must be at least 1", 400)
    except (TypeError, ValueError):
        return error_response("Invalid guests count", 400)

    # 3. Validate Room
    if not room_id:
        return error_response("room_id is required", 400)
    room = query("SELECT * FROM rooms WHERE id = %s", (room_id,), fetchone=True)
    if not room:
        return error_response("Room not found", 404)
    if room["status"] != "available":
        return error_response(f"Room {room['room_number']} is currently under {room['status']}", 400)
    if guests > room["capacity"]:
        return error_response(f"Number of guests ({guests}) exceeds room capacity ({room['capacity']})", 400)

    # 4. Check Availability (blocks double booking)
    overlap_sql = """
        SELECT id FROM reservations
        WHERE room_id = %s
          AND status IN ('confirmed', 'pending')
          AND check_in < %s
          AND check_out > %s
    """
    conflict = query(overlap_sql, (room_id, check_out.isoformat(), check_in.isoformat()), fetchone=True)
    if conflict:
        return error_response("Room is already reserved for the selected dates. Please choose different dates or another room.", 409)

    # 5. Create or reuse Customer by email
    customer_id = data.get("customer_id")
    if not customer_id:
        email = str(data.get("email", "")).strip().lower()
        full_name = str(data.get("full_name", "")).strip()
        phone = str(data.get("phone", "")).strip() or None
        id_proof = str(data.get("id_proof", "")).strip() or None

        if not email or not EMAIL_REGEX.match(email):
            return error_response("A valid customer email is required", 400)
        if not full_name:
            return error_response("Customer full_name is required", 400)

        existing_cust = query("SELECT id FROM customers WHERE email = %s", (email,), fetchone=True)
        if existing_cust:
            customer_id = existing_cust["id"]
            # Optionally update phone/id_proof if previously missing
            if phone or id_proof:
                execute(
                    "UPDATE customers SET phone = COALESCE(%s, phone), id_proof = COALESCE(%s, id_proof) WHERE id = %s",
                    (phone, id_proof, customer_id)
                )
        else:
            customer_id = execute(
                "INSERT INTO customers (full_name, email, phone, id_proof) VALUES (%s, %s, %s, %s)",
                (full_name, email, phone, id_proof)
            )
    else:
        # Verify customer_id exists
        cust = query("SELECT id FROM customers WHERE id = %s", (customer_id,), fetchone=True)
        if not cust:
            return error_response("Customer not found", 404)

    # 6. Calculate nights x price + 12% tax
    nights = (check_out - check_in).days
    price_per_night = float(room["price_per_night"])
    subtotal = round(nights * price_per_night, 2)
    tax_amount = round(subtotal * 0.12, 2)
    total_amount = round(subtotal + tax_amount, 2)

    # 7. Generate booking_code like HB-2026-0011
    year = check_in.year
    booking_code = generate_next_booking_code(year)

    # 8. Insert reservation with status = 'pending'
    ins_sql = """
        INSERT INTO reservations (booking_code, customer_id, room_id, check_in, check_out, guests, total_amount, status)
        VALUES (%s, %s, %s, %s, %s, %s, %s, 'pending')
    """
    new_res_id = execute(ins_sql, (
        booking_code,
        customer_id,
        room_id,
        check_in.isoformat(),
        check_out.isoformat(),
        guests,
        total_amount
    ))

    # Fetch created reservation with room and customer details
    created_res = query("""
        SELECT r.*,
               c.full_name AS customer_name, c.email AS customer_email, c.phone AS customer_phone,
               rm.room_number, rm.type AS room_type, rm.price_per_night
        FROM reservations r
        JOIN customers c ON r.customer_id = c.id
        JOIN rooms rm ON r.room_id = rm.id
        WHERE r.id = %s
    """, (new_res_id,), fetchone=True)

    created_res["nights"] = nights
    created_res["subtotal"] = subtotal
    created_res["tax_amount"] = tax_amount

    return success_response(created_res, 201)

# ─────────────────────────────────────────────────────────────
# CONFIRM RESERVATION: POST /api/reservations/<identifier>/confirm
# ─────────────────────────────────────────────────────────────
@bookings_bp.route("/api/reservations/<identifier>/confirm", methods=["POST"])
@bookings_bp.route("/api/bookings/<identifier>/confirm", methods=["POST"])
def confirm_reservation(identifier):
    res = find_reservation(identifier)
    if not res:
        return error_response("Reservation not found", 404)

    if res["status"] == "confirmed":
        return error_response("Reservation is already confirmed", 400)
    if res["status"] == "cancelled":
        return error_response("Cannot confirm a cancelled reservation", 400)

    data = request.get_json() or {}
    method = data.get("method", "card")
    if method not in VALID_PAY_METHODS:
        return error_response(f"Invalid payment method. Must be one of: {', '.join(sorted(VALID_PAY_METHODS))}", 400)

    amount = float(data.get("amount", res["total_amount"]))
    if amount <= 0:
        return error_response("Payment amount must be greater than 0", 400)

    # 1. Record payment in payments table
    pay_sql = """
        INSERT INTO payments (reservation_id, amount, method, status, paid_at)
        VALUES (%s, %s, %s, 'paid', NOW())
    """
    payment_id = execute(pay_sql, (res["id"], amount, method))

    # 2. Update reservation status to confirmed
    execute("UPDATE reservations SET status = 'confirmed' WHERE id = %s", (res["id"],))

    # Fetch updated records
    updated_res = query("SELECT * FROM reservations WHERE id = %s", (res["id"],), fetchone=True)
    payment_rec = query("SELECT * FROM payments WHERE id = %s", (payment_id,), fetchone=True)

    return success_response({
        "message": "Reservation confirmed and payment recorded successfully",
        "reservation": updated_res,
        "payment": payment_rec
    }, 200)

# ─────────────────────────────────────────────────────────────
# CANCEL RESERVATION: POST /api/reservations/<identifier>/cancel
# (Also handles DELETE /api/reservations/<identifier>)
# ─────────────────────────────────────────────────────────────
@bookings_bp.route("/api/reservations/<identifier>/cancel", methods=["POST"])
@bookings_bp.route("/api/bookings/<identifier>/cancel", methods=["POST"])
@bookings_bp.route("/api/reservations/<identifier>", methods=["DELETE"])
@bookings_bp.route("/api/bookings/<identifier>", methods=["DELETE"])
def cancel_reservation(identifier):
    res = find_reservation(identifier)
    if not res:
        return error_response("Reservation not found", 404)

    if res["status"] == "cancelled":
        return error_response("Reservation is already cancelled", 400)
    if res["status"] == "completed":
        return error_response("Cannot cancel an already completed reservation", 400)

    # Refund rules: more than 48 hours before check-in = full refund (100%), otherwise 50%
    check_in_date = res["check_in"] if isinstance(res["check_in"], datetime.date) else parse_date(res["check_in"])
    # Assume standard check-in time at 12:00 PM noon on check_in date
    check_in_dt = datetime.datetime.combine(check_in_date, datetime.time(12, 0, 0))
    now = datetime.datetime.now()

    diff_seconds = (check_in_dt - now).total_seconds()
    hours_until_checkin = diff_seconds / 3600.0

    if hours_until_checkin > 48.0:
        refund_rate = 1.0
        refund_percentage = 100
        refund_rule = "Full refund (cancelled > 48 hours prior to check-in)"
    else:
        refund_rate = 0.5
        refund_percentage = 50
        refund_rule = "50% refund (cancelled <= 48 hours prior to check-in)"

    # Check for existing paid payments
    payments = query("SELECT * FROM payments WHERE reservation_id = %s", (res["id"],))
    paid_payments = [p for p in payments if p["status"] == "paid"]
    total_paid = sum(float(p["amount"]) for p in paid_payments)
    refund_amount = round(total_paid * refund_rate, 2)

    # Update payments to 'refunded' if any were paid
    if paid_payments:
        execute("UPDATE payments SET status = 'refunded' WHERE reservation_id = %s AND status = 'paid'", (res["id"],))

    # Update reservation status to 'cancelled'
    execute("UPDATE reservations SET status = 'cancelled' WHERE id = %s", (res["id"],))

    return success_response({
        "message": "Reservation cancelled successfully",
        "booking_code": res["booking_code"],
        "status": "cancelled",
        "refund_rule": refund_rule,
        "refund_percentage": refund_percentage,
        "total_paid": total_paid,
        "refund_amount": refund_amount
    }, 200)

# ─────────────────────────────────────────────────────────────
# UPDATE STATUS: PUT /api/reservations/<identifier> (Admin only)
# ─────────────────────────────────────────────────────────────
@bookings_bp.route("/api/reservations/<identifier>", methods=["PUT"])
@bookings_bp.route("/api/bookings/<identifier>", methods=["PUT"])
@admin_required
def update_reservation(identifier):
    res = find_reservation(identifier)
    if not res:
        return error_response("Reservation not found", 404)

    data = request.get_json() or {}
    new_status = data.get("status")

    if new_status and new_status not in VALID_STATUSES:
        return error_response(f"Invalid status. Must be one of: {', '.join(sorted(VALID_STATUSES))}", 400)

    if new_status:
        execute("UPDATE reservations SET status = %s WHERE id = %s", (new_status, res["id"]))

    updated = query("SELECT * FROM reservations WHERE id = %s", (res["id"],), fetchone=True)
    return success_response(updated, 200)
