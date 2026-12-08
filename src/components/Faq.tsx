import { useState } from 'react'
import { Reveal } from './Reveal'

const ITEMS = [
  {
    q: 'Does it work in Google Docs?',
    a: 'Yes — Google Docs is the home turf. The panda rides in the corner of the page, you highlight a sentence or circle a problem, and the coaching happens right there. It also works on most regular web pages (notes, PDFs in the browser, homework sites).',
  },
  {
    q: 'Does it give me the answer?',
    a: 'Eventually — but not first. Panda restates the problem, asks what you’re stuck on, and reveals one step at a time. The final answer comes boxed at the end, together with a one-line key idea so the method sticks.',
  },
  {
    q: 'Is it free?',
    a: 'Yes, free during the beta. Demo mode is on by default and needs no account or API key. If you want live AI responses, you can add your own key in the extension popup — it stays in your browser and is never sent anywhere except the model provider you choose.',
  },
  {
    q: 'Does it work on iPad?',
    a: 'Not yet — Chrome extensions on iPadOS are still limited. An iPad-friendly version is on the roadmap; for now pandaStudy lives in desktop Chrome (and Chromium browsers like Edge and Brave).',
  },
  {
    q: 'Chrome won’t let me load unpacked — what now?',
    a: 'Four usual suspects: (1) Developer mode is off — the Load unpacked button only exists once it’s on. (2) You picked the .zip or manifest.json instead of the folder — select the unzipped pandastudy-extension folder itself. (3) macOS is blocking Chrome from reading Documents or Downloads — move the folder somewhere plain, like your home folder, and load it from there. (4) A work or school profile can disable developer extensions entirely — try a personal Chrome profile.',
  },
]

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <section id="faq" className="relative mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <Reveal className="text-center">
        <span className="section-kicker">💬 FAQ</span>
        <h2 className="section-title mt-4">Questions, answered</h2>
      </Reveal>
      <div className="mt-8 space-y-3">
        {ITEMS.map((item, i) => {
          const isOpen = open === i
          return (
            <Reveal key={item.q} delay={i * 80}>
              <div className={`card overflow-hidden transition-shadow duration-300 ${isOpen ? 'shadow-lift' : ''}`}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-bamboo/30"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <span className="flex-1 font-display text-[17px] font-extrabold">{item.q}</span>
                  <span className={`grid h-8 w-8 flex-none place-items-center rounded-full border transition-all duration-300 ${isOpen ? 'rotate-180 border-bamboo bg-bamboo-mist text-bamboo-dark' : 'border-panda-gray/70 bg-white text-inkSoft'}`} aria-hidden>
                    <svg width="12" height="8" viewBox="0 0 12 8"><path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                </button>
                <div className={`faq-body ${isOpen ? 'open' : ''}`}>
                  <div>
                    {isOpen && <p className="animate-riseIn px-5 pb-5 text-[14.5px] font-semibold leading-relaxed text-inkSoft">{item.a}</p>}
                  </div>
                </div>
              </div>
            </Reveal>
          )
        })}
      </div>
    </section>
  )
}