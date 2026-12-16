// src/main.jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css' // make sure this line exists
import './dark.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)

// Cloudflare Web Analytics: cookie-free, privacy-friendly page-view counts.
// Off until VITE_CF_ANALYTICS_TOKEN is set in .env (the token comes from
// Cloudflare dashboard > Analytics & Logs > Web Analytics). Production only,
// so local testing doesn't count as visits. spa:true tracks route changes.
const cfToken = import.meta.env.VITE_CF_ANALYTICS_TOKEN
if (cfToken && import.meta.env.PROD) {
  const s = document.createElement('script')
  s.defer = true
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: cfToken, spa: true }))
  document.head.appendChild(s)
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore failures
    })
  })
}
