import React, { useState } from 'react'
import { AlertCircle, Loader2, Sparkles } from 'lucide-react'
import ImageUpload from '../components/ImageUpload'
import RecommendationCard from '../components/RecommendationCard'
import { api } from '../api'

export default function HomePage() {
  const [dressImage, setDressImage] = useState(null)
  const [occasion, setOccasion] = useState('formal')
  const [figureSize, setFigureSize] = useState('M')
  const [wardrobeOnly, setWardrobeOnly] = useState(false)
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  const handleGetRecommendations = async () => {
    if (! dressImage) {
      setError('Please upload a dress image first')
      return
    }

    setLoading(true)
    setError(null)
    
    try {
      const formData = new FormData()
      formData.append('dress_image', dressImage)
      formData.append('occasion', occasion)
      formData.append('figure_size', figureSize)
      formData.append('wardrobe_only', wardrobeOnly)
      formData.append('user_id', 'demo')

      const data = await api.getRecommendations(formData)
      setResults(data)
    } catch (err) {
      setError('Failed to get recommendations.  Make sure backend is running.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-3">
          <Sparkles className="w-10 h-10 text-primary" />
          Accessory Recommendations
        </h1>
        <p className="text-gray-600">Upload your dress and get personalized accessory suggestions</p>
      </div>

      {/* Input Section */}
      <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left:  Image Upload */}
          <div>
            <ImageUpload
              label="Upload Dress Image"
              onImageSelect={setDressImage}
            />
          </div>

          {/* Right: Options */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Occasion
              </label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="formal">Formal</option>
                <option value="office">Office</option>
                <option value="casual">Casual</option>
                <option value="party">Party</option>
                <option value="wedding">Wedding</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Figure Size
              </label>
              <select
                value={figureSize}
                onChange={(e) => setFigureSize(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="XS">XS</option>
                <option value="S">S</option>
                <option value="M">M</option>
                <option value="L">L</option>
                <option value="XL">XL</option>
                <option value="XXL">XXL</option>
              </select>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="wardrobeOnly"
                checked={wardrobeOnly}
                onChange={(e) => setWardrobeOnly(e.target.checked)}
                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
              />
              <label htmlFor="wardrobeOnly" className="ml-2 text-sm text-gray-700">
                Only show items from my wardrobe
              </label>
            </div>

            <button
              onClick={handleGetRecommendations}
              disabled={loading || ! dressImage}
              className="w-full btn btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Get Recommendations
                </>
              )}
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-800">
            <AlertCircle className="w-5 h-5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Results Section */}
      {results && (
        <div className="space-y-8 animate-fade-in">
          {/* Dress Attributes */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Dress Analysis</h2>
            <div className="flex gap-4">
              <div className="px-4 py-2 bg-blue-50 rounded-lg">
                <span className="text-sm text-gray-600">Tone:</span>
                <span className="ml-2 font-semibold text-blue-900 capitalize">
                  {results.dress_attrs?.tone}
                </span>
              </div>
              <div className="px-4 py-2 bg-purple-50 rounded-lg">
                <span className="text-sm text-gray-600">Pattern:</span>
                <span className="ml-2 font-semibold text-purple-900 capitalize">
                  {results.dress_attrs?.pattern}
                </span>
              </div>
            </div>
          </div>

          {/* Recommendations by Category */}
          {Object.entries(results.results || {}).map(([category, items]) => (
            items && items.length > 0 && (
              <div key={category} className="bg-white rounded-lg shadow p-6">
                <h2 className="text-2xl font-semibold mb-4 capitalize flex items-center gap-2">
                  <span className="text-3xl">
                    {category === 'watch' && '⌚'}
                    {category === 'bag' && '👜'}
                    {category === 'belt' && '👔'}
                    {category === 'necklace' && '📿'}
                    {category === 'earrings' && '💎'}
                    {category === 'bracelet' && '📿'}
                    {category === 'sunglasses' && '🕶️'}
                  </span>
                  {category}
                  <span className="text-sm text-gray-500 font-normal">
                    ({items.length} {items.length === 1 ?  'item' : 'items'})
                  </span>
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {items.map((item, idx) => (
                    <RecommendationCard key={`${category}-${idx}`} item={item} />
                  ))}
                </div>
              </div>
            )
          ))}

          {/* No Results */}
          {Object.keys(results.results || {}).length === 0 && (
            <div className="bg-white rounded-lg shadow p-12 text-center">
              <p className="text-gray-500">No recommendations found.  Try adjusting your preferences.</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}