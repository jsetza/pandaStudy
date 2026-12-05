import { useMemo } from 'react'
import katex from 'katex'

export function Math({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useMemo(() => {
    if (!tex?.trim()) return ''
    try {
      return katex.renderToString(tex, {
        throwOnError: false,
        displayMode: display,
        output: 'html',
        strict: false,
        trust: false,
      })
    } catch {
      return tex
    }
  }, [tex, display])

  if (!html) return null
  if (display) {
    return <div className="math-block math-scroll" dangerouslySetInnerHTML={{ __html: html }} />
  }
  return <span dangerouslySetInnerHTML={{ __html: html }} />
}