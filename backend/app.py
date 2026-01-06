import os
import uuid
from datetime import datetime
from werkzeug.utils import secure_filename
from dotenv import load_dotenv

import numpy as np
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# Import MongoDB functions
from database import (
    add_wardrobe_item, get_wardrobe_items, get_wardrobe_item,
    update_wardrobe_item, delete_wardrobe_item,
    log_usage, get_usage_history, get_usage_stats,
    save_outfit, get_outfits, delete_outfit, mark_outfit_worn,
    get_preferences, update_preferences,
    get_wardrobe_analytics
)

from recommendation import load_reranker, load_accessory_index, recommend_top3_per_category
from utils import load_image_bgr_from_bytes, explain_color_pattern

load_dotenv()

# Config
MODELS_DIR = os.getenv("MODELS_DIR", "../models")
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), os.getenv('UPLOAD_FOLDER', 'uploads'))
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

CORS(app)

# Load ML models at startup
print("⏳ Loading models...")
accessory_embs, accessory_meta = load_accessory_index(MODELS_DIR)
reranker = load_reranker(os.path.join(MODELS_DIR, "reranker_mlp.pth"))
print("✅ Models loaded successfully")

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# ========== HEALTH CHECK ==========

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status":  "ok",
        "embs_shape": list(accessory_embs.shape),
        "database": "MongoDB",
        "upload_folder":  UPLOAD_FOLDER
    })

# ========== STATIC FILES ==========

@app.route("/uploads/<path:filename>")
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# ========== WARDROBE CRUD ==========

@app.route("/wardrobe", methods=["GET"])
def get_wardrobe():
    user_id = request.args.get("user_id", "demo")
    items = get_wardrobe_items(user_id)
    
    # Enrich with usage stats
    for item in items:
        stats = get_usage_stats(item['id'])
        item.update(stats)
        # Add image URL
        if item.get('image_path'):
            item['image_url'] = f"/uploads/{item['image_path']}"
    
    return jsonify(items)

@app.route("/wardrobe/add", methods=["POST"])
def add_to_wardrobe():
    user_id = request.form.get("user_id", "demo")
    category = request.form.get("category")
    brand = request.form.get("brand", "")
    colors = request.form.get("colors", "")
    material = request.form.get("material", "")
    style = request.form.get("style", "")
    formality = request.form.get("formality", "")
    price = request.form.get("price")
    
    # Handle image upload
    image_path = None
    if 'image' in request.files:
        file = request.files['image']
        if file and allowed_file(file.filename):
            filename = secure_filename(f"{uuid.uuid4().hex}_{file.filename}")
            file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
            image_path = filename
    
    item_data = {
        'user_id': user_id,
        'category': category,
        'brand': brand,
        'colors': colors,
        'material': material,
        'style': style,
        'formality': formality,
        'price': float(price) if price else None,
        'image_path':  image_path
    }
    
    item = add_wardrobe_item(item_data)
    if item.get('image_path'):
        item['image_url'] = f"/uploads/{item['image_path']}"
    
    return jsonify({"ok": True, "item": item})

@app.route("/wardrobe/<item_id>", methods=["PUT"])
def update_item(item_id):
    updates = {}
    
    if request.form.get("brand"):
        updates['brand'] = request.form.get("brand")
    if request.form.get("availability_status"):
        updates['availability_status'] = request.form.get("availability_status")
    if request.form.get("colors"):
        updates['colors'] = request.form.get("colors")
    if request.form.get("material"):
        updates['material'] = request.form.get("material")
    
    # Handle new image upload
    if 'image' in request.files:
        file = request.files['image']
        if file and allowed_file(file.filename):
            filename = secure_filename(f"{uuid.uuid4().hex}_{file.filename}")
            file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
            updates['image_path'] = filename
    
    item = update_wardrobe_item(item_id, updates)
    if item and item.get('image_path'):
        item['image_url'] = f"/uploads/{item['image_path']}"
    
    return jsonify({"ok": True, "item": item})

@app.route("/wardrobe/<item_id>", methods=["DELETE"])
def delete_item(item_id):
    delete_wardrobe_item(item_id)
    return jsonify({"ok": True})

