import React, { useState, useRef } from 'react'
import { Upload, X, Image as ImageIcon } from 'lucide-react'

export default function ImageUpload({ onImageSelect, label = "Upload Image", preview = null }) {
  const [dragActive, setDragActive] = useState(false)
  const [previewUrl, setPreviewUrl] = useState(preview)
  const inputRef = useRef(null)
  
  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }
  
  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }
  
  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }
  
  const handleFile = (file) => {
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
      onImageSelect(file)
    }
  }
  
  const clearImage = () => {
    setPreviewUrl(null)
    onImageSelect(null)
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }
  
  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      
      {previewUrl ?  (
        <div className="relative w-full h-64 rounded-lg overflow-hidden border-2 border-gray-200 group">
          <img
            src={previewUrl}
            alt="Preview"
            className="w-full h-full object-contain"
          />
          <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <button
              onClick={clearImage}
              className="bg-red-500 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-red-600"
            >
              <X className="w-5 h-5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`w-full h-64 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all ${
            dragActive
              ? 'border-primary bg-indigo-50'
              : 'border-gray-300 hover:border-primary hover:bg-gray-50'
          }`}
        >
          <Upload className={`w-12 h-12 mb-4 ${dragActive ? 'text-primary' : 'text-gray-400'}`} />
          <p className="text-gray-600 font-medium mb-1">
            {dragActive ? 'Drop image here' : 'Click or drag image to upload'}
          </p>
          <p className="text-sm text-gray-400">PNG, JPG, JPEG, WEBP (max 16MB)</p>
        </div>
      )}
      
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="hidden"
      />
    </div>
  )
}