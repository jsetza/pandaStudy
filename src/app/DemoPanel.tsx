type Props = { onSeed: () => void; onSkip: () => void; onReset: () => void; onClose: () => void }

export function DemoPanel({ onSeed, onSkip, onReset, onClose }: Props) {
  return (
    <div className="animate-pop fixed bottom-4 right-4 z-50 w-[248px] rounded-2xl border border-amber/50 bg-white p-3 shadow-lift">
      <div className="flex items-center justify-between">
        <p className="label-mini">🎋 Demo panel</p>
        <button className="text-[13px] font-extrabold text-inkSoft hover:text-berry" onClick={onClose} aria-label="Close demo panel">
          ✕
        </button>
      </div>
      <div className="mt-2 flex flex-col gap-1.5">
        <button className="btn-soft w-full !py-2 !text-[13px]" onClick={onSeed}>
          Seed 2 weeks of history
        </button>
        <button className="btn-ghost w-full !py-2 !text-[13px]" onClick={onSkip}>
          Skip 1 day
        </button>
        <button className="btn-ghost w-full !py-2 !text-[13px] hover:!border-berry hover:!text-berry" onClick={onReset}>
          Reset
        </button>
      </div>
      <p className="mt-2 text-[11px] font-bold leading-snug text-inkSoft">
        Open again with <kbd className="rounded border border-panda-gray/70 bg-paper px-1">d</kbd> or by holding the timer 3s.
      </p>
    </div>
  )
}