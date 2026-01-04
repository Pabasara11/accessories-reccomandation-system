import React, { useState } from 'react'

export default function UploadForm({ onResults }) {
  const [dressImage, setDressImage] = useState(null)
  const [occasion, setOccasion] = useState('formal')
  const [figureSize, setFigureSize] = useState('M')
  const [prefColor, setPrefColor] = useState('')
  const [prefBrand, setPrefBrand] = useState('')

  const submit = async () => {
    const form = new FormData()
    if (dressImage) form.append('dress_image', dressImage)
    form.append('occasion', occasion)
    form.append('figure_size', figureSize)
    if (prefColor) form.append('preferred_color', prefColor)
    if (prefBrand) form.append('preferred_brand', prefBrand)
    const res = await fetch('http://localhost:5000/recommendations', { method: 'POST', body:  form })
    const json = await res.json()
    onResults(json)
  }

  return (<div style={{border:'1px solid #ddd',padding:12,marginBottom:16}}>
    <div><label>Dress Image:</label><input type="file" accept="image/*" onChange={e=>setDressImage(e.target.files[0])}/></div>
    <div><label>Occasion:</label><select value={occasion} onChange={e=>setOccasion(e.target.value)}>
      <option value="formal">Formal</option><option value="office">Office</option><option value="casual">Casual</option>
    </select></div>
    <div><label>Figure size:</label><select value={figureSize} onChange={e=>setFigureSize(e.target.value)}>
      <option>S</option><option>M</option><option>L</option><option>XL</option><option>XXL</option>
    </select></div>
    <div><label>Preferred Color (optional):</label><input value={prefColor} onChange={e=>setPrefColor(e.target.value)}/></div>
    <div><label>Preferred Brand (optional):</label><input value={prefBrand} onChange={e=>setPrefBrand(e.target.value)}/></div>
    <button onClick={submit}>Get Recommendations</button>
  </div>)
}
