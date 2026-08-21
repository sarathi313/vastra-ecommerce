# 🛍️ VASTRA - Production-Style Full-Stack Fashion E-Commerce Platform

> **B.Tech IT Final-Year Capstone Project**  
> An ultra-premium, responsive, feature-rich fashion marketplace featuring a Python Flask REST backend, SQLite database, modern modular frontend SPA, Scikit-learn AI product recommendation engine, visual order tracking timeline, coupon discounts, and automated PDF invoice generation.

---

## 🌟 Key Features

- **Comprehensive Category System**:
  - **Men**: Kurtas, Sherwanis, Nehru Jackets, Veshtis, Oversized Tees, Formal Shirts, Jeans, Suits, Activewear.
  - **Women**: Silk Sarees, Designer Sarees, Kurtis & Palazzo Sets, Bridal Lehengas, Satin Dresses, Trousers, Gym Co-ords.
  - **Kids & Babies**: Boys' Ethnic Sets, Girls' Tulle Frocks, Newborn Organic Rompers.
  - **Unisex Streetwear**: Plush Hoodies, Oversized Graphic Tees.
  - **Footwear**: Retro Air-Cushioned Sneakers, Genuine Leather Monk Straps, Party Stilettos.
  - **Accessories**: Handbags, Aviators, Gold Chronograph Watches.

- **🤖 AI Recommendation Engine (`ai_recommendation.py`)**:
  - Uses `scikit-learn` `TfidfVectorizer` + `cosine_similarity` to calculate product attribute vectors.
  - Delivers **"Recommended For You"**, **"AI Recommended Similar Items"**, and **"Complete Your Look"** (complementary footwear & accessory pairing).

- **💳 Shopping & Multi-Step Checkout**:
  - Multi-faceted product filtering (Gender, Category, Brand, Price Range, Rating, Discount, Sort order).
  - Live Cart with promo coupon validation (`FIRST50`, `VASTRA10`, `NEWUSER20`, `FESTIVE30`).
  - 4-Step Checkout (Address Entry → Shipping Option → Payment Gateway Simulation → Receipt).

- **📜 Order Tracking & Invoices**:
  - Visual Order Tracking Timeline (`Placed` → `Confirmed` → `Packed` → `Shipped` → `Out for Delivery` → `Delivered`).
  - Automated PDF Invoice downloads generated using `ReportLab`.

- **🛡️ Authentication & Admin Panel**:
  - JWT Token Authentication & PBKDF2 Password Hashing.
  - Admin Dashboard for sales analytics, total revenue metrics, low stock warnings (<15 items), product creation, and order fulfillment updates.

---

## 🏗️ Architecture & Tech Stack

```
vastra-ecommerce/
├── backend/
│   ├── app.py                  # Flask REST API & SPA Static Server
│   ├── database.py             # SQLite Relational Database & Auto-Seeding Engine
│   ├── seed_data.py            # 25+ Rich Fashion Dataset
│   ├── ai_recommendation.py    # Scikit-learn Content-Based TF-IDF Recommender
│   ├── auth.py                 # JWT & Security Middleware
│   └── invoice_generator.py    # ReportLab PDF Invoice Engine
├── frontend/
│   ├── index.html              # HTML5 Single Page Application Template
│   ├── css/styles.css          # Modern Luxury Design System (Dark/Light Modes)
│   └── js/app.js               # SPA Routing, State Engine, Filters, Modals
├── requirements.txt            # Python Dependencies
├── .gitignore
└── README.md
```

- **Frontend**: HTML5, CSS3 Custom Tokens & Glassmorphism, ES6 Modular JavaScript.
- **Backend**: Python 3.14, Flask, Flask-CORS, PyJWT, Werkzeug.
- **Database**: SQLite3.
- **Machine Learning**: Scikit-Learn, Pandas, NumPy.
- **PDF Engine**: ReportLab, Pillow.

---

## ⚡ Quick Start Guide

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/vastra-fashion-ecommerce.git
cd vastra-fashion-ecommerce
```

### 2. Install Dependencies
```bash
pip install -r requirements.txt
```

### 3. Run the Platform
```bash
python backend/app.py
```

### 4. Open in Browser
Open `http://localhost:5000` or `http://127.0.0.1:5000` in Google Chrome.

---

## 🔑 Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer User** | `user@vastra.com` | `user123` |
| **Store Admin** | `admin@vastra.com` | `admin123` |

---

## 📜 License
This project is open source under the MIT License.
"# vastra-ecommerce" 
"# vastra-ecommerce" 
