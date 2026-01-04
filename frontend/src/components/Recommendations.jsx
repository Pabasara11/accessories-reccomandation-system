import React from 'react'

export default function Recommendations({ data }) {
  const { dress_attrs, results } = data
  const cats = Object.keys(results)
  return (<div>
    <h3>Dress attributes</h3>
    <p>Tone: {dress_attrs.tone}, Pattern: {dress_attrs.pattern}</p>
    <h3>Top-3 per category</h3>
    {cats.map(cat => (<div key={cat} style={{marginBottom:16}}>
      <h4>{cat}</h4>
      <div style={{display:'flex',gap:12}}>
        {results[cat].map(item => (<div key={item.id} style={{border:'1px solid #ddd',padding:8,width:200}}>
          <div>Score: {item.score.toFixed(3)}</div>
          <div>Brand: {item.brand || '-'}</div>
          <div>Source: {item.source}</div>
          <small>{item.explanation}</small>
        </div>))}
      </div>
    </div>))}
  </div>)
}
