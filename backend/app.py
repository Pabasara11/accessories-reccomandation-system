import json, os, numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from recommendation import load_reranker, load_accessory_index, recommend_top3_per_category
from utils import load_image_bgr_from_bytes, explain_color_pattern

MODELS_DIR = os.environ.get("MODELS_DIR", "../models")
app = Flask(__name__)
CORS(app)

accessory_embs, accessory_meta = load_accessory_index(MODELS_DIR)
reranker = load_reranker(os.path.join(MODELS_DIR, "reranker_mlp.pth"))
WARDROBE = {}

@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "embs_shape": list(accessory_embs.shape)})

@app.route("/wardrobe/add", methods=["POST"])
def wardrobe_add():
    data = request.json
    user_id = data.get("user_id", "demo")
    item = data.get("item")
    if not item or not item.get("id"):
        return jsonify({"error": "missing item"}), 400
    item.setdefault("source", "wardrobe")
    item.setdefault("availability_status", "available")
    item.setdefault("last_used_date", None)
    item.setdefault("usage_count", 0)
    WARDROBE.setdefault(user_id, []).append(item)
    return jsonify({"ok": True, "count": len(WARDROBE[user_id])})

@app.route("/recommendations", methods=["POST"])
def recommendations():
    # Handle both form-data (with file) and JSON
    if request.content_type and 'application/json' in request.content_type:
        data = request.json or {}
        user_id = data.get("user_id", "demo")
        occasion = data.get("occasion", "formal")
        figure_size = data.get("figure_size", "M")
        preferred_color = data.get("preferred_color", "")
        preferred_brand = data.get("preferred_brand", "")
        dress_image_file = None
        dress_text = data.get("dress_text", "")
    else:
        # Form data (multipart)
        user_id = request.form.get("user_id", "demo")
        occasion = request.form.get("occasion", "formal")
        figure_size = request.form.get("figure_size", "M")
        preferred_color = request.form.get("preferred_color", "")
        preferred_brand = request.form.get("preferred_brand", "")
        dress_image_file = request.files.get("dress_image")
        dress_text = request.form.get("dress_text", "")
    
    # Dress analysis
    dress_attrs = {"tone": "cool", "pattern": "solid"}
    
    # Image mode
    if dress_image_file:
        img_bytes = dress_image_file.read()
        img_bgr = load_image_bgr_from_bytes(img_bytes)
        dress_attrs = explain_color_pattern(img_bgr)
    elif dress_text:
        # Text mode (simple heuristics)
        dress_attrs["tone"] = "cool" if ("navy" in dress_text.lower() or "blue" in dress_text.lower()) else "warm"
        dress_attrs["pattern"] = "busy" if ("floral" in dress_text.lower() or "pattern" in dress_text.lower()) else "solid"
    
    # Use mean embedding (placeholder)
    dress_emb = np.mean(accessory_embs, axis=0)
    
    prefs = {
        "occasion": occasion,
        "figure_size": figure_size,
        "preferred_color": preferred_color,
        "preferred_brand":  preferred_brand,
        "formality": occasion
    }
    
    out = recommend_top3_per_category(dress_emb, dress_attrs, accessory_meta, accessory_embs, prefs, False)
    return jsonify({"dress_attrs": dress_attrs, "results": out})

if __name__ == "__main__": 
    app.run(host="0.0.0.0", port=5000)
