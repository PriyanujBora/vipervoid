import { useEffect, useState } from 'react'

/**
 * Whether the app works offline yet (the service worker is active and its precache is filled) and
 * whether the device is offline right now. Nothing leaves the device either way.
 */
export function useOfflineStatus(checkReadiness = true) {
  const supported = !import.meta.env.DEV && window.isSecureContext && 'serviceWorker' in navigator && 'caches' in window
  const [ready, setReady] = useState(false)
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    let alive = true
    let checkId = 0
    let t: ReturnType<typeof setInterval> | undefined
    const scope = new URL(import.meta.env.BASE_URL, location.origin).href
    const checkCache = async () => {
      const controller = navigator.serviceWorker.controller
      if (controller?.state !== 'activated') return false
      const registration = await navigator.serviceWorker.getRegistration(scope)
      if (registration?.scope !== scope || registration.active !== controller || registration.installing || registration.waiting)
        return false
      const cacheNames = (await caches.keys()).filter(
        (name) => name.startsWith('workbox-precache-') && name.endsWith(`-${scope}`),
      )
      // The offline-capable build precaches this font. Earlier builds fetched it on demand.
      const font = new URL('fonts/Inter-Regular.ttf', scope)
      const matches = await Promise.all(cacheNames.map((cacheName) => caches.match(font, { cacheName, ignoreSearch: true })))
      return navigator.serviceWorker.controller === controller && matches.some(Boolean)
    }
    const check = async () => {
      const id = ++checkId
      const available = await checkCache().catch(() => false)
      if (alive && id === checkId) {
        setReady(available)
        if (available) {
          clearInterval(t)
          t = undefined
        }
      }
    }
    const resumeChecks = () => {
      if (t === undefined) t = setInterval(() => void check(), 4000)
      void check()
    }
    if (supported && checkReadiness) {
      resumeChecks()
      navigator.serviceWorker.addEventListener('controllerchange', resumeChecks)
      window.addEventListener('focus', resumeChecks)
    }
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      alive = false
      clearInterval(t)
      if (supported) navigator.serviceWorker.removeEventListener('controllerchange', resumeChecks)
      window.removeEventListener('focus', resumeChecks)
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [supported, checkReadiness])
  return { ready: checkReadiness && ready, online, supported }
}
