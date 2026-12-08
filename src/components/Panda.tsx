import { useId } from 'react'
import { DEFAULT_LOOK, shade, type Look } from './pandaLook'

type Mood = 'idle' | 'thinking' | 'happy' | 'oops'

// The panda. `look` customizes colors, face, accessory and movement; without it you get
// the classic panda (the landing page always uses that one).
export function Panda({ mood = 'idle', size = 92, className = '', look = DEFAULT_LOOK }: { mood?: Mood; size?: number; className?: string; look?: Look }) {
  const uid = useId().replace(/:/g, '')
  const thinking = mood === 'thinking'
  const happy = mood === 'happy'
  const oops = mood === 'oops'
  const eyes = happy ? 'happy' : oops ? 'big' : look.eyes
  const mouth = happy ? 'grin' : oops ? 'open' : look.mouth
  const ink = shade(look.patch, -0.25)
  const motion = thinking ? 'animate-wiggle' : `panda-m-${look.motion}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${look.name || 'Panda'} the study buddy, ${mood}`}
      className={`${motion} ${className}`}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id={`fur${uid}`} cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor={shade(look.fur, 0.6)} />
          <stop offset="72%" stopColor={look.fur} />
          <stop offset="100%" stopColor={shade(look.fur, -0.08)} />
        </radialGradient>
        <linearGradient id={`ear${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shade(look.patch, 0.15)} />
          <stop offset="100%" stopColor={shade(look.patch, -0.2)} />
        </linearGradient>
        <linearGradient id={`leaf${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shade(look.accent, 0.45)} />
          <stop offset="100%" stopColor={look.accent} />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="112" rx="34" ry="6" fill={look.accent} opacity="0.15" />

      {/* ears */}
      <circle cx="27" cy="27" r="16" fill={`url(#ear${uid})`} />
      <circle cx="93" cy="27" r="16" fill={`url(#ear${uid})`} />
      <circle cx="27" cy="27" r="7.5" fill={shade(look.patch, 0.35)} opacity=".55" />
      <circle cx="93" cy="27" r="7.5" fill={shade(look.patch, 0.35)} opacity=".55" />

      {look.accessory === 'headphones' && (
        <g>
          <path d="M18 62 q0 -52 42 -52 q42 0 42 52" stroke={look.accent} strokeWidth="6" fill="none" strokeLinecap="round" />
          <rect x="9" y="52" width="16" height="24" rx="7" fill={look.accent} />
          <rect x="95" y="52" width="16" height="24" rx="7" fill={look.accent} />
        </g>
      )}

      {/* head */}
      <ellipse cx="60" cy="66" rx="45" ry="41" fill={`url(#fur${uid})`} stroke={ink} strokeWidth="3" />

      {/* eye patches */}
      <ellipse cx="41" cy="62" rx="13.5" ry="16" fill={look.patch} transform="rotate(-19 41 62)" />
      <ellipse cx="79" cy="62" rx="13.5" ry="16" fill={look.patch} transform="rotate(19 79 62)" />

      {/* eyes */}
      <g className={look.blink && !happy ? 'panda-blink' : ''}>
        <Eyes kind={eyes} pupil={ink} look={thinking} />
      </g>

      {look.accessory === 'glasses' && (
        <g stroke={look.accent} strokeWidth="3" fill="rgba(255,255,255,.12)">
          <circle cx="42" cy="61" r="11" />
          <circle cx="78" cy="61" r="11" />
          <path d="M53 60 q7 -4 14 0" fill="none" />
        </g>
      )}

      {/* blush */}
      <ellipse cx="26" cy="78" rx="8" ry="5" fill={look.blush} opacity={happy ? 0.85 : 0.6} />
      <ellipse cx="94" cy="78" rx="8" ry="5" fill={look.blush} opacity={happy ? 0.85 : 0.6} />

      {/* nose + mouth */}
      <ellipse cx="60" cy="78" rx="6" ry="4.4" fill={ink} />
      <Mouth kind={mouth} ink={ink} />

      {/* accessories */}
      {look.accessory === 'bamboo' && (
        <g transform="rotate(14 100 96)">
          <rect x="97" y="86" width="4.6" height="26" rx="2.3" fill={look.accent} />
          <path d="M101 92 q14 -6 18 -16 q-14 1 -18 16z" fill={`url(#leaf${uid})`} />
          <path d="M99 100 q-13 -3 -17 -12 q13 0 17 12z" fill={`url(#leaf${uid})`} opacity=".9" />
        </g>
      )}
      {look.accessory === 'bow' && (
        <g transform="translate(84 22) rotate(18)" fill={look.accent}>
          <path d="M0 0 l-13 -8 v16z" />
          <path d="M0 0 l13 -8 v16z" />
          <circle cx="0" cy="0" r="4.2" fill={shade(look.accent, -0.2)} />
        </g>
      )}
      {look.accessory === 'cap' && (
        <g>
          <path d="M22 34 q38 -36 76 0z" fill={look.accent} />
          <path d="M60 4 l40 14 l-40 14 l-40 -14z" fill={shade(look.accent, -0.25)} />
          <path d="M96 18 v16" stroke="#F2B23E" strokeWidth="2.4" />
          <circle cx="96" cy="36" r="3" fill="#F2B23E" />
        </g>
      )}
      {look.accessory === 'crown' && (
        <path d="M38 26 l6 -18 l10 12 l6 -16 l6 16 l10 -12 l6 18z" fill="#F2B23E" stroke={shade('#F2B23E', -0.3)} strokeWidth="2" strokeLinejoin="round" />
      )}

      {thinking && (
        <g fill={look.accent}>
          <circle cx="103" cy="18" r="3.4" className="animate-pulse" />
          <circle cx="112" cy="9" r="2.6" opacity=".75" />
          <circle cx="118" cy="1" r="1.9" opacity=".5" />
        </g>
      )}
      {happy && (
        <g stroke="#f2b23e" strokeWidth="2.6" strokeLinecap="round">
          <path d="M12 40 l0 -9 M7.5 35.5 l9 0" />
          <path d="M108 44 l0 -7 M104.5 40.5 l7 0" />
        </g>
      )}
      {oops && <path d="M96 44 q5 8 0 11 q-5 -3 0 -11z" fill="#5fa8d3" opacity=".85" />}
    </svg>
  )
}

