import React, { useState } from 'react'
import UploadForm from './components/UploadForm.jsx'
import Recommendations from './components/Recommendations.jsx'

export default function App() {
  const [results, setResults] = useState(null)
  return (<div style={{padding:16}}>
    <h2>Accessories Recommendation (MVP)</h2>
    <UploadForm onResults={setResults}/>
    {results && <Recommendations data={results}/>}
  </div>)
}
