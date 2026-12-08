import { MIN, fmtDuration, freezeOffer, health, healthLabel, last7, streak, totalBamboo, todayTotal, type Life } from './life'

type Props = { life: Life; liveMs: number; liveProblems: number; onClose: () => void; onFreeze: (day: string) => void }

export function StudyTime({ life, liveMs, liveProblems, onClose, onFreeze }: Props) {
  const days = last7(life, liveMs)
  const today = todayTotal(life, liveMs, liveProblems)
  const max = Math.max(...days.map((d) => d.ms), 30 * MIN)
  const avg = days.reduce((s, d) => s + d.ms, 0) / 7
  const base = 124
  const scale = 96 / max
  const avgY = base - avg * scale

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className="animate-pop w-full max-w-md rounded-3xl border border-white bg-paper p-5 shadow-lift"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="My study time"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label-mini">📊 My study time</p>
            <p className="mt-1 font-display text-[44px] font-extrabold leading-none text-bamboo-dark tabular">
              {fmtDuration(today.ms)}
            </p>
            <p className="mt-1 text-[13px] font-bold text-inkSoft">
              focused today · {today.problems} problem{today.problems === 1 ? '' : 's'} solved
            </p>
          </div>
          <button className="btn-ghost !px-3 !py-1.5" onClick={onClose} aria-label="Close study time">
            ✕
          </button>
        </div>

        <div className="mt-4 flex items-center justify-end gap-1.5 text-[11px] font-extrabold text-inkSoft">
          <svg width="20" height="6" aria-hidden="true">
            <line x1="0" y1="3" x2="20" y2="3" stroke="#5B534A" strokeWidth="1.6" strokeDasharray="5 4" opacity=".75" />
          </svg>
          7-day avg {fmtDuration(avg)}
        </div>
        <svg viewBox="0 0 320 152" className="mt-1 w-full" role="img" aria-label="Focused minutes per day, last 7 days">
          <defs>
            <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A8E6A1" />
              <stop offset="100%" stopColor="#7BC67B" />
            </linearGradient>
            <linearGradient id="barToday" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7BC67B" />
              <stop offset="100%" stopColor="#25603A" />
            </linearGradient>
          </defs>
          <line x1="8" y1={base} x2="312" y2={base} stroke="#D9D3C9" strokeWidth="1.5" />
          <line x1="8" y1={avgY} x2="312" y2={avgY} stroke="#5B534A" strokeWidth="1.6" strokeDasharray="6 6" opacity=".75" />
          {days.map((d, i) => {
            const h = Math.max(d.ms > 0 ? 4 : 0, d.ms * scale)
            const x = 14 + i * 44
            return (
              <g key={d.day}>
                <rect x={x} y={base - h} width="26" height={h} rx="6" fill={d.isToday ? 'url(#barToday)' : 'url(#barGrad)'} />
                {d.ms > 0 && (
                  <text x={x + 13} y={base - h - 5} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#5B534A" stroke="#FBF7EF" strokeWidth="3" paintOrder="stroke">
                    {Math.round(d.ms / MIN)}m
                  </text>
                )}
                <text x={x + 13} y={140} textAnchor="middle" fontSize="10" fontWeight={d.isToday ? 900 : 700} fill={d.isToday ? '#25603A' : '#5B534A'}>
                  {d.isToday ? 'today' : d.label}
                </text>
              </g>
            )
          })}
        </svg>

        <div className="mt-4 rounded-2xl border border-bamboo/40 bg-bamboo-mist/70 px-3 py-2.5">
          <p className="label-mini">Panda health</p>
          <div className="mt-1.5 flex items-center gap-2.5">
            <p className="font-display text-[22px] font-extrabold leading-none text-bamboo-dark tabular">❤️ {health(life, liveMs)}</p>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/10">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${health(life, liveMs)}%`,
                  background:
                    health(life, liveMs) >= 55
                      ? 'linear-gradient(90deg,#A8E6A1,#7BC67B 60%,#3F8F52)'
                      : health(life, liveMs) >= 30
                        ? 'linear-gradient(90deg,#FDF0D8,#F2B23E)'
                        : 'linear-gradient(90deg,#F2A0B5,#E4658A)',
                }}
              />
            </div>
            <p className="label-mini">{healthLabel(health(life, liveMs))}</p>
          </div>
          <p className="mt-1.5 text-[11px] font-bold text-inkSoft">Daily focus feeds panda. Skipped days bring health down — a session brings it back.</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-amber/40 bg-amber-mist px-3 py-2.5">
            <p className="label-mini">Streak</p>
            <p className="font-display text-[22px] font-extrabold leading-tight">🔥 {streak(life, liveMs)} day{streak(life, liveMs) === 1 ? '' : 's'}</p>
            <p className="text-[11px] font-bold text-inkSoft">a day counts at 15m+</p>
          </div>
          <div className="rounded-2xl border border-bamboo/40 bg-bamboo-mist px-3 py-2.5">
            <p className="label-mini">Bamboo bank</p>
            <p className="font-display text-[22px] font-extrabold leading-tight">🎋 {totalBamboo(life, liveMs, liveProblems)}</p>
            <p className="text-[11px] font-bold text-inkSoft">1 per 25m + 1 per problem</p>
          </div>
        </div>

        {freezeOffer(life, liveMs) && (
          <div className="mt-3 rounded-2xl border border-berry/40 bg-berry-mist px-3 py-2.5">
            <p className="label-mini">🧊 Streak at risk</p>
            <p className="mt-1 text-[12px] font-bold text-inkSoft">
              Yesterday slipped under 15m. Spend 5 🎋 to freeze that day and keep 🔥 {streak(life, liveMs)} alive.
            </p>
            <button className="btn-primary mt-2 w-full !py-2 !text-[13px]" onClick={() => onFreeze(freezeOffer(life, liveMs)!)}>
              🧊 Freeze yesterday (5 🎋)
            </button>
          </div>
        )}
        {(life.freezes || []).length > 0 && (
          <p className="mt-2 text-[11px] font-bold text-inkSoft">🧊 Frozen days: {(life.freezes || []).join(', ')}</p>
        )}
      </div>
    </div>
  )
}