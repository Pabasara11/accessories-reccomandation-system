import React, { useState } from 'react'
import { ChevronDown, ChevronUp, AlertTriangle, Clock, TrendingUp } from 'lucide-react'
import { getImageUrl } from '../api'

export default function RecommendationCard({ item }) {
  const [expanded, setExpanded] = useState(false)
  
  const getScoreBadge = (score) => {
    if (score >= 0.8) return 'badge-green'
    if (score >= 0.6) return 'badge-yellow'
    return 'badge-gray'
  }
  
  const getScoreLabel = (score) => {
    if (score >= 0.8) return 'Excellent Match'
    if (score >= 0.6) return 'Good Match'
    return 'Fair Match'
  }
  
  const imageUrl = getImageUrl(item. image_url) || 'https://via.placeholder.com/300x300? text=No+Image'
  
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden card-hover animate-fade-in">
      {/* Image */}
      <div className="relative h-48 bg-gray-100 overflow-hidden group">
        <img
          src={imageUrl}
          alt={item.category}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/300x300?text=No+Image'
          }}
        />
        
        {/* Score Badge */}
        <div className="absolute top-2 right-2">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getScoreBadge(item.score)}`}>
            {(item.score * 100).toFixed(0)}%
          </span>
        </div>
        
        {/* Source Badge */}
        <div className="absolute top-2 left-2">
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            item.source === 'wardrobe' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
          }`}>
            {item.source === 'wardrobe' ? '👗 Your Wardrobe' : '🛍️ Catalog'}
          </span>
        </div>
      </div>
      
      {/* Content */}
      <div className="p-4">
        {/* Title */}
        <h3 className="font-semibold text-gray-900 mb-1 capitalize">
          {item.category || 'Accessory'}
        </h3>
        
        {/* Brand & Price */}
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-600">
            {item.brand || 'No brand'}
          </span>
          {item.price && (
            <span className="text-sm font-semibold text-gray-900">
              ${item.price.toFixed(2)}
            </span>
          )}
        </div>
        
        {/* Score Label */}
        <div className="mb-3">
          <span className={`inline-block px-2 py-1 rounded text-xs font-medium ${getScoreBadge(item.score)}`}>
            {getScoreLabel(item.score)}
          </span>
        </div>
        
        {/* Warnings */}
        {(item.last_used_within_week || item.high_freq || item.availability_status !== 'available') && (
          <div className="space-y-1 mb-3">
            {item.last_used_within_week && (
              <div className="flex items-center space-x-2 text-xs text-amber-600">
                <Clock className="w-4 h-4" />
                <span>Worn recently ({item.days_since_last_wear} days ago)</span>
              </div>
            )}
            {item.high_freq && (
              <div className="flex items-center space-x-2 text-xs text-orange-600">
                <TrendingUp className="w-4 h-4" />
                <span>High frequency item</span>
              </div>
            )}
            {item. availability_status !== 'available' && (
              <div className="flex items-center space-x-2 text-xs text-red-600">
                <AlertTriangle className="w-4 h-4" />
                <span className="capitalize">{item.availability_status}</span>
              </div>
            )}
          </div>
        )}
        
        {/* Explanation (Expandable) */}
        <div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between w-full text-sm text-gray-600 hover:text-primary transition-colors"
          >
            <span className="font-medium">Why this match?</span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {expanded && (
            <div className="mt-2 text-xs text-gray-600 bg-gray-50 p-3 rounded-lg">
              {item.explanation || 'No explanation available'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}