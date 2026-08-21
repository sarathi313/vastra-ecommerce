// VASTRA Full-Stack Fashion E-Commerce SPA Application Engine

const API_BASE = "/api";

// Global App State
let state = {
    user: JSON.parse(localStorage.getItem("vastra_user") || "null"),
    token: localStorage.getItem("vastra_token") || null,
    cart: [],
    wishlist: [],
    categories: [],
    products: [],
    activeView: "home",
    activeGender: null,
    activeCategory: null,
    activeSubcategory: null,
    activeTag: null,
    searchQuery: "",
    sortBy: "recommended",
    appliedCoupon: null,
    selectedProduct: null
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    loadCategories();
    syncUserAuth();
    syncCartAndWishlist();
    navigateTo("home");

    // Theme Toggle Handler
    document.getElementById("theme-toggle")?.addEventListener("click", toggleTheme);
});

// ==================== THEME ENGINE ====================
function initTheme() {
    const savedTheme = localStorage.getItem("vastra_theme") || "light";
    if (savedTheme === "dark") {
        document.body.classList.add("dark-theme");
        document.body.classList.remove("light-theme");
        updateThemeUI("dark");
    } else {
        document.body.classList.add("light-theme");
        document.body.classList.remove("dark-theme");
        updateThemeUI("light");
    }
}

function toggleTheme() {
    if (document.body.classList.contains("dark-theme")) {
        document.body.classList.remove("dark-theme");
        document.body.classList.add("light-theme");
        localStorage.setItem("vastra_theme", "light");
        updateThemeUI("light");
    } else {
        document.body.classList.remove("light-theme");
        document.body.classList.add("dark-theme");
        localStorage.setItem("vastra_theme", "dark");
        updateThemeUI("dark");
    }
}

function updateThemeUI(theme) {
    const icon = document.querySelector("#theme-toggle i");
    const text = document.getElementById("theme-text");
    if (icon && text) {
        if (theme === "dark") {
            icon.className = "fa-solid fa-sun";
            text.textContent = "Light Mode";
        } else {
            icon.className = "fa-solid fa-moon";
            text.textContent = "Dark Mode";
        }
    }
}

// ==================== API HELPERS ====================
async function apiRequest(endpoint, method = "GET", data = null) {
    const headers = { "Content-Type": "application/json" };
    if (state.token) {
        headers["Authorization"] = `Bearer ${state.token}`;
    }

    const options = { method, headers };
    if (data) options.body = JSON.stringify(data);

    try {
        const response = await fetch(`${API_BASE}${endpoint}`, options);
        const resData = await response.json();
        if (!response.ok) throw new Error(resData.error || "API Request failed");
        return resData;
    } catch (err) {
        console.error("API Error:", err);
        throw err;
    }
}

// ==================== AUTHENTICATION & USER SYNC ====================
function syncUserAuth() {
    const userWrapper = document.getElementById("user-menu-wrapper");
    if (!userWrapper) return;

    if (state.user) {
        userWrapper.innerHTML = `
            <div class="user-dropdown" style="position:relative;">
                <button class="action-btn" onclick="toggleUserDropdown()" title="${state.user.name}">
                    <i class="fa-solid fa-circle-user" style="color:var(--accent-gold);"></i>
                </button>
                <div id="user-menu" style="display:none; position:absolute; right:0; top:40px; background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:10px; min-width:180px; box-shadow:var(--shadow-md); z-index:100;">
                    <div style="font-weight:700; padding:6px; border-bottom:1px solid var(--border-color);">${state.user.name}</div>
                    <a href="#" onclick="navigateTo('orders')" style="display:block; padding:8px; font-size:0.85rem;"><i class="fa-solid fa-box"></i> My Orders</a>
                    <a href="#" onclick="navigateTo('wishlist')" style="display:block; padding:8px; font-size:0.85rem;"><i class="fa-solid fa-heart"></i> Wishlist</a>
                    ${state.user.role === 'admin' ? `<a href="#" onclick="navigateTo('admin')" style="display:block; padding:8px; font-size:0.85rem; color:var(--accent-gold); font-weight:700;"><i class="fa-solid fa-chart-line"></i> Admin Panel</a>` : ''}
                    <button onclick="logoutUser()" style="width:100%; text-align:left; padding:8px; font-size:0.85rem; color:#e53935;"><i class="fa-solid fa-right-from-bracket"></i> Logout</button>
                </div>
            </div>
        `;
    } else {
        userWrapper.innerHTML = `
            <button class="btn-primary" onclick="openLoginModal()" style="padding:6px 16px; font-size:0.85rem;">Login</button>
        `;
    }
}

function toggleUserDropdown() {
    const menu = document.getElementById("user-menu");
    if (menu) menu.style.display = menu.style.display === "none" ? "block" : "none";
}

function logoutUser() {
    state.user = null;
    state.token = null;
    localStorage.removeItem("vastra_user");
    localStorage.removeItem("vastra_token");
    syncUserAuth();
    toast("Logged out successfully", "info");
    navigateTo("home");
}

