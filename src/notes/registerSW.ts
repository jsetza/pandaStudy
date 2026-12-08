import { isNativeApp } from '../components/nativeApp'

// Offline support for the home-screen app (production builds only, never inside the extension).
// The native iPad app skips it: its files are already on the device.
export function registerSW() {
  if (!import.meta.env.PROD || isNativeApp || !('serviceWorker' in navigator) || location.protocol !== 'https:' && location.hostname !== 'localhost') return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('../sw.js', location.href), { scope: new URL('../', location.href).pathname }).catch(() => {})
  })
}
