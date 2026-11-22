from flask import Blueprint, jsonify, request
from db import query, execute

customers_bp = Blueprint("customers", __name__)

# GET /api/customers  — list all customers
@customers_bp.route("/api/customers", methods=["GET"])
def get_customers():
    customers = query("SELECT * FROM customers ORDER BY created_at DESC")
    return jsonify(customers)

# GET /api/customers/<id>  — single customer
@customers_bp.route("/api/customers/<int:customer_id>", methods=["GET"])
def get_customer(customer_id):
    customer = query("SELECT * FROM customers WHERE id = %s", (customer_id,), fetchone=True)
    if not customer:
        return jsonify({"error": "Customer not found"}), 404
    return jsonify(customer)

# POST /api/customers  — add a new customer
@customers_bp.route("/api/customers", methods=["POST"])
def add_customer():
    data = request.get_json()
    sql = """
        INSERT INTO customers (name, email, phone, address, id_proof)
        VALUES (%s, %s, %s, %s, %s)
    """
    new_id = execute(sql, (
        data["name"],
        data["email"],
        data.get("phone", ""),
        data.get("address", ""),
        data.get("id_proof", ""),
    ))
    return jsonify({"message": "Customer added", "id": new_id}), 201

# PUT /api/customers/<id>  — update a customer
@customers_bp.route("/api/customers/<int:customer_id>", methods=["PUT"])
def update_customer(customer_id):
    data = request.get_json()
    sql = """
        UPDATE customers
        SET name=%s, email=%s, phone=%s, address=%s, id_proof=%s
        WHERE id=%s
    """
    execute(sql, (
        data["name"],
        data["email"],
        data.get("phone", ""),
        data.get("address", ""),
        data.get("id_proof", ""),
        customer_id,
    ))
    return jsonify({"message": "Customer updated"})

# DELETE /api/customers/<id>  — remove a customer
@customers_bp.route("/api/customers/<int:customer_id>", methods=["DELETE"])
def delete_customer(customer_id):
    execute("DELETE FROM customers WHERE id = %s", (customer_id,))
    return jsonify({"message": "Customer deleted"})
