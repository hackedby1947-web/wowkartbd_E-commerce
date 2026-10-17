import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { captureFbclid } from './utils/metaPixel'

// Facebook ad click id (fbclid) save করে রাখা — Meta এর ad attribution ভালো হয়
captureFbclid()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
