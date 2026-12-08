import { useState } from 'react'
import { MyPanda, Panda } from './Panda'
import { DEFAULT_LOOK, PRESETS, loadLook, saveLook, type Accessory, type Eyes, type Look, type Motion, type Mouth } from './pandaLook'

const EYES: { v: Eyes; label: string }[] = [
  { v: 'round', label: 'Round' },
  { v: 'sparkle', label: 'Sparkle' },
  { v: 'big', label: 'Big' },
  { v: 'happy', label: 'Happy' },
  { v: 'sleepy', label: 'Sleepy' },
  { v: 'wink', label: 'Wink' },
]
const MOUTHS: { v: Mouth; label: string }[] = [
  { v: 'smile', label: 'Smile' },
  { v: 'grin', label: 'Grin' },
  { v: 'cat', label: 'Kitty' },
  { v: 'tongue', label: 'Silly' },
  { v: 'open', label: 'Wow' },
  { v: 'calm', label: 'Calm' },
]
const MOTIONS: { v: Motion; label: string }[] = [
  { v: 'bob', label: '〰️ Bob' },
  { v: 'bounce', label: '⤴️ Bounce' },
  { v: 'sway', label: '↔️ Sway' },
  { v: 'float', label: '🎈 Float' },
  { v: 'dance', label: '💃 Dance' },
  { v: 'still', label: '⏸ Still' },
]
const ACCESSORIES: { v: Accessory; label: string }[] = [
  { v: 'bamboo', label: '🎋 Bamboo' },
  { v: 'bow', label: '🎀 Bow' },
  { v: 'glasses', label: '👓 Glasses' },
  { v: 'cap', label: '🎓 Grad cap' },
  { v: 'headphones', label: '🎧 Headphones' },
  { v: 'crown', label: '👑 Crown' },
  { v: 'none', label: 'None' },
]
const COLOR_ROWS: { key: 'fur' | 'patch' | 'blush' | 'accent'; label: string; swatches: string[] }[] = [
  { key: 'fur', label: 'Fur', swatches: ['#FFFFFF', '#FFF5E6', '#F4E6D4', '#F1FBF4', '#E9ECF7', '#FFF5F8'] },
  { key: 'patch', label: 'Ears & eye patches', swatches: ['#221F1D', '#6B4630', '#C4532A', '#2E7D5B', '#2B3270', '#B4507A', '#9AA3AD'] },
  { key: 'blush', label: 'Cheeks', swatches: ['#F2A0B5', '#F0A08C', '#FF9EC2', '#9BE3B8', '#A9B4F5', '#FFD27A'] },
  { key: 'accent', label: 'Accent (name tag, bamboo, accessories)', swatches: ['#3F8F52', '#5FA8D3', '#E4658A', '#F2B23E', '#8A4FD1', '#E0902E'] },
]

