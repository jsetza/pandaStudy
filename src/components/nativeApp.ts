// pandaStudy also ships as a native iPad app (Capacitor, see ios/ and IPAD_APP.md).
// There the pages are served from capacitor://localhost, whose file server answers
// every folder URL such as "../notes/" with the root index.html, so links must name
// the exact file. The iPad app has no landing page: "home" is the notes library.

export const isNativeApp = typeof location !== 'undefined' && location.protocol === 'capacitor:'

export function pageHref(page: 'home' | 'app' | 'notes'): string {
  if (isNativeApp) return page === 'app' ? '../app/index.html' : '../notes/index.html'
  return page === 'home' ? '../' : `../${page}/`
}
