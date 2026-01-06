import React, { useState, useEffect } from 'react'
import { Sparkles, Trash2, Calendar, Loader2 } from 'lucide-react'
import { api, getImageUrl } from '../api'

export default function OutfitsPage() {
  const [outfits, setOutfits] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadOutfits()
  }, [])

  const loadOutfits = async () => {
    setLoading(true)
    try {
      const data = await api.getOutfits('demo')
      setOutfits(data)
    } catch (err) {
      console.error('Failed to load outfits:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (outfitId) => {
    if (!confirm('Delete this outfit?')) return
    try {
      await api.deleteOutfit(outfitId)
      setOutfits(outfits.filter(o => o.id !== outfitId))
    } catch (err) {
      alert('Failed to delete')
    }
  }

  const handleWear = async (outfitId) => {
    try {
      await api.wearOutfit(outfitId)
      alert('Outfit marked as worn!  Usage logged for all items.')
      loadOutfits()
    } catch (err) {
      alert('Failed to log usage')
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Saved Outfits</h1>
        <p className="text-gray-600">Your complete looks and outfit combinations</p>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      )}

      {!loading && outfits.length === 0 && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Sparkles className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No saved outfits</h3>
          <p className="text-gray-600">Create outfit combinations on the home page</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {outfits.map(outfit => (
          <div key={outfit.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden card-hover">
            <div className="p-4">
              <h3 className="text-lg font-semibold mb-2">{outfit.name}</h3>
              <p className="text-sm text-gray-600 mb-2 capitalize">
                <Calendar className="w-4 h-4 inline mr-1" />
                {outfit.occasion}
              </p>
              
              {outfit.last_worn && (
                <p className="text-xs text-gray-500 mb-3">
                  Last worn: {new Date(outfit.last_worn).toLocaleDateString()}
                </p>
              )}

              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => handleWear(outfit.id)}
                  className="flex-1 btn btn-primary text-sm"
                >
                  Wear Today
                </button>
                <button
                  onClick={() => handleDelete(outfit.id)}
                  className="btn btn-danger text-sm"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-gray-500">
                {outfit.items?.length || 0} accessories
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}