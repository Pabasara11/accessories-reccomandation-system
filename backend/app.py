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
    user_id = request.form.get("user_id") or (request.json or {}).get("user_id", "demo")
    occasion = request.form.get("occasion") or (request.json or {}).get("occasion", "formal")
    figure_size = request.form.get("figure_size") or (request.json or {}).get("figure_size", "M")
    preferred_color = request.form.get("preferred_color") or (request.json or {}).get("preferred_color", "")
    preferred_brand = request.form.get("preferred_brand") or (request.json or {}).get("preferred_brand", "")
    dress_attrs = {"tone": "cool", "pattern": "solid"}
    if "dress_image" in request.files:
        img_bytes = request.files["dress_image"].read()
        img_bgr = load_image_bgr_from_bytes(img_bytes)
        dress_attrs = explain_color_pattern(img_bgr)
    dress_emb = np.mean(accessory_embs, axis=0)
    prefs = {"occasion": occasion, "figure_size": figure_size, "preferred_color": preferred_color, "preferred_brand": preferred_brand, "formality": occasion}
    out = recommend_top3_per_category(dress_emb, dress_attrs, accessory_meta, accessory_embs, prefs, False)
    return jsonify({"dress_attrs": dress_attrs, "results": out})

if__name__ == "__main__": 
    app.run(host="0.0.0.0", port=5000)
