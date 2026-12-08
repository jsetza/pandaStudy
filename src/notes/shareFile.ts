import { isNativeApp } from '../components/nativeApp'

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled' | 'blocked' | 'unsupported'

// One save path for every file the app offers: the iOS share sheet when Web Share
// is available, a plain download in desktop browsers. Inside the native app a
// download would vanish (WKWebView has no download delegate), so never fall back to it there.
// No `title`: WebKit turns it into an extra text attachment, so Save to Files would
// write a stray "text" file next to the real one.
export async function shareFile(file: File): Promise<ShareOutcome> {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return 'cancelled'
      // NotAllowedError: the tap's user activation was spent before share() ran.
      // The caller offers a fresh "tap to save" button instead of failing silently.
      return 'blocked'
    }
  }
  if (isNativeApp) return 'unsupported'
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  return 'downloaded'
}