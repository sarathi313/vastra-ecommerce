import sqlite3
import json
import os
from werkzeug.security import generate_password_hash
from seed_data import CATEGORIES_DATA, SUBCATEGORIES_DATA, PRODUCTS_DATA, COUPONS_DATA, USERS_DATA

DB_PATH = os.path.join(os.path.dirname(__file__), "vastra.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Users Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        phone TEXT,
        avatar TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # 2. Categories Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        gender TEXT NOT NULL,
        image_url TEXT
    )
    """)

    # 3. Subcategories Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS subcategories (
        id INTEGER PRIMARY KEY,
        category_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        FOREIGN KEY(category_id) REFERENCES categories(id)
    )
    """)

    # 4. Products Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        brand TEXT NOT NULL,
        gender TEXT NOT NULL,
        category_id INTEGER NOT NULL,
        subcategory_id INTEGER NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        original_price REAL NOT NULL,
        discount_pct INTEGER NOT NULL,
        rating REAL DEFAULT 4.5,
        reviews_count INTEGER DEFAULT 0,
        is_featured BOOLEAN DEFAULT 0,
        is_trending BOOLEAN DEFAULT 0,
        is_new_arrival BOOLEAN DEFAULT 0,
        is_best_seller BOOLEAN DEFAULT 0,
        is_ethnic BOOLEAN DEFAULT 0,
        is_western BOOLEAN DEFAULT 0,
        is_sportswear BOOLEAN DEFAULT 0,
        fabric TEXT,
        fit TEXT,
        pattern TEXT,
        sleeve TEXT,
        neck TEXT,
        care_instructions TEXT,
        country_of_origin TEXT DEFAULT 'India',
        primary_image TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(category_id) REFERENCES categories(id),
        FOREIGN KEY(subcategory_id) REFERENCES subcategories(id)
    )
    """)

    # 5. Product Images Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS product_images (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        image_url TEXT NOT NULL,
        is_primary BOOLEAN DEFAULT 0,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    )
    """)

    # 6. Product Variants Table (Sizes & Colors & Stock)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS product_variants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        size TEXT NOT NULL,
        color_name TEXT NOT NULL,
        color_hex TEXT NOT NULL,
        sku TEXT UNIQUE,
        stock_qty INTEGER DEFAULT 50,
        low_stock_threshold INTEGER DEFAULT 10,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    )
    """)

    # 7. Wishlist Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS wishlist (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, product_id),
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    )
    """)

    # 8. Cart Items Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS cart_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        size TEXT NOT NULL,
        color TEXT NOT NULL,
        quantity INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    )
    """)

    # 9. Addresses Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS addresses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        house TEXT NOT NULL,
        street TEXT NOT NULL,
        city TEXT NOT NULL,
        state TEXT NOT NULL,
        pincode TEXT NOT NULL,
        is_default BOOLEAN DEFAULT 0,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    )
    """)

    # 10. Orders Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_number TEXT UNIQUE NOT NULL,
        user_id INTEGER NOT NULL,
        address_json TEXT NOT NULL,
        subtotal REAL NOT NULL,
        discount REAL DEFAULT 0,
        delivery_fee REAL DEFAULT 0,
        tax REAL DEFAULT 0,
        coupon_code TEXT,
        coupon_discount REAL DEFAULT 0,
        total_amount REAL NOT NULL,
        payment_method TEXT NOT NULL,
        payment_status TEXT DEFAULT 'Completed',
        order_status TEXT DEFAULT 'Placed',
        tracking_timeline_json TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )
    """)

    # 11. Order Items Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        product_name TEXT NOT NULL,
        brand TEXT NOT NULL,
        image_url TEXT NOT NULL,
        size TEXT NOT NULL,
        color TEXT NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price REAL NOT NULL,
        total_price REAL NOT NULL,
        FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE
    )
    """)

    # 12. Reviews Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS reviews (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        user_name TEXT NOT NULL,
        rating REAL NOT NULL,
        comment TEXT NOT NULL,
        verified_purchase BOOLEAN DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    )
    """)

    # 13. Coupons Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS coupons (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT UNIQUE NOT NULL,
        discount_type TEXT NOT NULL,
        discount_value REAL NOT NULL,
        min_order_amount REAL DEFAULT 0,
        max_discount REAL DEFAULT 1000,
        active BOOLEAN DEFAULT 1
    )
    """)

    # 14. Browsing History Table (for AI Recommendations)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS browsing_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
    )
    """)

    conn.commit()

    # Seed data if empty
    seed_if_needed(conn)
    conn.close()

def seed_if_needed(conn):
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM users")
    if cursor.fetchone()[0] == 0:
        print("[VASTRA DB] Seeding initial database...")

        # Seed Users
        for u in USERS_DATA:
            hashed = generate_password_hash(u["password"])
            cursor.execute("""
                INSERT INTO users (name, email, password_hash, role, phone)
                VALUES (?, ?, ?, ?, ?)
            """, (u["name"], u["email"], hashed, u["role"], u["phone"]))

        # Seed Categories
        for c in CATEGORIES_DATA:
            cursor.execute("""
                INSERT INTO categories (id, name, slug, gender, image_url)
                VALUES (?, ?, ?, ?, ?)
            """, (c["id"], c["name"], c["slug"], c["gender"], c["image"]))

        # Seed Subcategories
        for sc in SUBCATEGORIES_DATA:
            cursor.execute("""
                INSERT INTO subcategories (id, category_id, name)
                VALUES (?, ?, ?)
            """, (sc["id"], sc["category_id"], sc["name"]))

        # Seed Products
        for p in PRODUCTS_DATA:
            cursor.execute("""
                INSERT INTO products (
                    id, name, brand, gender, category_id, subcategory_id, description,
                    price, original_price, discount_pct, rating, reviews_count,
                    is_featured, is_trending, is_new_arrival, is_best_seller,
                    is_ethnic, is_western, is_sportswear, fabric, fit, pattern,
                    sleeve, neck, care_instructions, country_of_origin, primary_image
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                p["id"], p["name"], p["brand"], p["gender"], p["category_id"], p["subcategory_id"],
                p["description"], p["price"], p["original_price"], p["discount_pct"], p["rating"],
                p["reviews_count"], p["is_featured"], p["is_trending"], p["is_new_arrival"],
                p["is_best_seller"], p["is_ethnic"], p["is_western"], p["is_sportswear"],
                p["fabric"], p["fit"], p["pattern"], p["sleeve"], p["neck"],
                p["care_instructions"], p["country_of_origin"], p["primary_image"]
            ))

            # Product Gallery Images
            for img in p["gallery_images"]:
                cursor.execute("""
                    INSERT INTO product_images (product_id, image_url, is_primary)
                    VALUES (?, ?, ?)
                """, (p["id"], img, 1 if img == p["primary_image"] else 0))

            # Variants (Sizes & Colors)
            for size in p["sizes"]:
                for color in p["colors"]:
                    sku = f"VASTRA-{p['id']}-{size}-{color['name'][:3].upper()}"
                    cursor.execute("""
                        INSERT INTO product_variants (product_id, size, color_name, color_hex, sku, stock_qty)
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, (p["id"], size, color["name"], color["hex"], sku, 45))

            # Sample Reviews
            cursor.execute("""
                INSERT INTO reviews (product_id, user_id, user_name, rating, comment, verified_purchase)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (p["id"], 2, "Rahul Sharma", p["rating"], f"Extremely satisfied with this {p['name']}. Fits perfectly and the material quality is premium!", 1))

        # Seed Coupons
        for cp in COUPONS_DATA:
            cursor.execute("""
                INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, max_discount, active)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (cp["code"], cp["discount_type"], cp["discount_value"], cp["min_order_amount"], cp["max_discount"], cp["active"]))

        conn.commit()
        print("[VASTRA DB] Seeding completed successfully!")

if __name__ == "__main__":
    init_db()