// A full-screen sheet where students design their own panda. Changes save as they go.
export function PandaCustomizer({ onClose }: { onClose: () => void }) {
  const [look, setLook] = useState<Look>(loadLook)
  const [preview, setPreview] = useState<'idle' | 'happy' | 'thinking'>('idle')
  const set = (patch: Partial<Look>) => {
    const next = { ...look, ...patch }
    setLook(next)
    saveLook(next)
  }

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-ink/35 p-3" onClick={onClose}>
      <div
        className="animate-pop flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-lift md:flex-row"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Customize your panda"
      >
        {/* live preview */}
        <div className="flex shrink-0 flex-col items-center justify-center gap-3 bg-gradient-to-b from-bamboo-mist to-paper p-5 md:w-[280px]">
          <MyPanda look={look} mood={preview === 'idle' ? undefined : preview} size={150} />
          <div className="flex gap-1">
            {(['idle', 'happy', 'thinking'] as const).map((m) => (
              <button key={m} className={`chip !px-2.5 !py-1 !text-[12px] ${preview === m ? '!border-bamboo !bg-white' : ''}`} onClick={() => setPreview(m)}>
                {m === 'idle' ? 'Normal' : m === 'happy' ? 'Happy' : 'Thinking'}
              </button>
            ))}
          </div>
          <p className="text-center text-[11.5px] font-bold text-inkSoft">Panda still smiles when you solve something and wiggles while it thinks.</p>
        </div>

        {/* controls */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="flex items-center gap-2">
            <p className="flex-1 font-display text-[22px] font-extrabold">Customize your panda</p>
            <button className="btn-ghost !px-3 !py-1.5 !text-[13px]" onClick={onClose}>
              Done
            </button>
          </div>

          <Section title="Name">
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="w-[200px] rounded-xl border border-panda-gray/60 bg-paper px-3 py-2 text-[16px] font-extrabold outline-none focus:border-bamboo"
                maxLength={18}
                value={look.name}
                placeholder="Name your panda"
                onChange={(e) => set({ name: e.target.value })}
              />
              <label className="flex items-center gap-2 text-[13.5px] font-extrabold">
                <input type="checkbox" className="h-4 w-4 accent-[#3F8F52]" checked={look.showName} onChange={(e) => set({ showName: e.target.checked })} />
                Show name above panda
              </label>
            </div>
          </Section>

          <Section title="Color themes">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const l = { ...look, ...p.look }
                return (
                  <button key={p.label} className="flex flex-col items-center rounded-2xl border border-panda-gray/50 px-2 py-1.5 hover:border-bamboo" onClick={() => set(p.look)}>
                    <Panda look={{ ...l, motion: 'still', accessory: 'none' }} size={44} />
                    <span className="text-[11px] font-extrabold">{p.label}</span>
                  </button>
                )
              })}
            </div>
          </Section>

          {COLOR_ROWS.map((row) => (
            <Section key={row.key} title={row.label}>
              <div className="flex flex-wrap items-center gap-2">
                {row.swatches.map((c) => (
                  <button
                    key={c}
                    className={`h-8 w-8 rounded-full border-2 shadow-pill ${look[row.key].toLowerCase() === c.toLowerCase() ? 'border-ink ring-2 ring-bamboo/50' : 'border-white'}`}
                    style={{ background: c }}
                    onClick={() => set({ [row.key]: c } as Partial<Look>)}
                    aria-label={`${row.label} ${c}`}
                  />
                ))}
                <label className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border-2 border-white shadow-pill" title="Pick any color" style={{ background: 'conic-gradient(#f66,#fd5,#6d6,#5cf,#a6f,#f6c,#f66)' }}>
                  <input type="color" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={look[row.key]} onChange={(e) => set({ [row.key]: e.target.value } as Partial<Look>)} aria-label={`Custom ${row.label} color`} />
                </label>
              </div>
            </Section>
          ))}

          <Section title="Eyes">
            <Choices items={EYES} value={look.eyes} onPick={(v) => set({ eyes: v })} render={(v) => <Panda look={{ ...look, eyes: v, motion: 'still', blink: false, accessory: 'none' }} size={40} />} />
            <label className="mt-2 flex items-center gap-2 text-[13.5px] font-extrabold">
              <input type="checkbox" className="h-4 w-4 accent-[#3F8F52]" checked={look.blink} onChange={(e) => set({ blink: e.target.checked })} />
              Blinks every few seconds
            </label>
          </Section>

          <Section title="Mouth">
            <Choices items={MOUTHS} value={look.mouth} onPick={(v) => set({ mouth: v })} render={(v) => <Panda look={{ ...look, mouth: v, motion: 'still', blink: false, accessory: 'none' }} size={40} />} />
          </Section>

          <Section title="Movement">
            <Choices items={MOTIONS} value={look.motion} onPick={(v) => set({ motion: v })} />
          </Section>

          <Section title="Accessory">
            <Choices items={ACCESSORIES} value={look.accessory} onPick={(v) => set({ accessory: v })} />
          </Section>

          <button className="btn-ghost mt-5 !py-2 !text-[13px]" onClick={() => set({ ...DEFAULT_LOOK, name: look.name })}>
            ↺ Reset to classic panda
          </button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <p className="label-mini mb-1.5">{title}</p>
      {children}
    </div>
  )
}

function Choices<T extends string>({ items, value, onPick, render }: { items: { v: T; label: string }[]; value: T; onPick: (v: T) => void; render?: (v: T) => React.ReactNode }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((it) => (
        <button
          key={it.v}
          className={`flex flex-col items-center gap-0.5 rounded-2xl border px-2.5 py-1.5 text-[12.5px] font-extrabold ${value === it.v ? 'border-bamboo bg-bamboo-mist text-bamboo-dark' : 'border-panda-gray/50 hover:border-bamboo'}`}
          onClick={() => onPick(it.v)}
        >
          {render?.(it.v)}
          {it.label}
        </button>
      ))}
    </div>
  )
}
