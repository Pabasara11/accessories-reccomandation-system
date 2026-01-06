import React, { useState, useEffect } from 'react'
import { TrendingUp, DollarSign, Package, BarChart3, Loader2 } from 'lucide-react'
import { api } from '../api'

export default function AnalyticsPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAnalytics()
  }, [])

  const loadAnalytics = async () => {
    setLoading(true)
    try {
      const data = await api.getAnalytics('demo')
      setStats(data)
    } catch (err) {
      console.error('Failed to load analytics:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <p className="text-center text-gray-500">Failed to load analytics</p>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">Wardrobe Analytics</h1>
        <p className="text-gray-600">Insights about your accessory collection</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Package}
          label="Total Items"
          value={stats.total_items}
          color="blue"
        />
        <StatCard
          icon={DollarSign}
          label="Total Value"
          value={`$${stats.total_value?.toFixed(2) || 0}`}
          color="green"
        />
        <StatCard
          icon={TrendingUp}
          label="Utilization Rate"
          value={`${stats.utilization_rate || 0}%`}
          color="purple"
        />
        <StatCard
          icon={BarChart3}
          label="Items Worn"
          value={`${stats.worn_items}/${stats.total_items}`}
          color="orange"
        />
      </div>

      {/* Most Worn Items */}
      {stats.most_worn && stats.most_worn.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-2xl font-semibold mb-4">Most Worn Items</h2>
          <div className="space-y-4">
            {stats.most_worn.map((entry, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-semibold capitalize">{entry.item.category}</p>
                  <p className="text-sm text-gray-600">{entry.item.brand || 'No brand'}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-primary">{entry.count}x</p>
                  <p className="text-xs text-gray-500">
                    ${entry.cost_per_wear.toFixed(2)}/wear
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {stats.category_breakdown && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-semibold mb-4">Items by Category</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Object.entries(stats.category_breakdown).map(([category, count]) => (
              <div key={category} className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-3xl font-bold text-primary">{count}</p>
                <p className="text-sm text-gray-600 capitalize">{category}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600',
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className={`w-12 h-12 rounded-lg ${colors[color]} flex items-center justify-center mb-4`}>
        <Icon className="w-6 h-6" />
      </div>
      <p className="text-sm text-gray-600 mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  )
}