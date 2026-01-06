import React, { useState, useEffect } from 'react'
import { Plus, Trash2, Edit2, Loader2, Package } from 'lucide-react'
import { api, getImageUrl } from '../api'

export default function WardrobePage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)

  useEffect(() => {
    loadWardrobe()
  }, [])

  const loadWardrobe = async () => {
    setLoading(true)
    try {
      const data = await api.getWardrobe('demo')
      setItems(data)
    } catch (err) {
      console.error('Failed to load wardrobe:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (itemId) => {
    if (!confirm('Are you sure you want to delete this item?')) return
    
    try {
      await api.deleteWardrobeItem(itemId)
      setItems(items.filter(item => item.id !== itemId))
    } catch (err) {
      alert('Failed to delete item')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">My Wardrobe</h1>
          <p className="text-gray-600">Manage your accessory collection</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn btn-primary flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Item
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {/* Empty State */}
      {!loading && items.length === 0 && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No items yet</h3>
          <p className="text-gray-600 mb-6">Start building your wardrobe by adding accessories</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn btn-primary"
          >
            Add Your First Item
          </button>
        </div>
      )}

      {/* Items Grid */}
      {!loading && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map(item => (
            <div key={item.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden card-hover">
              {/* Image */}
              <div className="h-48 bg-gray-100">
                <img
                  src={getImageUrl(item.image_url) || 'https://via.placeholder.com/300x300? text=No+Image'}
                  alt={item.category}
                  className="w-full h-full object-contain"
                  onError={(e) => e.target.src = 'https://via.placeholder.com/300x300?text=No+Image'}
                />
              </div>

              {/* Content */}
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 capitalize mb-1">
                  {item.category}
                </h3>
                <p className="text-sm text-gray-600 mb-2">{item.brand || 'No brand'}</p>
                
                {item.price && (
                  <p className="text-sm font-semibold text-gray-900 mb-2">
                    ${item.price.toFixed(2)}
                  </p>
                )}

                {/* Usage Stats */}
                <div className="flex gap-2 mb-3">
                  {item.worn_last_week > 0 && (
                    <span className="px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded">
                      Worn {item.worn_last_week}x this week
                    </span>
                  )}
                  {item.availability_status !== 'available' && (
                    <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded capitalize">
                      {item.availability_status}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="flex-1 btn btn-danger text-sm py-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Item Modal (simplified - full version would be a separate component) */}
      {showAddModal && (
        <AddItemModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            loadWardrobe()
            setShowAddModal(false)
          }}
        />
      )}
    </div>
  )
}

// Simple Add Item Modal Component
function AddItemModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    category: 'watch',
    brand: '',
    colors: '',
    material: '',
    price: ''
  })
  const [image, setImage] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const data = new FormData()
      data.append('user_id', 'demo')
      Object.keys(formData).forEach(key => {
        data.append(key, formData[key])
      })
      if (image) {
        data.append('image', image)
      }

      await api.addToWardrobe(data)
      onSuccess()
    } catch (err) {
      alert('Failed to add item')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold mb-4">Add New Item</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({...formData, category: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="watch">Watch</option>
              <option value="bag">Bag</option>
              <option value="belt">Belt</option>
              <option value="necklace">Necklace</option>
              <option value="earrings">Earrings</option>
              <option value="bracelet">Bracelet</option>
              <option value="sunglasses">Sunglasses</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Brand</label>
            <input
              type="text"
              value={formData.brand}
              onChange={(e) => setFormData({...formData, brand: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Colors</label>
            <input
              type="text"
              value={formData.colors}
              onChange={(e) => setFormData({...formData, colors: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg"
              placeholder="e.g., silver, blue"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Price</label>
            <input
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({...formData, price: e.target.value})}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Image</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImage(e.target.files[0])}
              className="w-full"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 btn btn-primary"
            >
              {submitting ? 'Adding...' :  'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}