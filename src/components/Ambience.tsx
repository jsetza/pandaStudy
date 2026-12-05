export function Ambience() {
  return (
    <>
      <div className="workspace-bg" />
      <svg className="bamboo-grove" aria-hidden preserveAspectRatio="xMidYMax slice" viewBox="0 0 1440 900">
        <defs>
          <linearGradient id="stalk" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7BC67B" stopOpacity=".38" />
            <stop offset="55%" stopColor="#3F8F52" stopOpacity=".26" />
            <stop offset="100%" stopColor="#25603A" stopOpacity=".34" />
          </linearGradient>
          <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A8E6A1" stopOpacity=".5" />
            <stop offset="100%" stopColor="#3F8F52" stopOpacity=".28" />
          </linearGradient>
        </defs>

        <g className="animate-drift">
          <rect x="26" y="-40" width="20" height="980" rx="10" fill="url(#stalk)" />
          {[120, 320, 520, 720].map((y) => (
            <rect key={y} x="24" y={y} width="24" height="7" rx="3.5" fill="#25603A" opacity=".22" />
          ))}
          <path d="M46 180 q70 -26 96 -78 q-72 6 -96 78z" fill="url(#leaf)" />
          <path d="M46 430 q-64 -20 -88 -66 q66 4 88 66z" fill="url(#leaf)" />
        </g>

        <g className="animate-drift" style={{ animationDelay: '-6s' }}>
          <rect x="1392" y="-40" width="24" height="980" rx="12" fill="url(#stalk)" />
          {[90, 300, 510, 720].map((y) => (
            <rect key={y} x="1390" y={y} width="28" height="8" rx="4" fill="#25603A" opacity=".2" />
          ))}
          <path d="M1392 250 q-78 -24 -104 -80 q78 6 104 80z" fill="url(#leaf)" />
          <path d="M1416 560 q64 -22 88 -70 q-66 6 -88 70z" fill="url(#leaf)" />
        </g>

        <g opacity=".5">
          <rect x="1330" y="-40" width="12" height="980" rx="6" fill="url(#stalk)" />
          <rect x="86" y="-40" width="10" height="980" rx="5" fill="url(#stalk)" />
        </g>
      </svg>

      <div
        className="pointer-events-none fixed -left-24 top-24 z-0 h-72 w-72 rounded-full blur-3xl animate-drift"
        style={{ background: 'radial-gradient(circle, rgba(168,230,161,.5), transparent 68%)' }}
      />
      <div
        className="pointer-events-none fixed right-[-60px] top-[42%] z-0 h-80 w-80 rounded-full blur-3xl animate-drift"
        style={{ background: 'radial-gradient(circle, rgba(242,178,62,.32), transparent 68%)', animationDelay: '-9s' }}
      />
    </>
  )
}