import json, os, numpy as np, torch
from sklearn.metrics.pairwise import cosine_similarity

class RerankerMLP(torch.nn.Module):
    def __init__(self, in_dim=8, hidden=64):
        super().__init__()
        self.net = torch.nn.Sequential(
            torch.nn.Linear(in_dim, hidden), torch.nn.ReLU(),
            torch.nn.Linear(hidden, hidden), torch.nn.ReLU(),
            torch.nn.Linear(hidden, 1), torch.nn.Sigmoid()
        )
    def forward(self, x): return self.net(x)

def load_reranker(path):
    model = RerankerMLP()
    if os.path.exists(path):
        model.load_state_dict(torch.load(path, map_location="cpu"))
    model.eval()
    return model

def load_accessory_index(models_dir):
    emb_path = os.path.join(models_dir, "clip_index", "accessory_embs.npz")
    meta_path = os.path.join(models_dir, "clip_index", "accessory_meta.json")
    embs = np.load(emb_path)["embs"]
    with open(meta_path, "r") as f:
        meta = json.load(f)
    return embs, meta

def color_harmony_score(dress_tone, accessory_material):
    if not accessory_material:  return 0.5
    am = accessory_material.lower()
    if dress_tone == "warm":
        return 1.0 if ("gold" in am or "leather" in am) else 0.6
    return 1.0 if ("silver" in am or "platinum" in am) else 0.6

def formality_fit_score(dress_formality, acc_formality):
    if not acc_formality: return 0.6
    return 1.0 if dress_formality == acc_formality else 0.7

def figure_size_proportion_score(figure_size, category):
    s = (figure_size or "").lower()
    c = (category or "").lower()
    if s in ["s", "xs"] and c in ["bag", "necklace"]:  return 0.8
    if s in ["xl", "xxl"] and c in ["bag", "necklace", "earrings"]: return 0.9
    return 0.85

def combine_score(sim, rule_s, pers_s, reuse_p, hf_p, avail_p):
    return 0.5*sim + 0.3*rule_s + 0.2*pers_s - (reuse_p + hf_p + avail_p)

def recommend_top3_per_category(dress_emb, dress_attrs, meta, embs, user_prefs, wardrobe_only=False):
    sims = cosine_similarity(dress_emb.reshape(1, -1), embs).reshape(-1)
    occasion = user_prefs.get("occasion", "formal").lower()
    relevant = {"formal": ["watch","bag","earrings","necklace","bracelet","belt"],
                "office": ["watch","bag","belt"], "casual": ["bag","bracelet","sunglasses"]}.get(occasion, ["watch","bag","earrings","necklace"])
    tone = dress_attrs.get("tone", "cool")
    formality = user_prefs.get("formality", occasion)
    figure_size = user_prefs.get("figure_size", "M")
    items = []
    for i, m in enumerate(meta):
        cat = m.get("category", "")
        if cat not in relevant: continue
        if wardrobe_only and m.get("source") != "wardrobe": continue
        rule_s = (color_harmony_score(tone, m.get("material","")) + formality_fit_score(formality, m.get("formality","")) + figure_size_proportion_score(figure_size, cat)) / 3.0
        pers = 0.0
        if user_prefs.get("preferred_color","").lower() in (m.get("colors","") or "").lower(): pers += 0.2
        if user_prefs.get("preferred_brand","").lower() in (m.get("brand","") or "").lower(): pers += 0.2
        reuse_p = 0.2 if m.get("last_used_within_week", False) else 0.0
        hf_p = 0.2 if m.get("high_freq", False) else 0.0
        avail_p = 0.4 if m.get("availability_status","available").lower() != "available" else 0.0
        score = combine_score(float(sims[i]), rule_s, pers, reuse_p, hf_p, avail_p)
        expl = [f"{tone.capitalize()} tone → color harmony", f"Formality fit", f"Proportion fit"]
        if reuse_p > 0: expl.append("Used this week")
        if hf_p > 0: expl.append("High recent usage")
        if avail_p > 0: expl.append("Availability issue")
        items.append({"score": score, "similarity": float(sims[i]), "category": cat, "id": m.get("id"), "image_url": m.get("image_url"), "source": m.get("source","wardrobe"), "brand": m.get("brand"), "price": m.get("price"), "explanation": "; ".join(expl)})
    out = {}
    for cat in relevant:
        cand = [x for x in items if x["category"] == cat]
        cand.sort(key=lambda x: x["score"], reverse=True)
        out[cat] = cand[:3]
    return out