# ========== USAGE TRACKING ==========

@app.route("/usage/log", methods=["POST"])
def log_item_usage():
    data = request.json
    user_id = data.get("user_id", "demo")
    item_id = data.get("item_id")
    occasion = data.get("occasion", "")
    worn_date = data.get("worn_date")  # ISO string or None
    
    log_usage(user_id, item_id, occasion, worn_date)
    return jsonify({"ok": True})

@app.route("/usage/history/<item_id>", methods=["GET"])
def usage_history(item_id):
    history = get_usage_history(item_id)
    return jsonify(history)

@app.route("/usage/stats/<item_id>", methods=["GET"])
def usage_stats(item_id):
    stats = get_usage_stats(item_id)
    return jsonify(stats)

# ========== RECOMMENDATIONS (ENHANCED) ==========

@app.route("/recommendations", methods=["POST"])
def recommendations():
    # Handle both form-data (with file) and JSON
    if request.content_type and 'application/json' in request.content_type:
        data = request.json or {}
        user_id = data.get("user_id", "demo")
        occasion = data.get("occasion", "formal")
        wardrobe_only = data.get("wardrobe_only", False)
        dress_image_file = None
        dress_text = data.get("dress_text", "")
    else:
        user_id = request.form.get("user_id", "demo")
        occasion = request.form.get("occasion", "formal")
        wardrobe_only = request.form.get("wardrobe_only", "false").lower() == "true"
        dress_image_file = request.files.get("dress_image")
        dress_text = request.form.get("dress_text", "")
    
    # Dress analysis
    dress_attrs = {"tone": "cool", "pattern": "solid"}
    dress_image_url = None
    
    if dress_image_file and allowed_file(dress_image_file.filename):
        # Save dress image
        filename = secure_filename(f"dress_{uuid.uuid4().hex}_{dress_image_file.filename}")
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        dress_image_file.save(filepath)
        dress_image_url = f"/uploads/{filename}"
        
        # Analyze
        with open(filepath, 'rb') as f:
            img_bytes = f.read()
        img_bgr = load_image_bgr_from_bytes(img_bytes)
        dress_attrs = explain_color_pattern(img_bgr)
    elif dress_text:
        dress_attrs["tone"] = "cool" if ("navy" in dress_text.lower() or "blue" in dress_text.lower()) else "warm"
        dress_attrs["pattern"] = "busy" if ("floral" in dress_text.lower() or "pattern" in dress_text.lower()) else "solid"
    
    # Load user preferences from DB
    prefs_db = get_preferences(user_id)
    figure_size = prefs_db.get('figure_size', 'M')
    preferred_colors = ','.join(prefs_db.get('preferred_colors', []))
    preferred_brands = ','.join(prefs_db.get('preferred_brands', []))
    preferred_style = prefs_db.get('preferred_style', '')
    
    # Get wardrobe items
    wardrobe_items = get_wardrobe_items(user_id)
    
    combined_meta = []
    
    # Add wardrobe items with usage stats
    for item in wardrobe_items:
        stats = get_usage_stats(item['id'])
        meta_item = {
            'id': item['id'],
            'category': item.get('category'),
            'brand': item.get('brand', ''),
            'colors': item.get('colors', ''),
            'material': item.get('material', ''),
            'style': item.get('style', ''),
            'formality': item.get('formality', ''),
            'price': item.get('price'),
            'image_url': f"/uploads/{item['image_path']}" if item.get('image_path') else '',
            'source': 'wardrobe',
            'availability_status': item.get('availability_status', 'available'),
            'last_used_within_week': stats['recent_reuse'],
            'high_freq':  stats['high_freq'],
            'last_worn': stats['last_worn'],
            'days_since_last_wear': stats['days_since_last_wear']
        }
        combined_meta.append(meta_item)
    
    # Add catalog items (if not wardrobe-only)
    if not wardrobe_only:
        combined_meta.extend(accessory_meta)
    
    # Placeholder dress embedding (TODO: compute real CLIP embedding)
    dress_emb = np.mean(accessory_embs, axis=0)
    
    prefs = {
        "occasion": occasion,
        "figure_size": figure_size,
        "preferred_color":  preferred_colors,
        "preferred_brand": preferred_brands,
        "preferred_style": preferred_style,
        "formality": occasion
    }
    
    # Get recommendations
    results = recommend_top3_per_category(
        dress_emb, dress_attrs, combined_meta,
        accessory_embs, prefs, wardrobe_only
    )
    
    return jsonify({
        "dress_attrs": dress_attrs,
        "dress_image_url": dress_image_url,
        "results":  results
    })

