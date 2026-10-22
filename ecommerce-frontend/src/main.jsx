import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { captureFbclid } from './utils/metaPixel'
import { queryClient } from './queryClient'
import { productQueryKey, fetchProductById } from './utils/productQueries'
import { detailImage } from './utils/imageOptimizer'

// ⚡ Ad এর link এ সরাসরি product page এ এলে — page এর file, product এর তথ্য আর মূল ছবি
// তিনটাই একসাথে আনা শুরু (আগে একটার পর একটা হতো)
const productMatch = window.location.pathname.match(/^\/product\/([a-f0-9]{24})/i)
if (productMatch) {
  const id = productMatch[1]
  import('./pages/ProductDetails').catch(() => {})
  queryClient
    .prefetchQuery({ queryKey: productQueryKey(id), queryFn: () => fetchProductById(id), staleTime: 1000 * 60 * 5 })
    .then(() => {
      const p = queryClient.getQueryData(productQueryKey(id))
      if (p?.images?.[0]) {
        const img = new Image()
        img.fetchPriority = 'high'
        img.src = detailImage(p.images[0]) // product page এ এই একই ছবি, তাই সাথে সাথে দেখায়
      }
    })
}

// Facebook ad click id (fbclid) save করে রাখা — Meta এর ad attribution ভালো হয়
captureFbclid()

// 🔁 নতুন version deploy এর পরে পুরনো file না পেলে Vite এই event দেয় → একবার reload
window.addEventListener('vite:preloadError', (event) => {
  if (!sessionStorage.getItem('wk_chunk_reload')) {
    event.preventDefault()
    sessionStorage.setItem('wk_chunk_reload', '1')
    window.location.reload()
  }
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