function openLoginModal() {
    const modal = document.getElementById("modal-backdrop");
    const body = document.getElementById("modal-body");
    body.innerHTML = `
        <div style="max-width:400px; margin:0 auto; padding:10px;">
            <h2 style="font-family:var(--font-heading); font-size:1.8rem; margin-bottom:10px; text-align:center;">Welcome to VASTRA</h2>
            <p style="text-align:center; color:var(--text-muted); font-size:0.9rem; margin-bottom:20px;">Login to manage orders, wishlist & AI recommendations</p>
            <form onsubmit="handleAuthSubmit(event, 'login')">
                <div style="margin-bottom:14px;">
                    <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">Email Address</label>
                    <input type="email" id="auth-email" value="user@vastra.com" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main); color:var(--text-main);">
                </div>
                <div style="margin-bottom:20px;">
                    <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">Password</label>
                    <input type="password" id="auth-password" value="user123" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main); color:var(--text-main);">
                </div>
                <button type="submit" class="btn-primary" style="width:100%; padding:12px; font-size:1rem; margin-bottom:12px;">Sign In</button>
            </form>
            <div style="font-size:0.82rem; text-align:center; color:var(--text-muted);">
                Demo Accounts:<br/>
                <strong>User:</strong> user@vastra.com / user123<br/>
                <strong>Admin:</strong> admin@vastra.com / admin123
            </div>
            <button onclick="closeModal()" style="position:absolute; top:15px; right:15px; font-size:1.2rem; color:var(--text-muted);"><i class="fa-solid fa-xmark"></i></button>
        </div>
    `;
    modal.classList.add("active");
}

async function handleAuthSubmit(e, mode) {
    e.preventDefault();
    const email = document.getElementById("auth-email").value;
    const password = document.getElementById("auth-password").value;

    try {
        const res = await apiRequest("/auth/login", "POST", { email, password });
        state.user = res.user;
        state.token = res.token;
        localStorage.setItem("vastra_user", JSON.stringify(res.user));
        localStorage.setItem("vastra_token", res.token);
        syncUserAuth();
        closeModal();
        toast(`Welcome back, ${res.user.name}!`, "success");
        syncCartAndWishlist();
    } catch (err) {
        toast(err.message, "error");
    }
}

function closeModal() {
    document.getElementById("modal-backdrop")?.classList.remove("active");
}

// ==================== CART & WISHLIST SYNC ====================
async function syncCartAndWishlist() {
    if (!state.token) return;
    try {
        const cartRes = await apiRequest("/cart");
        state.cart = cartRes.cart || [];
        updateCartBadge();

        const wishRes = await apiRequest("/wishlist");
        state.wishlist = wishRes.wishlist || [];
        updateWishlistBadge();
    } catch (err) {
        console.error("Cart sync failed:", err);
    }
}

function updateCartBadge() {
    const badge = document.getElementById("cart-count");
    if (badge) badge.textContent = state.cart.reduce((sum, item) => sum + item.quantity, 0);
}

function updateWishlistBadge() {
    const badge = document.getElementById("wishlist-count");
    if (badge) badge.textContent = state.wishlist.length;
}

// ==================== NAVIGATION ROUTER ====================
async function navigateTo(view, params = {}) {
    state.activeView = view;
    const appView = document.getElementById("app-view");
    if (!appView) return;

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (view === "home") {
        await renderHomeView(appView);
    } else if (view === "shop") {
        await renderShopView(appView, params);
    } else if (view === "product-detail") {
        await renderProductDetailView(appView, params.productId);
    } else if (view === "cart") {
        await renderCartView(appView);
    } else if (view === "checkout") {
        await renderCheckoutView(appView);
    } else if (view === "orders") {
        await renderOrdersView(appView);
    } else if (view === "wishlist") {
        await renderWishlistView(appView);
    } else if (view === "admin") {
        await renderAdminView(appView);
    }
}

// Category & Filter Navigation Triggers
function filterByGender(gender) {
    state.activeGender = gender;
    state.activeCategory = null;
    state.activeSubcategory = null;
    state.searchQuery = "";
    navigateTo("shop");
}

function filterByCategory(catId) {
    state.activeCategory = catId;
    state.activeGender = null;
    state.activeSubcategory = null;
    state.searchQuery = "";
    navigateTo("shop");
}

function filterByTag(tag) {
    state.activeTag = tag;
    navigateTo("shop");
}

function handleSearchKey(e) {
    if (e.key === "Enter") {
        state.searchQuery = e.target.value;
        navigateTo("shop");
    }
}

// ==================== VIEW 1: HOMEPAGE ====================
async function loadCategories() {
    try {
        const res = await apiRequest("/categories");
        state.categories = res.categories || [];
    } catch (err) {
        console.error("Categories load failed:", err);
    }
}

async function renderHomeView(container) {
    container.innerHTML = `
        <!-- Hero Section -->
        <section class="hero-section">
            <div class="hero-content">
                <h1 class="hero-title">STYLE THAT DEFINES YOU</h1>
                <p class="hero-subtitle">Discover high fashion, traditional heritage & modern streetwear for every mood, moment and occasion.</p>
                <div class="hero-buttons">
                    <button class="btn-primary" onclick="filterByGender('Men')">SHOP MEN</button>
                    <button class="btn-secondary" onclick="filterByGender('Women')">SHOP WOMEN</button>
                </div>
            </div>
        </section>

        <!-- Categories Grid Section -->
        <section class="page-container">
            <div class="section-header">
                <h2 class="section-title">Explore Collections</h2>
            </div>
            <div class="category-grid" id="home-categories-grid">
                ${state.categories.map(c => `
                    <div class="category-card" onclick="filterByCategory(${c.id})">
                        <img src="${c.image_url}" alt="${c.name}" loading="lazy">
                        <div class="category-overlay">
                            <h4>${c.name}</h4>
                        </div>
                    </div>
                `).join('')}
            </div>
        </section>

        <!-- Featured & Trending Section -->
        <section class="page-container">
            <div class="section-header">
                <h2 class="section-title">Trending & Hot Deals</h2>
                <a href="#" onclick="navigateTo('shop')" style="color:var(--accent-gold); font-weight:600; font-size:0.9rem;">View All <i class="fa-solid fa-arrow-right"></i></a>
            </div>
            <div class="products-grid" id="home-trending-grid">
                <div style="grid-column:1/-1; text-align:center; padding:40px;"><i class="fa-solid fa-spinner fa-spin fa-2x"></i></div>
            </div>
        </section>

        <!-- AI Recommendation Module Section -->
        <section class="page-container" style="background:var(--bg-card); border-radius:var(--radius-lg); padding:30px; margin-bottom:50px;">
            <div class="section-header">
                <h2 class="section-title"><i class="fa-solid fa-wand-magic-sparkles" style="color:var(--accent-gold);"></i> AI Recommended For You</h2>
            </div>
            <div class="products-grid" id="home-ai-grid">
                <div style="grid-column:1/-1; text-align:center; padding:40px;"><i class="fa-solid fa-spinner fa-spin fa-2x"></i></div>
            </div>
        </section>
    `;

    // Load Trending Products
    try {
        const prodRes = await apiRequest("/products");
        const trending = (prodRes.products || []).slice(0, 8);
        renderProductGridHTML("home-trending-grid", trending);

        // Load AI Recommendations
        const aiRes = await apiRequest(`/recommendations/user?user_id=${state.user ? state.user.id : ''}`);
        const aiProducts = (aiRes.recommendations || []).slice(0, 4);
        renderProductGridHTML("home-ai-grid", aiProducts);
    } catch (err) {
        console.error("Home products fetch failed:", err);
    }
}

