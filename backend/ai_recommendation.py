import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from database import get_db_connection

def build_product_feature_matrix():
    conn = get_db_connection()
    df = pd.read_sql_query("""
        SELECT p.id, p.name, p.brand, p.gender, c.name as category_name, 
               p.fabric, p.fit, p.pattern, p.description
        FROM products p
        JOIN categories c ON p.category_id = c.id
    """, conn)
    conn.close()

    if df.empty:
        return df, None

    # Combine text features for TF-IDF vectorization
    df['combined_features'] = df.apply(
        lambda x: f"{x['name']} {x['brand']} {x['gender']} {x['category_name']} {x['fabric']} {x['fit']} {x['pattern']} {x['description']}",
        axis=1
    )

    tfidf = TfidfVectorizer(stop_words='english')
    tfidf_matrix = tfidf.fit_transform(df['combined_features'])
    cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)

    return df, cosine_sim

def get_similar_products(product_id, top_n=6):
    df, cosine_sim = build_product_feature_matrix()
    if df is None or df.empty or product_id not in df['id'].values:
        return []

    idx = df.index[df['id'] == product_id][0]
    sim_scores = list(enumerate(cosine_sim[idx]))
    sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
    
    # Exclude self
    sim_scores = [s for s in sim_scores if s[0] != idx][:top_n]
    product_indices = [i[0] for i in sim_scores]

    recommended_ids = df['id'].iloc[product_indices].tolist()

    # Fetch product details from DB
    conn = get_db_connection()
    placeholders = ','.join(['?'] * len(recommended_ids))
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM products WHERE id IN ({placeholders})", recommended_ids)
    products = [dict(row) for row in cursor.fetchall()]
    conn.close()

    return products

def get_user_ai_recommendations(user_id=None, top_n=6):
    """
    Recommends products based on user browsing history or overall popular featured items.
    """
    conn = get_db_connection()
    cursor = conn.cursor()

    if user_id:
        cursor.execute("SELECT product_id FROM browsing_history WHERE user_id = ? ORDER BY viewed_at DESC LIMIT 3", (user_id,))
        recent_views = cursor.fetchall()
        if recent_views:
            last_product_id = recent_views[0]['product_id']
            conn.close()
            return get_similar_products(last_product_id, top_n=top_n)

    # Fallback to featured & trending products
    cursor.execute("SELECT * FROM products WHERE is_featured = 1 OR is_trending = 1 ORDER BY rating DESC LIMIT ?", (top_n,))
    products = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return products

def get_complete_look_recommendations(product_id, top_n=4):
    """
    Recommends complementary products (e.g. Footwear & Accessories if viewing clothing).
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT gender, category_id FROM products WHERE id = ?", (product_id,))
    prod = cursor.fetchone()
    
    if not prod:
        conn.close()
        return []

    gender = prod['gender']

    # Find footwear and accessories for the same gender/unisex
    cursor.execute("""
        SELECT * FROM products 
        WHERE (gender = ? OR gender = 'Unisex') 
          AND (category_id IN (11, 12, 13, 14))
          AND id != ?
        ORDER BY rating DESC LIMIT ?
    """, (gender, product_id, top_n))
    
    complementary = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return complementary
