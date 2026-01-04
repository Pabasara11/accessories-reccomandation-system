import cv2
import numpy as np

def extract_dominant_colors_bgr(img_bgr, k=3):
    pixels = img_bgr.reshape(-1, 3).astype(np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 0.2)
    _, _, centers = cv2.kmeans(pixels, k, None, criteria, 10, cv2.KMEANS_PP_CENTERS)
    return [tuple(map(int, c)) for c in centers.astype(np.uint8)]

def color_tone_warm_or_cool(bgr):
    hsv = cv2.cvtColor(np.uint8([[bgr]]), cv2.COLOR_BGR2HSV)[0][0]
    h = hsv[0]
    return "warm" if (h < 40 or h > 160) else "cool"

def pattern_is_busy(img_bgr, thresh=0.08):
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 50, 150)
    return (edges > 0).mean() >= thresh

def load_image_bgr_from_bytes(data):
    arr = np.frombuffer(data, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Invalid image bytes")
    return img

def explain_color_pattern(img_bgr):
    centers = extract_dominant_colors_bgr(img_bgr, k=3)
    tone_counts = {"warm": 0, "cool":  0}
    for c in centers:
        tone_counts[color_tone_warm_or_cool(c)] += 1
    tone = "warm" if tone_counts["warm"] >= tone_counts["cool"] else "cool"
    busy = pattern_is_busy(img_bgr)
    return {"tone": tone, "pattern": "busy" if busy else "solid"}
