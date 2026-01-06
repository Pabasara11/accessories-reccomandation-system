from pymongo import MongoClient
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv

load_dotenv()

# MongoDB Connection
MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017/wardrobe_db')
client = MongoClient(MONGO_URI)
db = client.wardrobe_db

# Collections
wardrobe_collection = db.wardrobe_items
usage_collection = db.usage_logs
outfits_collection = db.saved_outfits
preferences_collection = db.user_preferences

# ========== WARDROBE ITEMS ==========

def add_wardrobe_item(data):
    """Add new accessory to wardrobe"""
    data['created_at'] = datetime.utcnow()
    data['availability_status'] = data.get('availability_status', 'available')
    data['source'] = 'wardrobe'
    result = wardrobe_collection.insert_one(data)
    data['_id'] = str(result.inserted_id)
    return data

def get_wardrobe_items(user_id='demo'):
    """Get all wardrobe items for a user"""
    items = list(wardrobe_collection.find({'user_id': user_id}))
    for item in items:
        item['_id'] = str(item['_id'])
        item['id'] = item['_id']
    return items

def get_wardrobe_item(item_id):
    """Get single item by ID"""
    from bson import ObjectId
    try:
        item = wardrobe_collection.find_one({'_id': ObjectId(item_id)})
        if item:
            item['_id'] = str(item['_id'])
            item['id'] = item['_id']
        return item
    except: 
        return None

def update_wardrobe_item(item_id, updates):
    """Update wardrobe item"""
    from bson import ObjectId
    wardrobe_collection.update_one(
        {'_id': ObjectId(item_id)},
        {'$set': updates}
    )
    return get_wardrobe_item(item_id)

def delete_wardrobe_item(item_id):
    """Delete wardrobe item"""
    from bson import ObjectId
    wardrobe_collection.delete_one({'_id': ObjectId(item_id)})
    usage_collection.delete_many({'item_id': item_id})

# ========== USAGE TRACKING ==========

def log_usage(user_id, item_id, occasion='', worn_date=None):
    """Log when an item was worn"""
    if worn_date is None:
        worn_date = datetime.utcnow()
    elif isinstance(worn_date, str):
        worn_date = datetime.fromisoformat(worn_date)
    
    log = {
        'user_id':  user_id,
        'item_id': item_id,
        'worn_date': worn_date,
        'occasion': occasion
    }
    usage_collection.insert_one(log)

def get_usage_history(item_id):
    """Get all usage logs for an item"""
    logs = list(usage_collection.find({'item_id': item_id}).sort('worn_date', -1))
    for log in logs:
        log['_id'] = str(log['_id'])
        if isinstance(log.get('worn_date'), datetime):
            log['worn_date'] = log['worn_date'].isoformat()
    return logs

def get_usage_stats(item_id):
    """Get usage statistics for an item"""
    now = datetime.utcnow()
    week_ago = now - timedelta(days=7)
    month_ago = now - timedelta(days=30)
    
    worn_last_week = usage_collection.count_documents({
        'item_id': item_id,
        'worn_date': {'$gte': week_ago}
    })
    
    worn_last_month = usage_collection.count_documents({
        'item_id': item_id,
        'worn_date': {'$gte': month_ago}
    })
    
    most_recent = usage_collection.find_one(
        {'item_id': item_id},
        sort=[('worn_date', -1)]
    )
    
    last_worn = None
    days_since = None
    if most_recent and most_recent.get('worn_date'):
        if isinstance(most_recent['worn_date'], datetime):
            last_worn = most_recent['worn_date'].isoformat()
            days_since = (now - most_recent['worn_date']).days
    
    return {
        'last_worn': last_worn,
        'worn_last_week': worn_last_week,
        'worn_last_month': worn_last_month,
        'high_freq': worn_last_month >= 5,
        'recent_reuse': worn_last_week > 0,
        'days_since_last_wear': days_since
    }

# ========== SAVED OUTFITS ==========

def save_outfit(user_id, name, items, occasion='', dress_image_path=''):
    """Save a complete outfit"""
    outfit = {
        'user_id': user_id,
        'name': name,
        'dress_image_path': dress_image_path,
        'occasion': occasion,
        'items':  items,
        'created_at': datetime.utcnow(),
        'last_worn': None
    }
    result = outfits_collection.insert_one(outfit)
    outfit['_id'] = str(result.inserted_id)
    outfit['id'] = outfit['_id']
    outfit['created_at'] = outfit['created_at'].isoformat()
    return outfit

def get_outfits(user_id='demo'):
    """Get all saved outfits for a user"""
    outfits = list(outfits_collection.find({'user_id': user_id}).sort('created_at', -1))
    for outfit in outfits:
        outfit['_id'] = str(outfit['_id'])
        outfit['id'] = outfit['_id']
        if isinstance(outfit.get('created_at'), datetime):
            outfit['created_at'] = outfit['created_at'].isoformat()
        if outfit.get('last_worn') and isinstance(outfit['last_worn'], datetime):
            outfit['last_worn'] = outfit['last_worn'].isoformat()
    return outfits

def delete_outfit(outfit_id):
    """Delete a saved outfit"""
    from bson import ObjectId
    outfits_collection.delete_one({'_id': ObjectId(outfit_id)})

def mark_outfit_worn(outfit_id):
    """Mark outfit as worn today"""
    from bson import ObjectId
    outfits_collection.update_one(
        {'_id': ObjectId(outfit_id)},
        {'$set': {'last_worn': datetime.utcnow()}}
    )

# ========== USER PREFERENCES ==========

def get_preferences(user_id='demo'):
    """Get user preferences"""
    prefs = preferences_collection.find_one({'user_id': user_id})
    if not prefs:
        prefs = {
            'user_id': user_id,
            'figure_size': 'M',
            'preferred_colors': [],
            'preferred_brands': [],
            'preferred_style': 'casual',
            'budget_min': None,
            'budget_max':  None
        }
        preferences_collection.insert_one(prefs)
    
    if prefs.get('_id'):
        prefs['_id'] = str(prefs['_id'])
    return prefs

def update_preferences(user_id, updates):
    """Update user preferences"""
    preferences_collection.update_one(
        {'user_id': user_id},
        {'$set': updates},
        upsert=True
    )
    return get_preferences(user_id)

# ========== ANALYTICS ==========

def get_wardrobe_analytics(user_id='demo'):
    """Get analytics for user's wardrobe"""
    items = get_wardrobe_items(user_id)
    
    total_items = len(items)
    total_value = sum(item.get('price', 0) or 0 for item in items)
    
    usage_counts = {}
    for item in items:
        count = usage_collection.count_documents({'item_id': item['id']})
        if count > 0:
            usage_counts[item['id']] = {
                'item':  item,
                'count': count,
                'cost_per_wear': (item.get('price', 0) or 0) / count if count > 0 else 0
            }
    
    most_worn = sorted(usage_counts.values(), key=lambda x: x['count'], reverse=True)[: 5]
    
    worn_items = len([i for i in items if usage_collection.count_documents({'item_id': i['id']}) > 0])
    utilization_rate = (worn_items / total_items * 100) if total_items > 0 else 0
    
    category_counts = {}
    for item in items:
        cat = item.get('category', 'other')
        category_counts[cat] = category_counts.get(cat, 0) + 1
    
    return {
        'total_items': total_items,
        'total_value': total_value,
        'utilization_rate': round(utilization_rate, 1),
        'most_worn':  most_worn,
        'category_breakdown': category_counts,
        'worn_items': worn_items,
        'unworn_items': total_items - worn_items
    }