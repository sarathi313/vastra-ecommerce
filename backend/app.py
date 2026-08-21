import os
import json
import random
import datetime
from flask import Flask, request, jsonify, send_from_directory, Response
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash

from database import init_db, get_db_connection
from auth import generate_token, token_required, admin_required
from ai_recommendation import get_similar_products, get_user_ai_recommendations, get_complete_look_recommendations
from invoice_generator import generate_order_invoice_pdf

# Setup Flask App pointing static folder to ../frontend
FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))
app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path="")
CORS(app)

# Initialize Database on boot
init_db()

# Serve Frontend SPA Routes
@app.route("/")
def serve_index():
    return send_from_directory(FRONTEND_DIR, "index.html")

@app.route("/<path:path>")
def serve_static(path):
    if os.path.exists(os.path.join(FRONTEND_DIR, path)):
        return send_from_directory(FRONTEND_DIR, path)
    return send_from_directory(FRONTEND_DIR, "index.html")

# ==================== AUTHENTICATION APIS ====================
@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.json or {}
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    phone = data.get("phone", "")

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
    if cursor.fetchone():
        conn.close()
        return jsonify({"error": "User with this email already exists"}), 400

    hashed_pw = generate_password_hash(password)
    cursor.execute("""
        INSERT INTO users (name, email, password_hash, role, phone)
        VALUES (?, ?, ?, 'user', ?)
    """, (name, email, hashed_pw, phone))
    user_id = cursor.lastrowid
    conn.commit()
    conn.close()

    token = generate_token(user_id, "user")
    return jsonify({
        "message": "Registration successful",
        "token": token,
        "user": {"id": user_id, "name": name, "email": email, "role": "user", "phone": phone}
    }), 201

@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.json or {}
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM users WHERE email = ?", (email,))
    user = cursor.fetchone()
    conn.close()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password"}), 401

    token = generate_token(user["id"], user["role"])
    return jsonify({
        "message": "Login successful",
        "token": token,
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"],
            "phone": user["phone"]
        }
    })

@app.route("/api/auth/me", methods=["GET"])
@token_required
def get_current_user():
    return jsonify({"user": request.current_user})

# ==================== PRODUCT APIS ====================
@app.route("/api/products", methods=["GET"])
def get_products():
    gender = request.args.get("gender")
    category_id = request.args.get("category_id")
    subcategory_id = request.args.get("subcategory_id")
    search = request.args.get("search")
    brand = request.args.get("brand")
    min_price = request.args.get("min_price")
    max_price = request.args.get("max_price")
    min_rating = request.args.get("min_rating")
    is_ethnic = request.args.get("is_ethnic")
    is_western = request.args.get("is_western")
    is_sportswear = request.args.get("is_sportswear")
    sort_by = request.args.get("sort_by", "recommended")

    query = "SELECT * FROM products WHERE 1=1"
    params = []

    if gender:
        query += " AND gender = ?"
        params.append(gender)
    if category_id:
        query += " AND category_id = ?"
        params.append(int(category_id))
    if subcategory_id:
        query += " AND subcategory_id = ?"
        params.append(int(subcategory_id))
    if brand:
        query += " AND brand = ?"
        params.append(brand)
    if min_price:
        query += " AND price >= ?"
        params.append(float(min_price))
    if max_price:
        query += " AND price <= ?"
        params.append(float(max_price))
    if min_rating:
        query += " AND rating >= ?"
        params.append(float(min_rating))
    if is_ethnic:
        query += " AND is_ethnic = 1"
    if is_western:
        query += " AND is_western = 1"
    if is_sportswear:
        query += " AND is_sportswear = 1"
    if search:
        query += " AND (name LIKE ? OR brand LIKE ? OR description LIKE ? OR fabric LIKE ?)"
        term = f"%{search}%"
        params.extend([term, term, term, term])

    # Sorting
    if sort_by == "price_low":
        query += " ORDER BY price ASC"
    elif sort_by == "price_high":
        query += " ORDER BY price DESC"
    elif sort_by == "newest":
        query += " ORDER BY id DESC"
    elif sort_by == "rating":
        query += " ORDER BY rating DESC"
    elif sort_by == "discount":
        query += " ORDER BY discount_pct DESC"
    else:
        query += " ORDER BY is_featured DESC, rating DESC"

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(query, params)
    products = [dict(row) for row in cursor.fetchall()]
    conn.close()

    return jsonify({"products": products, "count": len(products)})

