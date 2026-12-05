type Mood = 'idle' | 'thinking' | 'happy' | 'oops'

export function Panda({ mood = 'idle', size = 92, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  const thinking = mood === 'thinking'
  const happy = mood === 'happy'
  const oops = mood === 'oops'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Panda study buddy, ${mood}`}
      className={`${thinking ? 'animate-wiggle' : 'animate-bob'} ${className}`}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <radialGradient id="pandaFur" cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="72%" stopColor="#fbfaf7" />
          <stop offset="100%" stopColor="#ece7dd" />
        </radialGradient>
        <linearGradient id="pandaEar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3a3532" />
          <stop offset="100%" stopColor="#191614" />
        </linearGradient>
        <linearGradient id="bambooLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a8e6a1" />
          <stop offset="100%" stopColor="#3f8f52" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="112" rx="34" ry="6" fill="#25603a" opacity="0.13" />

      {/* ears */}
      <circle cx="27" cy="27" r="16" fill="url(#pandaEar)" />
      <circle cx="93" cy="27" r="16" fill="url(#pandaEar)" />
      <circle cx="27" cy="27" r="7.5" fill="#5c534c" opacity=".55" />
      <circle cx="93" cy="27" r="7.5" fill="#5c534c" opacity=".55" />

      {/* head */}
      <ellipse cx="60" cy="66" rx="45" ry="41" fill="url(#pandaFur)" stroke="#221f1d" strokeWidth="3" />

      {/* eye patches */}
      <ellipse cx="41" cy="62" rx="13.5" ry="16" fill="#221f1d" transform="rotate(-19 41 62)" />
      <ellipse cx="79" cy="62" rx="13.5" ry="16" fill="#221f1d" transform="rotate(19 79 62)" />

      {/* eyes */}
      {happy ? (
        <g stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" fill="none">
          <path d="M35 64 q6 -7 12 0" />
          <path d="M73 64 q6 -7 12 0" />
        </g>
      ) : (
        <g className="panda-eyes">
          <circle cx="42" cy={oops ? 60 : 61} r={oops ? 6.4 : 5.6} fill="#ffffff" />
          <circle cx="78" cy={oops ? 60 : 61} r={oops ? 6.4 : 5.6} fill="#ffffff" />
          <circle cx={thinking ? 43.5 : 42.8} cy={thinking ? 58.5 : 61.5} r="2.9" fill="#221f1d" />
          <circle cx={thinking ? 79.5 : 78.8} cy={thinking ? 58.5 : 61.5} r="2.9" fill="#221f1d" />
          <circle cx="44.4" cy="59.4" r="1.1" fill="#ffffff" opacity=".9" />
          <circle cx="80.4" cy="59.4" r="1.1" fill="#ffffff" opacity=".9" />
        </g>
      )}

      {/* blush */}
      <ellipse cx="26" cy="78" rx="8" ry="5" fill="#f2a0b5" opacity={happy ? 0.85 : 0.55} />
      <ellipse cx="94" cy="78" rx="8" ry="5" fill="#f2a0b5" opacity={happy ? 0.85 : 0.55} />

      {/* nose + mouth */}
      <ellipse cx="60" cy="78" rx="6" ry="4.4" fill="#221f1d" />
      {happy ? (
        <path d="M52 85 q8 9 16 0" stroke="#221f1d" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      ) : oops ? (
        <ellipse cx="60" cy="88" rx="4.6" ry="5.4" fill="#221f1d" />
      ) : (
        <path d="M60 82 v3 M60 85 q-5 5 -9 1 M60 85 q5 5 9 1" stroke="#221f1d" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      )}

      {/* bamboo sprig */}
      <g transform="rotate(14 100 96)">
        <rect x="97" y="86" width="4.6" height="26" rx="2.3" fill="#3f8f52" />
        <path d="M101 92 q14 -6 18 -16 q-14 1 -18 16z" fill="url(#bambooLeaf)" />
        <path d="M99 100 q-13 -3 -17 -12 q13 0 17 12z" fill="url(#bambooLeaf)" opacity=".9" />
      </g>

      {thinking && (
        <g fill="#3f8f52">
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