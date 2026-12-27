import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque/standard.css'
import '@fontsource-variable/schibsted-grotesk'
import '@fontsource-variable/schibsted-grotesk/wght-italic.css'
import App from './App.jsx'

// Start refreshes and the old #films preview URL at the hero. Resolve this
// before React creates the anchors so the browser and loader agree.
const navigation = performance.getEntriesByType('navigation')[0]?.type
if (navigation !== 'back_forward' && (navigation === 'reload' || location.hash === '#films')) {
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
  // The browser can restore the previous scroll offset after pageshow.
  window.addEventListener('pageshow', () => {
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }, { once: true })
}

document.fonts.load('1em "Bricolage Grotesque Variable"', 'RAUNAK')
  .then(faces => {
    if (faces.length) document.documentElement.classList.add('display-ready')
  })
  .catch(() => { /* Keep the narrower fallback layout. */ })

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