@app.route("/api/products/<int:product_id>", methods=["GET"])
def get_product_detail(product_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM products WHERE id = ?", (product_id,))
    product = cursor.fetchone()

    if not product:
        conn.close()
        return jsonify({"error": "Product not found"}), 404

    prod_dict = dict(product)

    # Fetch Images
    cursor.execute("SELECT image_url FROM product_images WHERE product_id = ?", (product_id,))
    prod_dict["gallery_images"] = [row["image_url"] for row in cursor.fetchall()]
    if not prod_dict["gallery_images"]:
        prod_dict["gallery_images"] = [prod_dict["primary_image"]]

    # Fetch Variants (Sizes & Colors)
    cursor.execute("SELECT DISTINCT size FROM product_variants WHERE product_id = ?", (product_id,))
    prod_dict["sizes"] = [row["size"] for row in cursor.fetchall()]

    cursor.execute("SELECT DISTINCT color_name, color_hex FROM product_variants WHERE product_id = ?", (product_id,))
    prod_dict["colors"] = [{"name": row["color_name"], "hex": row["color_hex"]} for row in cursor.fetchall()]

    # Fetch Reviews
    cursor.execute("SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC", (product_id,))
    prod_dict["reviews"] = [dict(row) for row in cursor.fetchall()]

    conn.close()
    return jsonify({"product": prod_dict})

# ==================== CATEGORY APIS ====================
@app.route("/api/categories", methods=["GET"])
def get_categories():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM categories")
    categories = [dict(row) for row in cursor.fetchall()]

    cursor.execute("SELECT * FROM subcategories")
    subcategories = [dict(row) for row in cursor.fetchall()]
    conn.close()

    for cat in categories:
        cat["subcategories"] = [sc for sc in subcategories if sc["category_id"] == cat["id"]]

    return jsonify({"categories": categories})

# ==================== CART APIS ====================
@app.route("/api/cart", methods=["GET"])
@token_required
def get_cart():
    user_id = request.current_user["id"]
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT c.id as cart_item_id, c.size, c.color, c.quantity,
               p.id as product_id, p.name, p.brand, p.price, p.original_price, p.primary_image, p.discount_pct
        FROM cart_items c
        JOIN products p ON c.product_id = p.id
        WHERE c.user_id = ?
    """, (user_id,))
    items = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({"cart": items})

@app.route("/api/cart/add", methods=["POST"])
@token_required
def add_to_cart():
    user_id = request.current_user["id"]
    data = request.json or {}
    product_id = data.get("product_id")
    size = data.get("size", "M")
    color = data.get("color", "Standard")
    quantity = data.get("quantity", 1)

    conn = get_db_connection()
    cursor = conn.cursor()

    # Check if item exists in cart
    cursor.execute("""
        SELECT id, quantity FROM cart_items 
        WHERE user_id = ? AND product_id = ? AND size = ? AND color = ?
    """, (user_id, product_id, size, color))
    existing = cursor.fetchone()

    if existing:
        new_qty = existing["quantity"] + quantity
        cursor.execute("UPDATE cart_items SET quantity = ? WHERE id = ?", (new_qty, existing["id"]))
    else:
        cursor.execute("""
            INSERT INTO cart_items (user_id, product_id, size, color, quantity)
            VALUES (?, ?, ?, ?, ?)
        """, (user_id, product_id, size, color, quantity))

    conn.commit()
    conn.close()
    return jsonify({"message": "Added to cart successfully"})

@app.route("/api/cart/update", methods=["PUT"])
@token_required
def update_cart_item():
    user_id = request.current_user["id"]
    data = request.json or {}
    cart_item_id = data.get("cart_item_id")
    quantity = data.get("quantity")

    conn = get_db_connection()
    cursor = conn.cursor()
    if quantity <= 0:
        cursor.execute("DELETE FROM cart_items WHERE id = ? AND user_id = ?", (cart_item_id, user_id))
    else:
        cursor.execute("UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?", (quantity, cart_item_id, user_id))
    conn.commit()
    conn.close()
    return jsonify({"message": "Cart updated"})

@app.route("/api/cart/remove/<int:cart_item_id>", methods=["DELETE"])
@token_required
def remove_cart_item(cart_item_id):
    user_id = request.current_user["id"]
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM cart_items WHERE id = ? AND user_id = ?", (cart_item_id, user_id))
    conn.commit()
    conn.close()
    return jsonify({"message": "Item removed from cart"})

# ==================== WISHLIST APIS ====================
@app.route("/api/wishlist", methods=["GET"])
@token_required
def get_wishlist():
    user_id = request.current_user["id"]
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT w.id as wishlist_id, p.* 
        FROM wishlist w
        JOIN products p ON w.product_id = p.id
        WHERE w.user_id = ?
    """, (user_id,))
    products = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return jsonify({"wishlist": products})

