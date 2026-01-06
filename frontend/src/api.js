const API_BASE = 'http://localhost:5000'

export const api = {
  // Health check
  health: () => fetch(`${API_BASE}/health`).then(r => r.json()),

  // Recommendations
  getRecommendations: (formData) => 
    fetch(`${API_BASE}/recommendations`, {
      method: 'POST',
      body: formData
    }).then(r => r.json()),

  // Wardrobe
  getWardrobe: (userId = 'demo') => 
    fetch(`${API_BASE}/wardrobe? user_id=${userId}`).then(r => r.json()),

  addToWardrobe: (formData) =>
    fetch(`${API_BASE}/wardrobe/add`, {
      method: 'POST',
      body: formData
    }).then(r => r.json()),

  updateWardrobeItem: (itemId, formData) =>
    fetch(`${API_BASE}/wardrobe/${itemId}`, {
      method: 'PUT',
      body: formData
    }).then(r => r.json()),

  deleteWardrobeItem: (itemId) =>
    fetch(`${API_BASE}/wardrobe/${itemId}`, {
      method: 'DELETE'
    }).then(r => r.json()),

  // Usage
  logUsage: (data) =>
    fetch(`${API_BASE}/usage/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(r => r.json()),

  getUsageHistory: (itemId) =>
    fetch(`${API_BASE}/usage/history/${itemId}`).then(r => r.json()),

  getUsageStats: (itemId) =>
    fetch(`${API_BASE}/usage/stats/${itemId}`).then(r => r.json()),

  // Outfits
  getOutfits: (userId = 'demo') =>
    fetch(`${API_BASE}/outfits?user_id=${userId}`).then(r => r.json()),

  saveOutfit: (data) =>
    fetch(`${API_BASE}/outfits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(r => r.json()),

  deleteOutfit: (outfitId) =>
    fetch(`${API_BASE}/outfits/${outfitId}`, {
      method: 'DELETE'
    }).then(r => r.json()),

  wearOutfit: (outfitId) =>
    fetch(`${API_BASE}/outfits/${outfitId}/wear`, {
      method: 'POST'
    }).then(r => r.json()),

  // Preferences
  getPreferences: (userId = 'demo') =>
    fetch(`${API_BASE}/preferences?user_id=${userId}`).then(r => r.json()),

  updatePreferences: (data) =>
    fetch(`${API_BASE}/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).then(r => r.json()),

  // Analytics
  getAnalytics: (userId = 'demo') =>
    fetch(`${API_BASE}/analytics?user_id=${userId}`).then(r => r.json()),
}

export const getImageUrl = (path) => {
  if (! path) return null
  if (path.startsWith('http')) return path
  if (path.startsWith('/uploads')) return `${API_BASE}${path}`
  return `${API_BASE}/uploads/${path}`
}