function Eyes({ kind, pupil, look }: { kind: string; pupil: string; look: boolean }) {
  const lx = look ? 43.5 : 42.8, rx = look ? 79.5 : 78.8, py = look ? 58.5 : 61.5
  const arc = (x: number, up = true) => <path d={up ? `M${x - 6} 64 q6 -7 12 0` : `M${x - 6} 60 q6 7 12 0`} />
  if (kind === 'happy')
    return <g stroke="#fff" strokeWidth="3.4" strokeLinecap="round" fill="none">{arc(41)}{arc(79)}</g>
  if (kind === 'sleepy')
    return <g stroke="#fff" strokeWidth="3.2" strokeLinecap="round" fill="none">{arc(41, false)}{arc(79, false)}</g>
  const open = (cx: number, px: number, r: number) => (
    <g>
      <circle cx={cx} cy={61} r={r} fill="#fff" />
      <circle cx={px} cy={py} r={r * 0.52} fill={pupil} />
      <circle cx={px + 1.6} cy={py - 2.1} r={r * 0.2} fill="#fff" opacity=".95" />
    </g>
  )
  if (kind === 'wink')
    return <g>{open(42, lx, 5.6)}<path d="M72 61 q6 -5 12 0" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" fill="none" /></g>
  if (kind === 'sparkle')
    return (
      <g>
        {open(42, lx, 6.2)}
        {open(78, rx, 6.2)}
        <path d="M36 54 l1.2 2.4 l2.4 1.2 l-2.4 1.2 l-1.2 2.4 l-1.2 -2.4 l-2.4 -1.2 l2.4 -1.2z M72 54 l1.2 2.4 l2.4 1.2 l-2.4 1.2 l-1.2 2.4 l-1.2 -2.4 l-2.4 -1.2 l2.4 -1.2z" fill="#fff" />
      </g>
    )
  const r = kind === 'big' ? 7.4 : 5.6
  return <g>{open(42, lx, r)}{open(78, rx, r)}</g>
}

function Mouth({ kind, ink }: { kind: string; ink: string }) {
  const s = { stroke: ink, strokeWidth: 2.8, fill: 'none', strokeLinecap: 'round' as const }
  if (kind === 'grin') return <path d="M52 85 q8 9 16 0" {...s} />
  if (kind === 'open') return <ellipse cx="60" cy="88" rx="4.6" ry="5.4" fill={ink} />
  if (kind === 'calm') return <path d="M55 86 h10" {...s} />
  if (kind === 'cat') return <path d="M60 82 v2 M60 84 q-4 4 -8 0 M60 84 q4 4 8 0" {...s} />
  if (kind === 'tongue')
    return (
      <g>
        <path d="M51 84 q9 8 18 0" {...s} />
        <path d="M56 87 q4 7 8 0z" fill="#F28C9E" />
      </g>
    )
  return <path d="M60 82 v3 M60 85 q-5 5 -9 1 M60 85 q5 5 9 1" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
}

// Your panda with its name tag on top.
export function MyPanda({ look, mood, size = 72, className = '' }: { look: Look; mood?: Mood; size?: number; className?: string }) {
  return (
    <span className={`relative inline-flex flex-col items-center ${className}`}>
      {look.showName && look.name.trim() && (
        <span
          className="pointer-events-none absolute bottom-full left-1/2 mb-0.5 max-w-[140px] -translate-x-1/2 truncate whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-black text-white shadow-pill"
          style={{ background: look.accent }}
        >
          {look.name.trim()}
        </span>
      )}
      <Panda look={look} mood={mood} size={size} />
    </span>
  )
}

export function PandaMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="26" cy="24" r="15" fill="#221f1d" />
      <circle cx="74" cy="24" r="15" fill="#221f1d" />
      <circle cx="50" cy="54" r="38" fill="#fff" stroke="#221f1d" strokeWidth="3" />
      <ellipse cx="35" cy="48" rx="11" ry="13" fill="#221f1d" transform="rotate(-18 35 48)" />
      <ellipse cx="65" cy="48" rx="11" ry="13" fill="#221f1d" transform="rotate(18 65 48)" />
      <circle cx="36" cy="46" r="4" fill="#fff" />
      <circle cx="64" cy="46" r="4" fill="#fff" />
      <ellipse cx="50" cy="66" rx="6" ry="4.5" fill="#221f1d" />
      <path d="M50 70 v3 M50 73 q-5 5 -9 1 M50 73 q5 5 9 1" stroke="#221f1d" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  )
}