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

// Keep the owner's own browsing and automated tests out of the visitor counts.
// Visit any page with ?notrack=1 once on each of your devices to stop counting
// that browser (?notrack=0 turns counting back on).
function isExcludedVisit() {
  try {
    const flag = new URLSearchParams(window.location.search).get('notrack')
    if (flag === '1') localStorage.setItem('rm_notrack', '1')
    if (flag === '0') localStorage.removeItem('rm_notrack')
    if (localStorage.getItem('rm_notrack') === '1') return true
  } catch {
    // storage blocked: fall through and count normally
  }
  const ua = navigator.userAgent || ''
  return navigator.webdriver === true || /HeadlessChrome|Lighthouse|bot|crawler|spider/i.test(ua)
}

if (cfToken && import.meta.env.PROD && !isExcludedVisit()) {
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
