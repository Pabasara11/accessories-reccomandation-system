import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, ShoppingBag, Sparkles, BarChart3 } from 'lucide-react'

export default function Navbar() {
  const location = useLocation()
  
  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/wardrobe', icon: ShoppingBag, label: 'Wardrobe' },
    { path: '/outfits', icon: Sparkles, label: 'Outfits' },
    { path: '/analytics', icon: BarChart3, label:  'Analytics' },
  ]
  
  return (
    <nav className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-8 h-8 text-primary" />
            <h1 className="text-xl font-bold text-gray-900">StyleAI</h1>
          </div>
          
          <div className="flex space-x-1">
            {navItems.map(({ path, icon: Icon, label }) => {
              const isActive = location.pathname === path
              return (
                <Link
                  key={path}
                  to={path}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                    isActive
                      ? 'bg-primary text-white'
                      :  'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}