@app.route("/api/wishlist/toggle", methods=["POST"])
@token_required
def toggle_wishlist():
    user_id = request.current_user["id"]
    product_id = request.json.get("product_id")

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?", (user_id, product_id))
    existing = cursor.fetchone()

    if existing:
        cursor.execute("DELETE FROM wishlist WHERE id = ?", (existing["id"],))
        added = False
        message = "Removed from Wishlist"
    else:
        cursor.execute("INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)", (user_id, product_id))
        added = True
        message = "Added to Wishlist"

    conn.commit()
    conn.close()
    return jsonify({"added": added, "message": message})

# ==================== COUPONS & CHECKOUT APIS ====================
@app.route("/api/coupons/apply", methods=["POST"])
def apply_coupon():
    code = request.json.get("code", "").strip().upper()
    order_subtotal = float(request.json.get("subtotal", 0))

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM coupons WHERE code = ? AND active = 1", (code,))
    coupon = cursor.fetchone()
    conn.close()

    if not coupon:
        return jsonify({"error": "Invalid or expired promo code"}), 400

    if order_subtotal < coupon["min_order_amount"]:
        return jsonify({"error": f"Minimum order amount of Rs. {coupon['min_order_amount']} required for code {code}"}), 400

    if coupon["discount_type"] == "percentage":
        discount = (order_subtotal * coupon["discount_value"]) / 100.0
        if discount > coupon["max_discount"]:
            discount = coupon["max_discount"]
    else:
        discount = coupon["discount_value"]

    return jsonify({
        "valid": True,
        "code": code,
        "discount": discount,
        "message": f"Promo code {code} applied successfully!"
    })