// Product Grid Renderer Utility
function renderProductGridHTML(elementId, products) {
    const grid = document.getElementById(elementId);
    if (!grid) return;

    if (!products || products.length === 0) {
        grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:40px; color:var(--text-muted);">No products found in this selection.</div>`;
        return;
    }

    grid.innerHTML = products.map(p => {
        const isWishlisted = state.wishlist.some(w => w.id === p.id);
        return `
            <div class="product-card">
                <div class="product-image-wrap">
                    <img src="${p.primary_image}" alt="${p.name}" loading="lazy" onclick="navigateTo('product-detail', {productId:${p.id}})">
                    <span class="product-badge">${p.discount_pct}% OFF</span>
                    <button class="wishlist-icon-btn ${isWishlisted ? 'active' : ''}" onclick="toggleWishlistAction(${p.id})">
                        <i class="fa-${isWishlisted ? 'solid' : 'regular'} fa-heart"></i>
                    </button>
                </div>
                <div class="product-info">
                    <span class="product-brand">${p.brand}</span>
                    <h3 class="product-title" onclick="navigateTo('product-detail', {productId:${p.id}})">${p.name}</h3>
                    <div class="product-rating">
                        <i class="fa-solid fa-star"></i>
                        <span>${p.rating} (${p.reviews_count})</span>
                    </div>
                    <div class="product-price-row">
                        <span class="current-price">₹${p.price.toLocaleString()}</span>
                        <span class="original-price">₹${p.original_price.toLocaleString()}</span>
                    </div>
                    <div class="product-card-actions">
                        <button class="add-cart-btn" onclick="quickAddToCart(${p.id})">
                            <i class="fa-solid fa-bag-shopping"></i> Add to Cart
                        </button>
                        <button class="quick-view-btn" onclick="openQuickViewModal(${p.id})" title="Quick View">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// ==================== VIEW 2: SHOP / LISTING ====================
async function renderShopView(container) {
    container.innerHTML = `
        <div class="page-container">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
                <h1 class="section-title">Fashion Marketplace Catalog</h1>
                <div>
                    <label style="font-size:0.85rem; font-weight:600; margin-right:8px;">Sort By:</label>
                    <select id="shop-sort-select" onchange="onSortChange(event)" style="padding:8px 12px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-card); color:var(--text-main);">
                        <option value="recommended">Recommended</option>
                        <option value="price_low">Price: Low to High</option>
                        <option value="price_high">Price: High to Low</option>
                        <option value="rating">Highest Rated</option>
                        <option value="discount">Biggest Discount</option>
                        <option value="newest">Newest Arrivals</option>
                    </select>
                </div>
            </div>

            <div style="display:grid; grid-template-columns: 260px 1fr; gap:30px;">
                <!-- Sidebar Filters -->
                <aside style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-color); height:fit-content;">
                    <h3 style="font-family:var(--font-heading); font-size:1.1rem; margin-bottom:16px; border-bottom:1px solid var(--border-color); padding-bottom:8px;">Filter Products</h3>
                    
                    <!-- Gender Filter -->
                    <div style="margin-bottom:20px;">
                        <h4 style="font-size:0.85rem; text-transform:uppercase; color:var(--accent-gold); margin-bottom:8px;">Gender</h4>
                        <label style="display:block; margin-bottom:4px; font-size:0.88rem;"><input type="radio" name="gender" value="" ${!state.activeGender ? 'checked' : ''} onchange="onGenderFilter('')"> All Genders</label>
                        <label style="display:block; margin-bottom:4px; font-size:0.88rem;"><input type="radio" name="gender" value="Men" ${state.activeGender === 'Men' ? 'checked' : ''} onchange="onGenderFilter('Men')"> Men</label>
                        <label style="display:block; margin-bottom:4px; font-size:0.88rem;"><input type="radio" name="gender" value="Women" ${state.activeGender === 'Women' ? 'checked' : ''} onchange="onGenderFilter('Women')"> Women</label>
                        <label style="display:block; margin-bottom:4px; font-size:0.88rem;"><input type="radio" name="gender" value="Kids" ${state.activeGender === 'Kids' ? 'checked' : ''} onchange="onGenderFilter('Kids')"> Kids</label>
                        <label style="display:block; margin-bottom:4px; font-size:0.88rem;"><input type="radio" name="gender" value="Unisex" ${state.activeGender === 'Unisex' ? 'checked' : ''} onchange="onGenderFilter('Unisex')"> Unisex</label>
                    </div>

                    <!-- Category Filter -->
                    <div style="margin-bottom:20px;">
                        <h4 style="font-size:0.85rem; text-transform:uppercase; color:var(--accent-gold); margin-bottom:8px;">Category</h4>
                        <select onchange="onCategoryFilter(this.value)" style="width:100%; padding:8px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main); color:var(--text-main);">
                            <option value="">All Categories</option>
                            ${state.categories.map(c => `<option value="${c.id}" ${state.activeCategory == c.id ? 'selected' : ''}>${c.name}</option>`).join('')}
                        </select>
                    </div>

                    <!-- Reset Filters Button -->
                    <button onclick="resetShopFilters()" class="btn-secondary" style="width:100%; padding:8px; font-size:0.85rem; color:var(--text-main);">Reset Filters</button>
                </aside>

                <!-- Products Grid -->
                <div>
                    <div class="products-grid" id="shop-products-grid">
                        <div style="grid-column:1/-1; text-align:center; padding:40px;"><i class="fa-solid fa-spinner fa-spin fa-2x"></i></div>
                    </div>
                </div>
            </div>
        </div>
    `;

    fetchShopProducts();
}

async function fetchShopProducts() {
    let url = `/products?sort_by=${state.sortBy}`;
    if (state.activeGender) url += `&gender=${encodeURIComponent(state.activeGender)}`;
    if (state.activeCategory) url += `&category_id=${state.activeCategory}`;
    if (state.searchQuery) url += `&search=${encodeURIComponent(state.searchQuery)}`;

    try {
        const res = await apiRequest(url);
        renderProductGridHTML("shop-products-grid", res.products);
    } catch (err) {
        console.error("Fetch shop products failed:", err);
    }
}

function onGenderFilter(val) {
    state.activeGender = val || null;
    fetchShopProducts();
}

function onCategoryFilter(val) {
    state.activeCategory = val || null;
    fetchShopProducts();
}

function onSortChange(e) {
    state.sortBy = e.target.value;
    fetchShopProducts();
}

function resetShopFilters() {
    state.activeGender = null;
    state.activeCategory = null;
    state.searchQuery = "";
    fetchShopProducts();
}

// ==================== VIEW 3: PRODUCT DETAILS ====================
async function renderProductDetailView(container, productId) {
    try {
        const res = await apiRequest(`/products/${productId}`);
        const p = res.product;
        state.selectedProduct = p;

        // Fetch AI Similar & Look
        const aiRes = await apiRequest(`/recommendations/product/${productId}`);
        const similar = aiRes.similar_products || [];
        const look = aiRes.complete_look || [];

        container.innerHTML = `
            <div class="page-container">
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:40px; margin-bottom:50px;">
                    <!-- Gallery Images -->
                    <div>
                        <div style="height:480px; background:#f5f5f5; border-radius:var(--radius-lg); overflow:hidden; margin-bottom:16px;">
                            <img id="main-product-img" src="${p.primary_image}" style="width:100%; height:100%; object-fit:cover;">
                        </div>
                        <div style="display:flex; gap:12px;">
                            ${p.gallery_images.map(img => `
                                <img src="${img}" onclick="document.getElementById('main-product-img').src='${img}'" style="width:80px; height:80px; object-fit:cover; border-radius:var(--radius-sm); cursor:pointer; border:2px solid var(--border-color);">
                            `).join('')}
                        </div>
                    </div>

                    <!-- Details -->
                    <div>
                        <span style="color:var(--accent-gold); font-size:0.85rem; font-weight:700; text-transform:uppercase; letter-spacing:1px;">${p.brand}</span>
                        <h1 style="font-family:var(--font-heading); font-size:2rem; margin:6px 0 12px 0;">${p.name}</h1>
                        <div style="display:flex; align-items:center; gap:8px; color:#ffb400; margin-bottom:16px;">
                            <i class="fa-solid fa-star"></i>
                            <span style="font-weight:700; color:var(--text-main);">${p.rating}</span>
                            <span style="color:var(--text-muted); font-size:0.85rem;">(${p.reviews_count} Customer Reviews)</span>
                        </div>

                        <div style="display:flex; align-items:baseline; gap:12px; margin-bottom:20px;">
                            <span style="font-size:2rem; font-weight:800;">₹${p.price.toLocaleString()}</span>
                            <span style="font-size:1.1rem; color:var(--text-muted); text-decoration:line-through;">₹${p.original_price.toLocaleString()}</span>
                            <span style="color:var(--badge-green); font-weight:700;">${p.discount_pct}% OFF</span>
                        </div>

                        <!-- Size Selector -->
                        <div style="margin-bottom:20px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                                <label style="font-weight:600; font-size:0.9rem;">Select Size:</label>
                                <button onclick="openSizeGuideModal()" style="color:var(--accent-gold); font-size:0.85rem; font-weight:600;"><i class="fa-solid fa-ruler-combined"></i> Size Finder & Chart</button>
                            </div>
                            <div style="display:flex; gap:10px;" id="size-selector-btns">
                                ${p.sizes.map((s, idx) => `
                                    <button class="size-btn ${idx === 0 ? 'selected' : ''}" onclick="selectSize(this, '${s}')" style="padding:10px 16px; border:1px solid var(--border-color); border-radius:var(--radius-sm); font-weight:600;">${s}</button>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Color Swatches -->
                        <div style="margin-bottom:24px;">
                            <label style="display:block; font-weight:600; font-size:0.9rem; margin-bottom:8px;">Select Color:</label>
                            <div style="display:flex; gap:12px;">
                                ${p.colors.map((c, idx) => `
                                    <div onclick="selectColor(this, '${c.name}')" title="${c.name}" style="width:32px; height:32px; border-radius:50%; background:${c.hex}; border:2px solid ${idx===0 ? 'var(--accent-gold)' : 'transparent'}; cursor:pointer; box-shadow:0 2px 4px rgba(0,0,0,0.2);"></div>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Actions -->
                        <div style="display:flex; gap:14px; margin-bottom:30px;">
                            <button class="btn-primary" onclick="addToCartDetailed(${p.id})" style="flex:1; padding:14px; font-size:1rem;">
                                <i class="fa-solid fa-bag-shopping"></i> Add To Cart
                            </button>
                            <button class="btn-secondary" onclick="buyNowDetailed(${p.id})" style="flex:1; padding:14px; font-size:1rem; background:var(--primary); color:var(--bg-main);">
                                Buy Now
                            </button>
                        </div>

                        <!-- Fabric & Attributes Table -->
                        <div style="background:var(--bg-card); padding:16px; border-radius:var(--radius-md); border:1px solid var(--border-color); font-size:0.85rem;">
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                                <div><strong>Fabric:</strong> ${p.fabric || 'Premium Blend'}</div>
                                <div><strong>Fit:</strong> ${p.fit || 'Regular'}</div>
                                <div><strong>Care:</strong> ${p.care_instructions || 'Hand Wash'}</div>
                                <div><strong>Origin:</strong> ${p.country_of_origin}</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- AI Similar Products Section -->
                <div style="margin-top:50px;">
                    <h2 class="section-title" style="margin-bottom:20px;">AI Recommended Similar Items</h2>
                    <div class="products-grid" id="similar-products-grid"></div>
                </div>
            </div>
        `;

        renderProductGridHTML("similar-products-grid", similar);
    } catch (err) {
        toast("Failed to load product details", "error");
    }
}

let selectedSizeVal = "M";
let selectedColorVal = "Default";

function selectSize(btn, size) {
    document.querySelectorAll(".size-btn").forEach(b => b.style.borderColor = "var(--border-color)");
    btn.style.borderColor = "var(--accent-gold)";
    selectedSizeVal = size;
}

function selectColor(el, color) {
    selectedColorVal = color;
    toast(`Selected color: ${color}`, "info");
}

async function addToCartDetailed(productId) {
    if (!state.token) return openLoginModal();
    try {
        await apiRequest("/cart/add", "POST", {
            product_id: productId,
            size: selectedSizeVal,
            color: selectedColorVal,
            quantity: 1
        });
        await syncCartAndWishlist();
        toast("Added to Shopping Bag!", "success");
    } catch (err) {
        toast(err.message, "error");
    }
}

async function buyNowDetailed(productId) {
    await addToCartDetailed(productId);
    navigateTo("cart");
}

// Quick Add To Cart from Grid
async function quickAddToCart(productId) {
    if (!state.token) return openLoginModal();
    try {
        await apiRequest("/cart/add", "POST", { product_id: productId, size: "M", color: "Standard", quantity: 1 });
        await syncCartAndWishlist();
        toast("Added to Cart!", "success");
    } catch (err) {
        toast(err.message, "error");
    }
}

// Wishlist Action Toggle
async function toggleWishlistAction(productId) {
    if (!state.token) return openLoginModal();
    try {
        const res = await apiRequest("/wishlist/toggle", "POST", { product_id: productId });
        await syncCartAndWishlist();
        toast(res.message, "success");
        if (state.activeView === "wishlist") navigateTo("wishlist");
    } catch (err) {
        toast(err.message, "error");
    }
}

// ==================== VIEW 4: SHOPPING CART ====================
async function renderCartView(container) {
    await syncCartAndWishlist();
    const items = state.cart;

    if (items.length === 0) {
        container.innerHTML = `
            <div class="page-container" style="text-align:center; padding:80px 20px;">
                <i class="fa-solid fa-bag-shopping fa-4x" style="color:var(--text-muted); margin-bottom:20px;"></i>
                <h2>Your Bag is Empty</h2>
                <p style="color:var(--text-muted); margin-bottom:24px;">Explore our luxury collections and add items to your bag.</p>
                <button class="btn-primary" onclick="navigateTo('shop')">Start Shopping</button>
            </div>
        `;
        return;
    }

    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const savings = items.reduce((sum, item) => sum + ((item.original_price - item.price) * item.quantity), 0);
    const deliveryFee = subtotal > 1999 ? 0 : 99;
    const couponDiscount = state.appliedCoupon ? state.appliedCoupon.discount : 0;
    const finalTotal = Math.max(0, subtotal - couponDiscount + deliveryFee);

    container.innerHTML = `
        <div class="page-container">
            <h1 class="section-title" style="margin-bottom:24px;">Shopping Bag (${items.length} items)</h1>
            <div style="display:grid; grid-template-columns:1fr 340px; gap:30px;">
                <!-- Items List -->
                <div>
                    ${items.map(item => `
                        <div style="display:flex; gap:16px; background:var(--bg-card); padding:16px; border-radius:var(--radius-md); border:1px solid var(--border-color); margin-bottom:16px; align-items:center;">
                            <img src="${item.primary_image}" style="width:90px; height:110px; object-fit:cover; border-radius:var(--radius-sm);">
                            <div style="flex:1;">
                                <span style="font-size:0.75rem; font-weight:700; color:var(--accent-gold);">${item.brand}</span>
                                <h4 style="font-family:var(--font-heading); font-size:1rem; margin:2px 0 6px 0;">${item.name}</h4>
                                <div style="font-size:0.85rem; color:var(--text-muted); margin-bottom:8px;">Size: <strong>${item.size}</strong> | Color: <strong>${item.color}</strong></div>
                                <div style="font-weight:700; font-size:1.1rem;">₹${item.price.toLocaleString()}</div>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px;">
                                <button onclick="updateCartQty(${item.cart_item_id}, ${item.quantity - 1})" style="width:28px; height:28px; border:1px solid var(--border-color); border-radius:4px;">-</button>
                                <span style="font-weight:700; padding:0 6px;">${item.quantity}</span>
                                <button onclick="updateCartQty(${item.cart_item_id}, ${item.quantity + 1})" style="width:28px; height:28px; border:1px solid var(--border-color); border-radius:4px;">+</button>
                            </div>
                            <button onclick="removeCartItem(${item.cart_item_id})" style="color:#e53935; padding:8px; font-size:1.1rem;"><i class="fa-solid fa-trash-can"></i></button>
                        </div>
                    `).join('')}
                </div>

                <!-- Order Summary -->
                <div style="background:var(--bg-card); padding:24px; border-radius:var(--radius-md); border:1px solid var(--border-color); height:fit-content;">
                    <h3 style="font-family:var(--font-heading); font-size:1.2rem; margin-bottom:16px; border-bottom:1px solid var(--border-color); padding-bottom:10px;">Order Summary</h3>
                    
                    <!-- Coupon Box -->
                    <div style="margin-bottom:20px;">
                        <label style="font-size:0.85rem; font-weight:600; display:block; margin-bottom:6px;">Apply Promo Coupon</label>
                        <div style="display:flex; gap:8px;">
                            <input type="text" id="coupon-input" placeholder="e.g. FIRST50" style="flex:1; padding:8px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main); text-transform:uppercase;">
                            <button class="btn-primary" onclick="applyPromoCoupon(${subtotal})" style="padding:8px 14px; font-size:0.85rem;">Apply</button>
                        </div>
                        ${state.appliedCoupon ? `<div style="color:var(--badge-green); font-size:0.8rem; margin-top:4px;">✔ Promo code ${state.appliedCoupon.code} applied!</div>` : ''}
                    </div>

                    <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.9rem;">
                        <span>Subtotal</span>
                        <span>₹${subtotal.toLocaleString()}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.9rem; color:var(--badge-green);">
                        <span>Total Product Savings</span>
                        <span>- ₹${savings.toLocaleString()}</span>
                    </div>
                    ${couponDiscount > 0 ? `
                        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.9rem; color:var(--badge-green);">
                            <span>Coupon Discount (${state.appliedCoupon.code})</span>
                            <span>- ₹${couponDiscount.toLocaleString()}</span>
                        </div>
                    ` : ''}
                    <div style="display:flex; justify-content:space-between; margin-bottom:16px; font-size:0.9rem;">
                        <span>Delivery Fee</span>
                        <span>${deliveryFee === 0 ? '<strong style="color:var(--badge-green)">FREE</strong>' : '₹' + deliveryFee}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; margin-bottom:20px; font-size:1.2rem; font-weight:800; border-top:1px solid var(--border-color); padding-top:12px;">
                        <span>Total Payable</span>
                        <span>₹${finalTotal.toLocaleString()}</span>
                    </div>
                    <button class="btn-primary" onclick="navigateTo('checkout')" style="width:100%; padding:14px; font-size:1rem;">Proceed To Checkout</button>
                </div>
            </div>
        </div>
    `;
}

async function updateCartQty(cartItemId, newQty) {
    try {
        await apiRequest("/cart/update", "PUT", { cart_item_id: cartItemId, quantity: newQty });
        await renderCartView(document.getElementById("app-view"));
    } catch (err) {
        toast(err.message, "error");
    }
}

async function removeCartItem(cartItemId) {
    try {
        await apiRequest(`/cart/remove/${cartItemId}`, "DELETE");
        toast("Item removed", "info");
        await renderCartView(document.getElementById("app-view"));
    } catch (err) {
        toast(err.message, "error");
    }
}

async function applyPromoCoupon(subtotal) {
    const code = document.getElementById("coupon-input").value;
    if (!code) return toast("Please enter a promo code", "error");
    try {
        const res = await apiRequest("/coupons/apply", "POST", { code, subtotal });
        state.appliedCoupon = res;
        toast(res.message, "success");
        await renderCartView(document.getElementById("app-view"));
    } catch (err) {
        toast(err.message, "error");
    }
}

// ==================== VIEW 5: CHECKOUT WIZARD ====================
async function renderCheckoutView(container) {
    if (!state.user) return openLoginModal();
    const items = state.cart;
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const couponDiscount = state.appliedCoupon ? state.appliedCoupon.discount : 0;
    const totalAmount = Math.max(0, subtotal - couponDiscount);

    container.innerHTML = `
        <div class="page-container">
            <h1 class="section-title" style="margin-bottom:24px;">Multi-Step Secure Checkout</h1>
            <div style="display:grid; grid-template-columns: 1fr 340px; gap:30px;">
                <!-- Step Form -->
                <div style="background:var(--bg-card); padding:30px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
                    <h3 style="font-family:var(--font-heading); font-size:1.2rem; margin-bottom:20px; color:var(--accent-gold);">1. Delivery Shipping Address</h3>
                    <form id="checkout-address-form">
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
                            <div>
                                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">Full Name</label>
                                <input type="text" id="chk-name" value="${state.user.name}" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main);">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">Mobile Phone</label>
                                <input type="text" id="chk-phone" value="+91 9876543210" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main);">
                            </div>
                        </div>
                        <div style="margin-bottom:14px;">
                            <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">Flat / House No / Building</label>
                            <input type="text" id="chk-house" value="Flat 402, Royal Residency" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main);">
                        </div>
                        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px; margin-bottom:24px;">
                            <div>
                                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">City</label>
                                <input type="text" id="chk-city" value="Bangalore" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main);">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">State</label>
                                <input type="text" id="chk-state" value="Karnataka" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main);">
                            </div>
                            <div>
                                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:4px;">Pincode</label>
                                <input type="text" id="chk-pincode" value="560001" required style="width:100%; padding:10px; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main);">
                            </div>
                        </div>

                        <h3 style="font-family:var(--font-heading); font-size:1.2rem; margin-bottom:16px; color:var(--accent-gold);">2. Payment Options (Demo Integration)</h3>
                        <div style="margin-bottom:24px;">
                            <label style="display:flex; align-items:center; gap:10px; margin-bottom:10px; font-weight:600;"><input type="radio" name="payment" value="UPI" checked> Google Pay / PhonePe UPI</label>
                            <label style="display:flex; align-items:center; gap:10px; margin-bottom:10px; font-weight:600;"><input type="radio" name="payment" value="Credit Card"> Credit / Debit Card</label>
                            <label style="display:flex; align-items:center; gap:10px; margin-bottom:10px; font-weight:600;"><input type="radio" name="payment" value="COD"> Cash on Delivery</label>
                        </div>

                        <button type="button" class="btn-primary" onclick="processOrderCheckout()" style="width:100%; padding:14px; font-size:1.1rem;">Place Order Now (₹${totalAmount.toLocaleString()})</button>
                    </form>
                </div>

                <!-- Order Summary Sidebar -->
                <div style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-color); height:fit-content;">
                    <h4 style="font-family:var(--font-heading); font-size:1.1rem; margin-bottom:12px;">Order Summary</h4>
                    ${items.map(i => `
                        <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:8px;">
                            <span>${i.name} x${i.quantity}</span>
                            <span>₹${(i.price * i.quantity).toLocaleString()}</span>
                        </div>
                    `).join('')}
                    <div style="border-top:1px solid var(--border-color); margin-top:12px; padding-top:12px; font-weight:800; font-size:1.1rem; display:flex; justify-content:space-between;">
                        <span>Total Payable</span>
                        <span>₹${totalAmount.toLocaleString()}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function processOrderCheckout() {
    const address = {
        full_name: document.getElementById("chk-name").value,
        phone: document.getElementById("chk-phone").value,
        house: document.getElementById("chk-house").value,
        city: document.getElementById("chk-city").value,
        state: document.getElementById("chk-state").value,
        pincode: document.getElementById("chk-pincode").value
    };

    const payment_method = document.querySelector('input[name="payment"]:checked')?.value || "UPI";
    const coupon_code = state.appliedCoupon ? state.appliedCoupon.code : "";
    const coupon_discount = state.appliedCoupon ? state.appliedCoupon.discount : 0;

    try {
        const res = await apiRequest("/orders/checkout", "POST", {
            address,
            payment_method,
            coupon_code,
            coupon_discount,
            delivery_fee: 0
        });

        toast("Order placed successfully!", "success");
        state.cart = [];
        updateCartBadge();
        navigateTo("orders");
    } catch (err) {
        toast(err.message, "error");
    }
}