# ========== SAVED OUTFITS ==========

@app.route("/outfits", methods=["GET"])
def get_saved_outfits():
    user_id = request.args.get("user_id", "demo")
    outfits = get_outfits(user_id)
    
    # Enrich with item details
    for outfit in outfits:
        if outfit.get('dress_image_path'):
            outfit['dress_image_url'] = f"/uploads/{outfit['dress_image_path']}"
        
        # Get full item details
        item_details = []
        for item_id in outfit.get('items', []):
            item = get_wardrobe_item(item_id)
            if item:
                if item.get('image_path'):
                    item['image_url'] = f"/uploads/{item['image_path']}"
                item_details.append(item)
        outfit['item_details'] = item_details
    
    return jsonify(outfits)

@app.route("/outfits", methods=["POST"])
def create_outfit():
    data = request.json
    user_id = data.get("user_id", "demo")
    name = data.get("name")
    items = data.get("items", [])  # list of item IDs
    occasion = data.get("occasion", "")
    dress_image_path = data.get("dress_image_path", "")
    
    outfit = save_outfit(user_id, name, items, occasion, dress_image_path)
    if outfit.get('dress_image_path'):
        outfit['dress_image_url'] = f"/uploads/{outfit['dress_image_path']}"
    
    return jsonify({"ok": True, "outfit": outfit})

@app.route("/outfits/<outfit_id>", methods=["DELETE"])
def remove_outfit(outfit_id):
    delete_outfit(outfit_id)
    return jsonify({"ok":  True})

@app.route("/outfits/<outfit_id>/wear", methods=["POST"])
def wear_outfit(outfit_id):
    """Mark outfit as worn and log usage for all items"""
    from bson import ObjectId
    from database import outfits_collection
    
    outfit = outfits_collection.find_one({'_id': ObjectId(outfit_id)})
    if not outfit:
        return jsonify({"error": "Outfit not found"}), 404
    
    # Mark outfit worn
    mark_outfit_worn(outfit_id)
    
    # Log usage for each item
    for item_id in outfit.get('items', []):
        log_usage(outfit['user_id'], item_id, outfit.get('occasion', ''))
    
    return jsonify({"ok": True})

# ========== USER PREFERENCES ==========

@app.route("/preferences", methods=["GET"])
def get_user_preferences():
    user_id = request.args.get("user_id", "demo")
    prefs = get_preferences(user_id)
    return jsonify(prefs)

@app.route("/preferences", methods=["PUT"])
def update_user_preferences():
    data = request.json
    user_id = data.get("user_id", "demo")
    
    updates = {}
    if 'figure_size' in data:
        updates['figure_size'] = data['figure_size']
    if 'preferred_colors' in data: 
        updates['preferred_colors'] = data['preferred_colors'] if isinstance(data['preferred_colors'], list) else [data['preferred_colors']]
    if 'preferred_brands' in data: 
        updates['preferred_brands'] = data['preferred_brands'] if isinstance(data['preferred_brands'], list) else [data['preferred_brands']]
    if 'preferred_style' in data:
        updates['preferred_style'] = data['preferred_style']
    if 'budget_min' in data:
        updates['budget_min'] = data['budget_min']
    if 'budget_max' in data: 
        updates['budget_max'] = data['budget_max']
    
    prefs = update_preferences(user_id, updates)
    return jsonify({"ok": True, "preferences": prefs})

# ========== ANALYTICS ==========

@app.route("/analytics", methods=["GET"])
def analytics():
    user_id = request.args.get("user_id", "demo")
    stats = get_wardrobe_analytics(user_id)
    return jsonify(stats)

# ========== RUN ==========

if __name__ == "__main__":
    port = int(os.getenv("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)