@app.route("/api/orders/checkout", methods=["POST"])
@token_required
def checkout():
    user_id = request.current_user["id"]
    data = request.json or {}

    address = data.get("address", {})
    payment_method = data.get("payment_method", "UPI")
    coupon_code = data.get("coupon_code", "")
    coupon_discount = float(data.get("coupon_discount", 0))
    delivery_fee = float(data.get("delivery_fee", 99))

    conn = get_db_connection()
    cursor = conn.cursor()

    # Fetch Cart Items
    cursor.execute("""
        SELECT c.size, c.color, c.quantity, p.id as product_id, p.name, p.brand, p.price, p.primary_image
        FROM cart_items c
        JOIN products p ON c.product_id = p.id
        WHERE c.user_id = ?
    """, (user_id,))
    cart_items = [dict(row) for row in cursor.fetchall()]

    if not cart_items:
        conn.close()
        return jsonify({"error": "Cart is empty"}), 400

    subtotal = sum(item["price"] * item["quantity"] for item in cart_items)
    total_amount = max(0, subtotal - coupon_discount + delivery_fee)

    order_number = f"VASTRA{random.randint(100000, 999999)}"

    now_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    est_delivery = (datetime.datetime.now() + datetime.timedelta(days=4)).strftime("%b %d, %Y")

    tracking_timeline = [
        {"status": "Placed", "time": now_str, "completed": True, "title": "Order Placed"},
        {"status": "Confirmed", "time": now_str, "completed": True, "title": "Payment Confirmed"},
        {"status": "Packed", "time": "In Progress", "completed": False, "title": "Packing at Warehouse"},
        {"status": "Shipped", "time": f"Est {est_delivery}", "completed": False, "title": "Dispatched via Express"},
        {"status": "Out for Delivery", "time": f"Est {est_delivery}", "completed": False, "title": "Out for Delivery"},
        {"status": "Delivered", "time": f"Est {est_delivery}", "completed": False, "title": "Delivered"}
    ]

    cursor.execute("""
        INSERT INTO orders (
            order_number, user_id, address_json, subtotal, discount, delivery_fee, tax,
            coupon_code, coupon_discount, total_amount, payment_method, payment_status,
            order_status, tracking_timeline_json
        ) VALUES (?, ?, ?, ?, 0, ?, 0, ?, ?, ?, ?, 'Completed', 'Confirmed', ?)
    """, (
        order_number, user_id, json.dumps(address), subtotal, delivery_fee,
        coupon_code, coupon_discount, total_amount, payment_method, json.dumps(tracking_timeline)
    ))
    order_id = cursor.lastrowid

    # Create Order Items
    for item in cart_items:
        item_total = item["price"] * item["quantity"]
        cursor.execute("""
            INSERT INTO order_items (
                order_id, product_id, product_name, brand, image_url, size, color, quantity, unit_price, total_price
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (order_id, item["product_id"], item["name"], item["brand"], item["primary_image"], item["size"], item["color"], item["quantity"], item["price"], item_total))

    # Clear Cart
    cursor.execute("DELETE FROM cart_items WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()

    return jsonify({
        "message": "Order placed successfully",
        "order_id": order_id,
        "order_number": order_number,
        "total_amount": total_amount,
        "est_delivery": est_delivery
    }), 201

@app.route("/api/orders", methods=["GET"])
@token_required
def get_user_orders():
    user_id = request.current_user["id"]
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC", (user_id,))
    orders = [dict(row) for row in cursor.fetchall()]

    for order in orders:
        order["address"] = json.loads(order["address_json"])
        order["tracking_timeline"] = json.loads(order["tracking_timeline_json"])
        cursor.execute("SELECT * FROM order_items WHERE order_id = ?", (order["id"],))
        order["items"] = [dict(r) for r in cursor.fetchall()]

    conn.close()
    return jsonify({"orders": orders})

@app.route("/api/orders/<int:order_id>/invoice", methods=["GET"])
def download_invoice(order_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
    order = cursor.fetchone()
    if not order:
        conn.close()
        return jsonify({"error": "Order not found"}), 404

    order_dict = dict(order)
    cursor.execute("SELECT * FROM order_items WHERE order_id = ?", (order_id,))
    items = [dict(r) for r in cursor.fetchall()]
    conn.close()

    pdf_bytes = generate_order_invoice_pdf(order_dict, items)
    return Response(pdf_bytes, mimetype="application/pdf", headers={"Content-Disposition": f"attachment;filename=VASTRA_Invoice_{order_dict['order_number']}.pdf"})

# ==================== AI RECOMMENDATION APIS ====================
@app.route("/api/recommendations/product/<int:product_id>", methods=["GET"])
def product_recommendations(product_id):
    similar = get_similar_products(product_id, top_n=6)
    look = get_complete_look_recommendations(product_id, top_n=4)
    return jsonify({"similar_products": similar, "complete_look": look})

@app.route("/api/recommendations/user", methods=["GET"])
def user_recommendations():
    user_id = request.args.get("user_id")
    recs = get_user_ai_recommendations(user_id=user_id, top_n=6)
    return jsonify({"recommendations": recs})

# ==================== ADMIN APIS ====================
@app.route("/api/admin/analytics", methods=["GET"])
@admin_required
def get_admin_analytics():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM users WHERE role = 'user'")
    total_users = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*) FROM products")
    total_products = cursor.fetchone()[0]

    cursor.execute("SELECT COUNT(*), COALESCE(SUM(total_amount), 0) FROM orders")
    row = cursor.fetchone()
    total_orders = row[0]
    total_revenue = row[1]

    cursor.execute("SELECT COUNT(*) FROM product_variants WHERE stock_qty <= low_stock_threshold")
    low_stock_count = cursor.fetchone()[0]

    # Low stock items
    cursor.execute("""
        SELECT p.name, p.brand, v.size, v.color_name, v.stock_qty 
        FROM product_variants v
        JOIN products p ON v.product_id = p.id
        WHERE v.stock_qty <= 15
        LIMIT 10
    """)
    low_stock_items = [dict(r) for r in cursor.fetchall()]

    conn.close()
    return jsonify({
        "total_users": total_users,
        "total_products": total_products,
        "total_orders": total_orders,
        "total_revenue": total_revenue,
        "low_stock_count": low_stock_count,
        "low_stock_items": low_stock_items
    })

@app.route("/api/admin/products", methods=["POST"])
@admin_required
def add_admin_product():
    data = request.json or {}
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO products (
            name, brand, gender, category_id, subcategory_id, description, price, original_price,
            discount_pct, is_featured, is_trending, primary_image
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data["name"], data["brand"], data["gender"], int(data["category_id"]), int(data["subcategory_id"]),
        data["description"], float(data["price"]), float(data["original_price"]), int(data["discount_pct"]),
        1 if data.get("is_featured") else 0, 1 if data.get("is_trending") else 0, data["primary_image"]
    ))
    prod_id = cursor.lastrowid
    
    # Add default variant
    cursor.execute("""
        INSERT INTO product_variants (product_id, size, color_name, color_hex, sku, stock_qty)
        VALUES (?, 'M', 'Black', '#000000', ?, 50)
    """, (prod_id, f"VASTRA-{prod_id}-M-BLK"))

    conn.commit()
    conn.close()
    return jsonify({"message": "Product added successfully", "product_id": prod_id}), 201

if __name__ == "__main__":
    print("[VASTRA] Server booting on http://127.0.0.1:5000 ...")
    app.run(host="0.0.0.0", port=5000, debug=True)
