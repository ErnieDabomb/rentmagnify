import { useEffect, useState } from 'react'

const isDarkNow = () =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

// True while the site is in dark mode. Watches <html class="dark">, which the
// header's theme button (and the startup script in index.html) control.
export function useIsDark() {
  const [dark, setDark] = useState(isDarkNow)
  useEffect(() => {
    const obs = new MutationObserver(() => setDark(isDarkNow()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => obs.disconnect()
  }, [])
  return dark
}
