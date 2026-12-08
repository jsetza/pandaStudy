import { useMemo } from 'react'
import katex from 'katex'
// Every page that shows math needs KaTeX's styles and fonts, not only the landing page.
import 'katex/dist/katex.min.css'

// Text-mode symbols models sometimes write inside math (KaTeX shows them as red errors there).
export const MATH_MACROS = { '\\textpm': '\\pm', '\\textmp': '\\mp', '\\texttimes': '\\times', '\\textdiv': '\\div', '\\textdegree': '^{\\circ}' }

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
        macros: { ...MATH_MACROS },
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
// A sentence that may carry inline math as \( ... \): the math bits render, the rest stays text.
export function TextWithMath({ text }: { text: string }) {
  const parts = String(text || '').split(/(\\\(.+?\\\))/)
  return <>{parts.map((p, i) => (i % 2 ? <Math key={i} tex={p.slice(2, -2)} /> : p))}</>
}