// ==================== VIEW 6: PAST ORDERS & TRACKING ====================
async function renderOrdersView(container) {
    if (!state.user) return openLoginModal();
    try {
        const res = await apiRequest("/orders");
        const orders = res.orders || [];

        if (orders.length === 0) {
            container.innerHTML = `
                <div class="page-container" style="text-align:center; padding:80px 20px;">
                    <i class="fa-solid fa-box-open fa-4x" style="color:var(--text-muted); margin-bottom:20px;"></i>
                    <h2>No Orders Placed Yet</h2>
                    <button class="btn-primary" onclick="navigateTo('shop')" style="margin-top:16px;">Explore Marketplace</button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="page-container">
                <h1 class="section-title" style="margin-bottom:24px;">My Order History & Live Tracking</h1>
                ${orders.map(o => `
                    <div style="background:var(--bg-card); padding:24px; border-radius:var(--radius-md); border:1px solid var(--border-color); margin-bottom:24px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:12px; margin-bottom:16px;">
                            <div>
                                <span style="font-weight:700; font-size:1.1rem; color:var(--accent-gold);">Order #${o.order_number}</span>
                                <span style="font-size:0.85rem; color:var(--text-muted); margin-left:12px;">Date: ${o.created_at}</span>
                            </div>
                            <div>
                                <a href="/api/orders/${o.id}/invoice" target="_blank" class="btn-secondary" style="padding:6px 14px; font-size:0.8rem;"><i class="fa-solid fa-file-pdf"></i> Download PDF Invoice</a>
                            </div>
                        </div>

                        <!-- Visual Order Tracking Timeline -->
                        <div style="display:flex; justify-content:space-between; margin-bottom:24px; position:relative; padding:0 20px;">
                            ${o.tracking_timeline.map(step => `
                                <div style="text-align:center; flex:1; z-index:2;">
                                    <div style="width:32px; height:32px; border-radius:50%; background:${step.completed ? 'var(--accent-gold)' : 'var(--bg-main)'}; color:${step.completed ? '#000' : 'var(--text-muted)'}; display:flex; align-items:center; justify-content:center; margin:0 auto 6px auto; font-weight:700; font-size:0.85rem; border:2px solid var(--accent-gold);">
                                        <i class="fa-solid fa-${step.completed ? 'check' : 'clock'}"></i>
                                    </div>
                                    <div style="font-size:0.8rem; font-weight:700;">${step.status}</div>
                                    <div style="font-size:0.7rem; color:var(--text-muted);">${step.time}</div>
                                </div>
                            `).join('')}
                        </div>

                        <!-- Items List -->
                        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:12px;">
                            ${o.items.map(i => `
                                <div style="display:flex; gap:12px; background:var(--bg-main); padding:10px; border-radius:var(--radius-sm);">
                                    <img src="${i.image_url}" style="width:50px; height:65px; object-fit:cover; border-radius:4px;">
                                    <div>
                                        <div style="font-weight:600; font-size:0.85rem;">${i.product_name}</div>
                                        <div style="font-size:0.75rem; color:var(--text-muted);">Size: ${i.size} | Qty: ${i.quantity}</div>
                                        <div style="font-weight:700; font-size:0.85rem; color:var(--accent-gold);">₹${i.total_price.toLocaleString()}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (err) {
        toast("Failed to load orders", "error");
    }
}

// ==================== VIEW 7: WISHLIST ====================
async function renderWishlistView(container) {
    if (!state.user) return openLoginModal();
    await syncCartAndWishlist();
    const items = state.wishlist;

    container.innerHTML = `
        <div class="page-container">
            <h1 class="section-title" style="margin-bottom:24px;">Saved Wishlist Items (${items.length})</h1>
            <div class="products-grid" id="wishlist-grid"></div>
        </div>
    `;

    renderProductGridHTML("wishlist-grid", items);
}

// ==================== VIEW 8: ADMIN DASHBOARD ====================
async function renderAdminView(container) {
    if (!state.user || state.user.role !== 'admin') {
        toast("Admin privileges required", "error");
        return navigateTo("home");
    }

    try {
        const analytics = await apiRequest("/admin/analytics");
        container.innerHTML = `
            <div class="page-container">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
                    <h1 class="section-title">VASTRA Admin Control Center</h1>
                    <button class="btn-primary" onclick="openAddProductModal()"><i class="fa-solid fa-plus"></i> Add New Product</button>
                </div>

                <!-- Metrics Cards -->
                <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:20px; margin-bottom:30px;">
                    <div style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
                        <div style="font-size:0.8rem; color:var(--text-muted); text-transform:uppercase;">Total Revenue</div>
                        <div style="font-size:1.8rem; font-weight:800; color:var(--accent-gold);">₹${analytics.total_revenue.toLocaleString()}</div>
                    </div>
                    <div style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
                        <div style="font-size:0.8rem; color:var(--text-muted); text-transform:uppercase;">Total Orders</div>
                        <div style="font-size:1.8rem; font-weight:800;">${analytics.total_orders}</div>
                    </div>
                    <div style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
                        <div style="font-size:0.8rem; color:var(--text-muted); text-transform:uppercase;">Total Products</div>
                        <div style="font-size:1.8rem; font-weight:800;">${analytics.total_products}</div>
                    </div>
                    <div style="background:var(--bg-card); padding:20px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
                        <div style="font-size:0.8rem; color:var(--text-muted); text-transform:uppercase;">Registered Users</div>
                        <div style="font-size:1.8rem; font-weight:800;">${analytics.total_users}</div>
                    </div>
                </div>

                <!-- Low Stock Warnings Table -->
                <div style="background:var(--bg-card); padding:24px; border-radius:var(--radius-md); border:1px solid var(--border-color);">
                    <h3 style="font-family:var(--font-heading); font-size:1.1rem; margin-bottom:16px; color:#e53935;"><i class="fa-solid fa-triangle-exclamation"></i> Low Inventory Warnings (< 15 stock)</h3>
                    <table style="width:100%; border-collapse:collapse; font-size:0.88rem;">
                        <thead>
                            <tr style="border-bottom:1px solid var(--border-color); text-align:left;">
                                <th style="padding:8px;">Product</th>
                                <th style="padding:8px;">Brand</th>
                                <th style="padding:8px;">Size</th>
                                <th style="padding:8px;">Stock Qty</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${analytics.low_stock_items.map(item => `
                                <tr style="border-bottom:1px solid var(--border-color);">
                                    <td style="padding:8px;">${item.name}</td>
                                    <td style="padding:8px;">${item.brand}</td>
                                    <td style="padding:8px;">${item.size}</td>
                                    <td style="padding:8px; color:#e53935; font-weight:700;">${item.stock_qty}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    } catch (err) {
        toast("Failed to load admin dashboard", "error");
    }
}

// Quick View Modal & Size Guide Modal
function openQuickViewModal(productId) {
    navigateTo('product-detail', { productId });
}

function openSizeGuideModal() {
    const modal = document.getElementById("modal-backdrop");
    const body = document.getElementById("modal-body");
    body.innerHTML = `
        <div style="padding:10px;">
            <h2 style="font-family:var(--font-heading); margin-bottom:12px;">Interactive Size Finder Guide</h2>
            <p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:16px;">Standard Indian & International Sizing Matrix</p>
            <table style="width:100%; border-collapse:collapse; font-size:0.85rem; margin-bottom:20px;">
                <thead>
                    <tr style="background:var(--accent-gold); color:#000;">
                        <th style="padding:8px;">Size</th>
                        <th style="padding:8px;">Chest (Inches)</th>
                        <th style="padding:8px;">Waist (Inches)</th>
                        <th style="padding:8px;">Shoulder (Inches)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr style="border-bottom:1px solid var(--border-color);"><td style="padding:8px;">S</td><td style="padding:8px;">38"</td><td style="padding:8px;">30"</td><td style="padding:8px;">16.5"</td></tr>
                    <tr style="border-bottom:1px solid var(--border-color);"><td style="padding:8px;">M</td><td style="padding:8px;">40"</td><td style="padding:8px;">32"</td><td style="padding:8px;">17.5"</td></tr>
                    <tr style="border-bottom:1px solid var(--border-color);"><td style="padding:8px;">L</td><td style="padding:8px;">42"</td><td style="padding:8px;">34"</td><td style="padding:8px;">18.5"</td></tr>
                    <tr style="border-bottom:1px solid var(--border-color);"><td style="padding:8px;">XL</td><td style="padding:8px;">44"</td><td style="padding:8px;">36"</td><td style="padding:8px;">19.5"</td></tr>
                </tbody>
            </table>
            <button onclick="closeModal()" class="btn-primary" style="width:100%; padding:10px;">Got It</button>
        </div>
    `;
    modal.classList.add("active");
}

// Utility Toast Notifications
function toast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const el = document.createElement("div");
    el.className = "toast";
    let icon = "fa-info-circle";
    if (type === "success") icon = "fa-circle-check";
    if (type === "error") icon = "fa-triangle-exclamation";

    el.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(el);

    setTimeout(() => {
        el.style.opacity = "0";
        setTimeout(() => el.remove(), 300);
    }, 3000);
}
