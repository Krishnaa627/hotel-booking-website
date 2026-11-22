import re
from flask import Blueprint, request
from db import query, execute
from helpers import success_response, error_response, admin_required

customers_bp = Blueprint("customers", __name__)

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

# GET /api/customers — List customers with optional search by name/email/phone
@customers_bp.route("/api/customers", methods=["GET"])
def get_customers():
    search = request.args.get("search", "").strip()

    if search:
        term = f"%{search}%"
        sql = """
            SELECT * FROM customers
            WHERE full_name LIKE %s OR email LIKE %s OR phone LIKE %s
            ORDER BY created_at DESC
        """
        customers = query(sql, (term, term, term))
    else:
        sql = "SELECT * FROM customers ORDER BY created_at DESC"
        customers = query(sql)

    return success_response(customers, 200)

# GET /api/customers/<id> — Get single customer
@customers_bp.route("/api/customers/<int:customer_id>", methods=["GET"])
def get_customer(customer_id):
    customer = query("SELECT * FROM customers WHERE id = %s", (customer_id,), fetchone=True)
    if not customer:
        return error_response("Customer not found", 404)
    return success_response(customer, 200)

# POST /api/customers — Create a new customer
@customers_bp.route("/api/customers", methods=["POST"])
def create_customer():
    data = request.get_json() or {}
    full_name = str(data.get("full_name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    phone = str(data.get("phone", "")).strip() if data.get("phone") else None
    id_proof = str(data.get("id_proof", "")).strip() if data.get("id_proof") else None

    # Validation
    if not full_name:
        return error_response("full_name is required", 400)
    if not email or not EMAIL_REGEX.match(email):
        return error_response("A valid email address is required", 400)

    # Check unique email constraint
    existing = query("SELECT id FROM customers WHERE email = %s", (email,), fetchone=True)
    if existing:
        return error_response("A customer with this email already exists", 409)

    sql = """
        INSERT INTO customers (full_name, email, phone, id_proof)
        VALUES (%s, %s, %s, %s)
    """
    new_id = execute(sql, (full_name, email, phone, id_proof))
    new_customer = query("SELECT * FROM customers WHERE id = %s", (new_id,), fetchone=True)
    return success_response(new_customer, 201)

# PUT /api/customers/<id> — Update customer
@customers_bp.route("/api/customers/<int:customer_id>", methods=["PUT"])
def update_customer(customer_id):
    existing = query("SELECT * FROM customers WHERE id = %s", (customer_id,), fetchone=True)
    if not existing:
        return error_response("Customer not found", 404)

    data = request.get_json() or {}
    full_name = str(data.get("full_name", existing["full_name"])).strip()
    email = str(data.get("email", existing["email"])).strip().lower()
    phone = str(data.get("phone", existing["phone"] or "")).strip() or None
    id_proof = str(data.get("id_proof", existing["id_proof"] or "")).strip() or None

    if not full_name:
        return error_response("full_name cannot be empty", 400)
    if not email or not EMAIL_REGEX.match(email):
        return error_response("A valid email is required", 400)

    # Check unique email across other customers
    duplicate = query("SELECT id FROM customers WHERE email = %s AND id != %s", (email, customer_id), fetchone=True)
    if duplicate:
        return error_response("Email is already used by another customer", 409)

    sql = """
        UPDATE customers
        SET full_name=%s, email=%s, phone=%s, id_proof=%s
        WHERE id=%s
    """
    execute(sql, (full_name, email, phone, id_proof, customer_id))
    updated_customer = query("SELECT * FROM customers WHERE id = %s", (customer_id,), fetchone=True)
    return success_response(updated_customer, 200)

# DELETE /api/customers/<id> — Delete customer (Admin only)
@customers_bp.route("/api/customers/<int:customer_id>", methods=["DELETE"])
@admin_required
def delete_customer(customer_id):
    existing = query("SELECT id FROM customers WHERE id = %s", (customer_id,), fetchone=True)
    if not existing:
        return error_response("Customer not found", 404)

    # Check if customer has reservations
    res_count = query("SELECT COUNT(*) AS cnt FROM reservations WHERE customer_id = %s", (customer_id,), fetchone=True)
    if res_count and res_count["cnt"] > 0:
        return error_response("Cannot delete customer: customer has existing reservations", 400)

    execute("DELETE FROM customers WHERE id = %s", (customer_id,))
    return success_response({"message": "Customer deleted successfully"}, 200)
