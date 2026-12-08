// pandaStudy content script: the panda, the timer, circling and highlighting —
// all inside a shadow root so page styles can never touch it (and vice versa).
(() => {
  if (window.__pandaStudyLoaded) return;
  // The Chrome-demo page runs its own copy of this script through a chrome shim
  // (which sets __pandastudyDemoShim); the installed extension must stay out of its way there.
  if (document.querySelector('meta[name="pandastudy-demo"]') && !window.__pandastudyDemoShim) return;
  window.__pandaStudyLoaded = true;

  const PANDA_SVG = `
  <svg viewBox="0 0 120 120" class="ps-panda-svg" aria-hidden="true">
    <ellipse cx="60" cy="112" rx="34" ry="6" fill="#25603A" opacity=".13"/>
    <circle class="ps-ear ps-ear-l" cx="27" cy="27" r="16" fill="#221F1D"/><circle class="ps-ear ps-ear-r" cx="93" cy="27" r="16" fill="#221F1D"/>
    <circle cx="27" cy="27" r="7.5" fill="#5C534C" opacity=".55"/><circle cx="93" cy="27" r="7.5" fill="#5C534C" opacity=".55"/>
    <ellipse cx="60" cy="66" rx="45" ry="41" fill="#FFFFFF" stroke="#221F1D" stroke-width="3"/>
    <ellipse cx="41" cy="62" rx="13.5" ry="16" fill="#221F1D" transform="rotate(-19 41 62)"/>
    <ellipse cx="79" cy="62" rx="13.5" ry="16" fill="#221F1D" transform="rotate(19 79 62)"/>
    <g class="ps-eyes">
      <circle cx="42" cy="61" r="5.6" fill="#fff"/><circle cx="78" cy="61" r="5.6" fill="#fff"/>
      <circle cx="42.8" cy="61.5" r="2.9" fill="#221F1D"/><circle cx="78.8" cy="61.5" r="2.9" fill="#221F1D"/>
      <circle cx="44.4" cy="59.4" r="1.1" fill="#fff" opacity=".9"/><circle cx="80.4" cy="59.4" r="1.1" fill="#fff" opacity=".9"/>
    </g>
    <g class="ps-eyes-sleepy">
      <path d="M36 62 q6 5 12 0" stroke="#221F1D" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M72 62 q6 5 12 0" stroke="#221F1D" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    </g>
    <ellipse cx="26" cy="78" rx="8" ry="5" fill="#F2A0B5" opacity=".55"/><ellipse cx="94" cy="78" rx="8" ry="5" fill="#F2A0B5" opacity=".55"/>
    <ellipse cx="60" cy="78" rx="6" ry="4.4" fill="#221F1D"/>
    <path d="M60 82 v3 M60 85 q-5 5 -9 1 M60 85 q5 5 9 1" stroke="#221F1D" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <g transform="rotate(14 100 96)">
      <rect x="97" y="86" width="4.6" height="26" rx="2.3" fill="#3F8F52"/>
      <path d="M101 92 q14 -6 18 -16 q-14 1 -18 16z" fill="#7BC67B"/>
      <path d="M99 100 q-13 -3 -17 -12 q13 0 17 12z" fill="#A8E6A1" opacity=".9"/>
    </g>
  </svg>`;

  const host = document.createElement('div');
  host.id = 'pandastudy-host';
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
  <link rel="stylesheet" href="${chrome.runtime.getURL('vendor/katex.min.css')}">
  <style>
    :host { all: initial; }
    * { box-sizing: border-box; margin: 0; }
    [hidden] { display: none !important; }
    .ps-layer { position: fixed; inset: 0; pointer-events: none; font-family: Nunito, ui-rounded, system-ui, sans-serif; color: #1E1B18; }
    .ps-layer button { font: inherit; cursor: pointer; }
    .ps-corner { position: fixed; left: 14px; top: 14px; display: flex; flex-direction: column; align-items: center; gap: 8px; pointer-events: auto; width: 104px; }
    .ps-panda-btn { position: relative; width: 84px; height: 84px; border: 0; background: transparent; padding: 0; border-radius: 50%; transition: transform .18s ease; touch-action: none; cursor: grab; }
    .ps-panda-btn:hover { transform: scale(1.06); }
    .ps-panda-btn:active { transform: scale(.95); }
    .ps-corner.ps-dragging .ps-panda-btn { cursor: grabbing; transition: none; transform: scale(1.08); }
    .ps-corner.ps-dragging .ps-panda-svg { animation: none; }
    .ps-corner.ps-flip .ps-menu, .ps-corner.ps-flip .ps-bubble { top: auto; bottom: calc(100% + 8px); }
    .ps-corner.ps-right .ps-menu, .ps-corner.ps-right .ps-bubble { left: auto; right: 0; }
    .ps-panda-svg { width: 84px; height: 84px; overflow: visible; animation: ps-bob 3.6s ease-in-out infinite; }
    .ps-thinking .ps-panda-svg { animation: ps-wiggle .55s ease-in-out infinite; }
    .ps-eyes { transform-box: fill-box; transform-origin: center; animation: ps-blink 5.4s ease-in-out infinite; }
    .ps-pillrow { display: flex; gap: 4px; align-items: center; justify-content: center; flex-wrap: wrap; }
    .ps-pill { display: flex; align-items: center; gap: 6px; border: 1px solid rgba(34,31,29,.18); background: #fff; border-radius: 999px; padding: 6px 10px; font-size: 13px; font-weight: 800; color: #5B534A; box-shadow: 0 2px 6px rgba(30,27,24,.10); font-variant-numeric: tabular-nums; }
    .ps-pill.ps-on { border-color: rgba(123,198,123,.7); background: #E7F5E4; color: #25603A; }
    .ps-pill.ps-life { padding: 3px 9px; font-size: 11.5px; gap: 4px; }
    .ps-pill.ps-streak { border-color: rgba(242,178,62,.55); background: #FDF0D8; color: #8a6116; }
    .ps-pill.ps-bamboo { border-color: rgba(123,198,123,.55); background: #E7F5E4; color: #25603A; }
    .ps-pill.ps-health { border-color: rgba(123,198,123,.55); background: #E7F5E4; color: #25603A; }
    .ps-pill.ps-health.ps-mid { border-color: rgba(242,178,62,.55); background: #FDF0D8; color: #8a6116; }
    .ps-pill.ps-health.ps-low { border-color: rgba(228,101,138,.5); background: #FCE7EE; color: #a03a5c; }
    .ps-pill.ps-held { box-shadow: 0 0 0 4px rgba(242,178,62,.4); }
    .ps-mini { width: 26px; height: 26px; border-radius: 50%; border: 1px solid rgba(34,31,29,.16); background: #fff; color: #5B534A; font-size: 12px; box-shadow: 0 2px 6px rgba(30,27,24,.08); }
    .ps-mini:hover { color: #E4658A; border-color: #E4658A; }
    .ps-menu, .ps-bubble { position: absolute; left: 0; top: calc(100% + 8px); width: 200px; background: #fff; border: 1px solid rgba(34,31,29,.14); border-radius: 16px; box-shadow: 0 24px 48px -18px rgba(37,96,58,.35); padding: 6px; animation: ps-pop .22s cubic-bezier(.2,.9,.3,1.3) both; }
    .ps-menu p { font-size: 10px; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: rgba(91,83,74,.7); padding: 6px 10px 2px; }
    .ps-menu button { display: flex; width: 100%; align-items: center; gap: 8px; border: 0; background: transparent; border-radius: 12px; padding: 10px; font-size: 14px; font-weight: 800; color: #1E1B18; text-align: left; }
    .ps-menu button:hover { background: #E7F5E4; color: #25603A; }
    .ps-bubble { padding: 12px; border-color: rgba(123,198,123,.5); }
    .ps-bubble p { font-size: 13.5px; font-weight: 800; line-height: 1.35; }
    .ps-bubble div { display: flex; gap: 6px; margin-top: 8px; }
    .ps-bubble button { border-radius: 10px; border: 1px solid rgba(123,198,123,.5); background: #E7F5E4; color: #25603A; font-size: 12px; font-weight: 800; padding: 4px 10px; }
    .ps-bubble button.ps-ghost { background: #fff; border-color: rgba(34,31,29,.18); color: #5B534A; }
    .ps-canvas { position: fixed; inset: 0; pointer-events: none; touch-action: none; }
    .ps-circling .ps-canvas { pointer-events: auto; background: rgba(30,27,24,.04); }
    .ps-scan { position: fixed; border-radius: 14px; border: 2.5px solid #7BC67B; box-shadow: 0 0 18px rgba(123,198,123,.8); pointer-events: none; animation: ps-scanout .55s ease-out forwards; }
    @keyframes ps-scanout { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(1.04); } }
    .ps-marks { position: fixed; inset: 0; pointer-events: none; }
    .ps-marks i { position: fixed; display: block; background: rgba(123,198,123,.30); box-shadow: 0 0 0 2px rgba(123,198,123,.35); border-radius: 4px; }
    .ps-hint { position: fixed; left: 50%; top: 14px; transform: translateX(-50%); background: #25603A; color: #fff; font-size: 13px; font-weight: 800; padding: 8px 16px; border-radius: 999px; box-shadow: 0 12px 28px -12px rgba(37,96,58,.6); animation: ps-pop .22s both; }
    .ps-panel { position: fixed; right: 16px; top: 16px; bottom: 16px; width: 380px; max-width: calc(100vw - 32px); display: none; flex-direction: column; background: rgba(255,255,255,.97); border: 1px solid rgba(34,31,29,.12); border-radius: 20px; box-shadow: 0 24px 48px -18px rgba(37,96,58,.35); overflow: hidden; pointer-events: auto; backdrop-filter: blur(8px); }
    .ps-open .ps-panel { display: flex; animation: ps-slide .28s cubic-bezier(.2,.8,.2,1) both; }
    .ps-head { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-bottom: 1px solid rgba(34,31,29,.10); background: linear-gradient(90deg, #E7F5E4, #fff); }
    .ps-head svg { width: 38px; height: 38px; }
    .ps-head b { font-size: 16px; font-weight: 800; display: block; }
    .ps-head span { font-size: 11.5px; font-weight: 700; color: #5B534A; }
    .ps-head .ps-tag { margin-left: auto; font-size: 10px; font-weight: 900; letter-spacing: .1em; text-transform: uppercase; background: #FDF0D8; border: 1px solid rgba(242,178,62,.5); color: #5B534A; border-radius: 999px; padding: 2px 8px; }
    .ps-sitetab { border: 1px solid rgba(95,168,211,.55); background: #EAF3FA; color: #2b6a94; border-radius: 999px; padding: 4px 10px; font-size: 11.5px; font-weight: 800; }
    .ps-sitetab:hover { background: #dcecf7; border-color: #5FA8D3; }
    .ps-close { width: 30px; height: 30px; border-radius: 50%; border: 1px solid rgba(34,31,29,.16); background: #fff; color: #5B534A; }
    .ps-close:hover { color: #E4658A; border-color: #E4658A; }
    .ps-body { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; scrollbar-width: thin; scrollbar-color: rgba(123,198,123,.8) rgba(30,27,24,.05); }
    .ps-body::-webkit-scrollbar { width: 9px; }
    .ps-body::-webkit-scrollbar-track { background: rgba(30,27,24,.05); border-radius: 99px; }
    .ps-body::-webkit-scrollbar-thumb { background: linear-gradient(180deg,#A8E6A1,#7BC67B 60%,#3F8F52); border-radius: 99px; }
    .ps-card { border: 1px solid rgba(34,31,29,.10); background: #fff; border-radius: 16px; padding: 12px; box-shadow: 0 2px 6px rgba(30,27,24,.06); animation: ps-rise .3s both; }
    .ps-card.ps-green { background: rgba(231,245,228,.6); border-color: rgba(123,198,123,.45); }
    .ps-card.ps-amber { background: rgba(253,240,216,.7); border-color: rgba(242,178,62,.45); }
    .ps-card.ps-sky { background: rgba(234,243,250,.75); border-color: rgba(95,168,211,.45); }
    .ps-card.ps-berry { background: rgba(252,231,238,.7); border-color: rgba(228,101,138,.45); }
    .ps-card.ps-final { border: 2px solid rgba(123,198,123,.65); box-shadow: 0 0 0 4px rgba(123,198,123,.2); }
    .ps-label { font-size: 10px; font-weight: 900; letter-spacing: .14em; text-transform: uppercase; color: rgba(91,83,74,.7); }
    .ps-card p.ps-text { font-size: 14px; font-weight: 700; line-height: 1.45; margin-top: 6px; }
    .ps-math { margin-top: 8px; background: rgba(251,247,239,.9); border-radius: 12px; padding: 8px 10px; overflow-x: auto; font-size: 16px; }
    .ps-math .katex-display { margin: .2em 0; }
    .ps-quote { font-size: 13.5px; font-weight: 700; line-height: 1.5; margin-top: 6px; max-height: 120px; overflow-y: auto; background: rgba(168,230,161,.35); border-radius: 6px; padding: 4px 6px; }
    .ps-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .ps-chip { border: 1px solid rgba(123,198,123,.5); background: #fff; color: #25603A; border-radius: 999px; padding: 7px 12px; font-size: 12.5px; font-weight: 800; box-shadow: 0 2px 6px rgba(30,27,24,.07); transition: transform .15s, background .15s; }
    .ps-chip:hover { transform: translateY(-1px); background: #E7F5E4; }
    .ps-chip.ps-active { background: #7BC67B; border-color: #7BC67B; color: #fff; }
    .ps-row { display: flex; gap: 6px; }
    .ps-input { flex: 1; border: 1px solid rgba(34,31,29,.18); background: rgba(251,247,239,.7); border-radius: 12px; padding: 9px 12px; font-size: 13.5px; font-weight: 600; color: #1E1B18; outline: none; }
    .ps-input:focus { border-color: #7BC67B; background: #fff; box-shadow: 0 0 0 3px rgba(123,198,123,.25); }
    .ps-area { width: 100%; min-height: 92px; resize: vertical; line-height: 1.5; margin-top: 6px; font-family: inherit; }
    .ps-btn { border: 0; border-radius: 12px; padding: 10px 14px; font-size: 13.5px; font-weight: 800; color: #fff; background: linear-gradient(135deg,#8ED487,#5FB368 52%,#3F8F52); box-shadow: 0 0 0 4px rgba(123,198,123,.22); }
    .ps-btn:hover { filter: brightness(1.05); }
    .ps-btn:disabled { opacity: .45; cursor: default; }
    .ps-btn.ps-ghost { background: #fff; color: #1E1B18; border: 1px solid rgba(34,31,29,.18); box-shadow: 0 2px 6px rgba(30,27,24,.07); }
    .ps-btn.ps-soft { background: #E7F5E4; color: #25603A; border: 1px solid rgba(123,198,123,.45); box-shadow: none; }
    .ps-stepnum { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: #7BC67B; color: #fff; font-size: 11px; font-weight: 900; margin-right: 6px; }
    .ps-loading { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 800; color: #25603A; }
    .ps-loading i { width: 7px; height: 7px; border-radius: 50%; background: #7BC67B; animation: ps-bounce 1s infinite; }
    .ps-loading i:nth-child(2) { animation-delay: .15s; background: #3F8F52; }
    .ps-loading i:nth-child(3) { animation-delay: .3s; background: #25603A; }
    .ps-skel { height: 44px; border-radius: 12px; background: linear-gradient(90deg,#F1ECE2 8%,#E6F3E4 22%,#F1ECE2 36%); background-size: 220% 100%; animation: ps-shimmer 1.5s linear infinite; }
    .ps-error { border-color: rgba(228,101,138,.4); background: rgba(252,231,238,.6); }
    .ps-toast { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); background: #fff; border: 1px solid rgba(123,198,123,.45); border-radius: 16px; padding: 10px 16px; font-size: 13px; font-weight: 800; box-shadow: 0 24px 48px -18px rgba(37,96,58,.4); animation: ps-pop .22s both; pointer-events: auto; max-width: min(520px, calc(100vw - 32px)); }
    .ps-empty { border: 1px dashed rgba(123,198,123,.5); background: rgba(231,245,228,.45); border-radius: 16px; padding: 14px; font-size: 13px; font-weight: 700; line-height: 1.5; color: #25603A; }
    /* ---- panda life ---- */
    .ps-mood-happy .ps-panda-svg { animation: ps-happy 1.5s ease-in-out infinite; }
    .ps-mood-hungry .ps-panda-svg { animation: ps-sway 2.6s ease-in-out infinite; }
    .ps-mood-sleepy .ps-panda-svg { animation: ps-bob 5.5s ease-in-out infinite; filter: saturate(.5) opacity(.72); }
    .ps-ear { transform-box: fill-box; transform-origin: center; transition: transform .4s ease; }
    .ps-mood-sleepy .ps-ear-l { transform: translate(-3px, 7px) rotate(-16deg); }
    .ps-mood-sleepy .ps-ear-r { transform: translate(3px, 7px) rotate(16deg); }
    .ps-eyes-sleepy { display: none; }
    .ps-mood-sleepy .ps-eyes { display: none; }
    .ps-mood-sleepy .ps-eyes-sleepy { display: inline; }
    .ps-zzz { position: absolute; left: -20px; top: 2px; pointer-events: none; }
    .ps-zzz i { position: absolute; font-style: normal; font-weight: 900; color: #5B534A; animation: ps-zzz 2.6s ease-in-out infinite; }
    .ps-zzz i:nth-child(1) { font-size: 11px; left: 10px; top: 16px; }
    .ps-zzz i:nth-child(2) { font-size: 14px; left: 2px; top: 6px; animation-delay: .5s; }
    .ps-zzz i:nth-child(3) { font-size: 17px; left: -8px; top: -6px; animation-delay: 1s; }
    .ps-hearts { position: absolute; left: 50%; top: -10px; transform: translateX(-50%); font-size: 14px; pointer-events: none; animation: ps-heart 1.6s ease-out both; }
    .ps-munchbamboo { position: absolute; left: 50%; top: 50px; transform: translateX(-50%); font-size: 18px; pointer-events: none; animation: ps-chomp 1.6s ease-in-out both; }
    .ps-munch .ps-panda-svg { animation: ps-chompsvg .4s ease-in-out 4; }
    .ps-fly { position: fixed; font-size: 20px; pointer-events: none; z-index: 5; animation: ps-fly .9s cubic-bezier(.3,.7,.4,1) both; }
    .ps-recap { position: fixed; left: 50%; bottom: 64px; transform: translateX(-50%); width: min(560px, calc(100vw - 32px)); background: #fff; border: 1px solid rgba(123,198,123,.55); border-radius: 16px; box-shadow: 0 24px 48px -18px rgba(37,96,58,.45); padding: 12px 14px; pointer-events: auto; animation: ps-pop .25s cubic-bezier(.2,.9,.3,1.3) both; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
    .ps-recap.ps-dragging { cursor: grabbing; box-shadow: 0 32px 64px -20px rgba(37,96,58,.55); }
    .ps-recap p { font-size: 13.5px; font-weight: 800; line-height: 1.5; }
    .ps-recap .ps-row { margin-top: 8px; align-items: center; }
    .ps-recap .ps-close { margin-left: auto; width: 26px; height: 26px; flex: none; }
    .ps-restore { position: fixed; left: 12px; bottom: 12px; display: flex; align-items: center; gap: 6px; border: 1px solid rgba(34,31,29,.2); background: rgba(255,255,255,.94); border-radius: 999px; padding: 6px 12px; font-size: 12.5px; font-weight: 800; color: #5B534A; box-shadow: 0 6px 18px -6px rgba(30,27,24,.25); pointer-events: auto; font-variant-numeric: tabular-nums; }
    .ps-restore:hover { color: #25603A; border-color: rgba(123,198,123,.7); background: #E7F5E4; }
    .ps-demo { position: fixed; right: 16px; bottom: 16px; width: 240px; background: #fff; border: 1px solid rgba(242,178,62,.55); border-radius: 16px; box-shadow: 0 24px 48px -18px rgba(37,96,58,.4); padding: 10px; display: flex; flex-direction: column; gap: 6px; pointer-events: auto; animation: ps-pop .22s both; }
    .ps-demo-head { display: flex; align-items: center; gap: 6px; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
    .ps-demo-head .ps-label { flex: 1; }
    .ps-grip { font-size: 11px; color: rgba(91,83,74,.5); letter-spacing: 2px; }
    .ps-demo.ps-dragging { box-shadow: 0 32px 64px -20px rgba(37,96,58,.55); }
    .ps-demo.ps-dragging .ps-demo-head { cursor: grabbing; }
    .ps-demo .ps-label { display: flex; align-items: center; }
    .ps-demo .ps-close { margin-left: auto; width: 24px; height: 24px; }
    .ps-demo button.ps-btn { padding: 8px 10px; font-size: 12.5px; }
    .ps-demohint { font-size: 11px; font-weight: 700; color: #5B534A; line-height: 1.45; }
    .ps-demohint kbd { border: 1px solid rgba(34,31,29,.25); border-bottom-width: 2px; border-radius: 5px; background: #FBF7EF; padding: 0 5px; font: 800 10.5px Nunito, system-ui; }
    .ps-big { font-size: 40px; font-weight: 900; line-height: 1; color: #25603A; font-variant-numeric: tabular-nums; letter-spacing: -.01em; }
    .ps-statgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ps-statcard { border-radius: 14px; padding: 10px 12px; border: 1px solid rgba(242,178,62,.45); background: rgba(253,240,216,.7); }
    .ps-statcard.ps-green { border-color: rgba(123,198,123,.45); background: rgba(231,245,228,.6); }
    .ps-statcard b { display: block; font-size: 20px; font-weight: 900; margin-top: 2px; }
    .ps-statcard small { font-size: 11px; font-weight: 700; color: #5B534A; }
    .ps-legend { display: flex; justify-content: flex-end; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; color: #5B534A; }
    .ps-head button.ps-tag { cursor: pointer; font-family: inherit; }
    .ps-head button.ps-tag:hover { background: #F2B23E; border-color: #F2B23E; color: #fff; }
    .ps-add { background: rgba(168,230,161,.6); border-radius: 4px; padding: 0 2px; box-shadow: inset 0 -1.5px 0 rgba(63,143,82,.55); }
    .ps-del { color: #a03a5c; text-decoration: line-through; opacity: .8; }
    .ps-tour { position: fixed; width: 252px; background: #fff; border: 1px solid rgba(123,198,123,.55); border-radius: 16px; box-shadow: 0 24px 48px -18px rgba(37,96,58,.45); padding: 12px; pointer-events: auto; animation: ps-pop .22s both; }
    .ps-tour .ps-label { color: #25603A; }
    .ps-tour p.ps-text { font-size: 13px; font-weight: 700; line-height: 1.5; margin-top: 6px; }
    .ps-tour .ps-row { margin-top: 10px; }
    .ps-tourdots { display: flex; gap: 4px; margin-top: 9px; }
    .ps-tourdots i { width: 6px; height: 6px; border-radius: 50%; background: rgba(30,27,24,.15); }
    .ps-tourdots i.ps-on { background: #7BC67B; }
    .ps-shareimg { width: 100%; border-radius: 14px; border: 1px solid rgba(34,31,29,.12); box-shadow: 0 10px 26px -12px rgba(37,96,58,.4); }
    a.ps-btn { text-align: center; text-decoration: none; display: block; }
    @keyframes ps-happy { 0%,100% { transform: translateY(0) scale(1); } 30% { transform: translateY(-7px) scale(1.04); } 55% { transform: translateY(0) scale(.98); } 75% { transform: translateY(-3px) scale(1.02); } }
    @keyframes ps-sway { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg) translateY(-2px); } }
    @keyframes ps-zzz { 0% { transform: translate(0,0); opacity: 0; } 25% { opacity: .9; } 100% { transform: translate(-12px,-24px); opacity: 0; } }
    @keyframes ps-heart { 0% { transform: translateX(-50%) translateY(6px); opacity: 0; } 25% { opacity: 1; } 100% { transform: translateX(-50%) translateY(-26px); opacity: 0; } }
    @keyframes ps-chomp { 0%,100% { transform: translateX(-50%) scale(1); opacity: 1; } 50% { transform: translateX(-50%) scale(.7) rotate(-12deg); opacity: .85; } }
    @keyframes ps-chompsvg { 0%,100% { transform: scale(1); } 50% { transform: scale(1.06) translateY(-2px); } }
    @keyframes ps-fly { from { transform: translate(0,0) scale(1); opacity: 1; } to { transform: translate(var(--dx), var(--dy)) scale(.45); opacity: .9; } }
    @keyframes ps-bob { 0%,100% { transform: translateY(0) rotate(-1deg); } 50% { transform: translateY(-5px) rotate(1.5deg); } }
    @keyframes ps-wiggle { 0%,100% { transform: rotate(-7deg); } 25% { transform: rotate(6deg) translateY(-3px); } 50% { transform: rotate(-5deg); } 75% { transform: rotate(7deg) translateY(-2px); } }
    @keyframes ps-blink { 0%,92%,100% { transform: scaleY(1); } 95% { transform: scaleY(.08); } 97.5% { transform: scaleY(1); } }
    @keyframes ps-pop { from { transform: scale(.86) translateY(6px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
    @keyframes ps-slide { from { transform: translateX(24px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    @keyframes ps-rise { from { transform: translateY(8px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    @keyframes ps-bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    @keyframes ps-shimmer { from { background-position: -220% 0; } to { background-position: 220% 0; } }
    @media (max-width: 640px) { .ps-panel { right: 8px; left: 8px; top: auto; bottom: 8px; width: auto; max-height: 72vh; } .ps-corner { left: 8px; top: 8px; width: 150px; } .ps-panda-btn, .ps-panda-svg { width: 64px; height: 64px; } .ps-pill.ps-life { padding: 2px 5px; font-size: 9.5px; gap: 3px; } .ps-recap { bottom: auto; top: 64px; } .ps-demo { right: 8px; bottom: 8px; width: 210px; } .ps-toast { bottom: auto; top: 12px; } }
    @media (prefers-reduced-motion: reduce) { * { animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; } }
    #pandastudy-host :focus-visible { outline: 2.5px solid #3F8F52; outline-offset: 2px; }
  </style>
  <div class="ps-layer">
    <canvas class="ps-canvas"></canvas>
    <div class="ps-marks"></div>
    <div class="ps-corner">
      <span class="ps-zzz" hidden><i>z</i><i>z</i><i>z</i></span>
      <span class="ps-hearts" hidden>💚🎋💚</span>
      <span class="ps-munchbamboo" hidden>🎋</span>
      <button class="ps-panda-btn" data-act="menu" aria-label="pandaStudy menu" aria-expanded="false">${PANDA_SVG}</button>
      <div class="ps-pillrow">
        <button class="ps-pill" data-act="timer" aria-label="Start or pause study timer (hold 3s for demo panel)"><span class="ps-pill-icon">▶</span><span class="ps-pill-time">00:00</span></button>
        <button class="ps-mini" data-act="timer-reset" aria-label="Reset study timer and log the session">↺</button>
      </div>
      <div class="ps-pillrow">
        <span class="ps-pill ps-life ps-streak" title="Days in a row with 15+ focused minutes">🔥 <span class="ps-streak-n">0</span></span>
        <span class="ps-pill ps-life ps-bamboo" title="Bamboo banked: 1 per 25 focused minutes + 1 per problem">🎋 <span class="ps-bamboo-n">0</span></span>
        <span class="ps-pill ps-life ps-health" title="Panda health — daily focus keeps it up, skipped days bring it down">❤️ <span class="ps-health-n">0</span></span>
      </div>
      <div class="ps-menu" hidden>
        <p>Panda, help me…</p>
        <button data-act="circle">✏️ Circle a problem</button>
        <button data-act="improve">📝 Improve my writing</button>
        <button data-act="stats">📊 My study time</button>
        <button data-act="drill">🎯 Drill weak spot</button>
        <button data-act="done-session">✅ Done studying</button>
        <button data-act="site">🌐 My study site</button>
        <button data-act="share">📣 Share my week</button>
        <button data-act="hide">🙈 Hide panda</button>
      </div>
      <div class="ps-bubble" hidden>
        <p>25 min done! Stretch break? 🎋</p>
        <div><button data-act="stretch">Stretch</button><button class="ps-ghost" data-act="keep-going">Keep going</button></div>
      </div>
      <div class="ps-bubble ps-moodbubble" hidden>
        <p class="ps-moodtext"></p>
        <div><button data-act="mood-study">Study with me</button><button class="ps-ghost" data-act="mood-dismiss" aria-label="Dismiss">✕</button></div>
      </div>
    </div>
    <div class="ps-hint" hidden>Circle the problem (any loop or box works) · Esc to cancel</div>
    <aside class="ps-panel" role="dialog" aria-modal="true" aria-label="Panda tutor">
      <div class="ps-head">
        ${PANDA_SVG}
        <div><b class="ps-title">Panda tutor</b><span class="ps-sub">One step at a time</span></div>
        <button class="ps-tag" data-act="golive" hidden title="Demo mode — click to connect your own AI key">demo · go live</button>
        <button class="ps-sitetab" data-act="site" title="Open the full pandaStudy site with your data">🌐 Site</button>
        <button class="ps-close" data-act="close" aria-label="Close panel">✕</button>
      </div>
      <div class="ps-body"></div>
    </aside>
    <div class="ps-toast" role="status" aria-live="polite" hidden></div>
    <div class="ps-recap" hidden></div>
    <button class="ps-restore" data-act="show" hidden title="Show the panda again">🐼 <span class="ps-restore-time">00:00</span> · show</button>
    <div class="ps-tour" role="dialog" aria-label="Getting started tour" hidden>
      <p class="ps-label ps-tour-title"></p>
      <p class="ps-text ps-tour-text"></p>
      <div class="ps-tourdots"></div>
      <div class="ps-row"><button class="ps-btn ps-ghost" data-act="tour-skip" style="flex:1">Skip</button><button class="ps-btn" data-act="tour-next" style="flex:1">Next →</button></div>
    </div>
    <div class="ps-demo" hidden>
      <div class="ps-demo-head"><span class="ps-grip" aria-hidden="true">⠿</span><p class="ps-label">🎋 Demo panel</p><button class="ps-close" data-act="demo-close" aria-label="Close demo panel">✕</button></div>
      <button class="ps-btn ps-soft" data-act="demo-seed">Seed 2 weeks of history</button>
      <button class="ps-btn ps-ghost" data-act="demo-skip">Skip 1 day</button>
      <button class="ps-btn ps-ghost" data-act="demo-reset">Reset</button>
      <p class="ps-demohint">Open again with <kbd>d</kbd> or by holding the timer 3s.</p>
    </div>
  </div>`;
  document.documentElement.appendChild(host);

  const $ = (sel) => root.querySelector(sel);
  const layer = $('.ps-layer');
  const body = $('.ps-body');
  const panel = $('.ps-panel');
  const canvas = $('.ps-canvas');
  const marks = $('.ps-marks');
  const menu = $('.ps-menu');
  const bubble = $('.ps-bubble');
  const hint = $('.ps-hint');
  const toastEl = $('.ps-toast');
  const corner = $('.ps-corner');
  const pandaBtn = $('.ps-panda-btn');
  const recapEl = $('.ps-recap');
  const demoEl = $('.ps-demo');
  const moodBubble = $('.ps-moodbubble');
  const zzzEl = $('.ps-zzz');
  const heartsEl = $('.ps-hearts');
  const munchEl = $('.ps-munchbamboo');
  const restoreEl = $('.ps-restore');
  let hidden = false;
  function applyHidden() { corner.hidden = hidden; restoreEl.hidden = !hidden; }
  chrome.storage.local.get({ ps_hidden: false }).then((s) => { hidden = !!s.ps_hidden; applyHidden(); });

  const state = {
    mode: null,
    circling: false,
    thinking: false,
    demo: true,
    timer: { elapsed: 0, running: false, milestone: 0 },
    tutor: { data: null, revealed: 0, question: null, loading: false, error: null, crop: null },
    essay: { data: null, request: null, loading: false, error: null, selection: null },
    drill: null,
    review: false,
    keyform: false,
    share: null
  };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tex = (src, display) => {
    if (!src) return '';
    try { return window.katex.renderToString(src, { throwOnError: false, displayMode: !!display, output: 'html', strict: false, macros: { '\\textpm': '\\pm', '\\textmp': '\\mp', '\\texttimes': '\\times', '\\textdiv': '\\div', '\\textdegree': '^{\\circ}' } }); }
    catch { return esc(src); }
  };
  // Step sentences sometimes carry inline math as \( ... \): render those bits, escape the rest.
  const textMath = (t) => String(t == null ? '' : t).split(/(\\\(.+?\\\))/).map((part, i) =>
    i % 2 ? tex(part.slice(2, -2), false) : esc(part)).join('');
  const fmt = (ms) => {
    const t = Math.floor(ms / 1000);
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
    return h ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  };

  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3600);
  }

  function send(msg) {
    return new Promise((resolve) => chrome.runtime.sendMessage(msg, (res) => resolve(res || { ok: false, error: 'No response from the pandaStudy background worker.' })));
  }

  /* ---------- movable panda ---------- */
  let pos = { x: 14, y: 14 };
  function applyPos() {
    const w = corner.offsetWidth || 104;
    pos.x = Math.max(4, Math.min(window.innerWidth - w - 4, pos.x));
    pos.y = Math.max(4, Math.min(window.innerHeight - (corner.offsetHeight || 160) - 8, pos.y));
    corner.style.left = pos.x + 'px';
    corner.style.top = pos.y + 'px';
    corner.classList.toggle('ps-flip', pos.y > window.innerHeight * 0.55);
    corner.classList.toggle('ps-right', pos.x > window.innerWidth - 230);
  }
  chrome.storage.local.get({ ps_pos: null }).then((s) => {
    if (s.ps_pos && typeof s.ps_pos.x === 'number') pos = { x: s.ps_pos.x, y: s.ps_pos.y };
    applyPos();
  });
  window.addEventListener('resize', applyPos);
  applyPos();
  let drag = null;
  let suppressClick = false;
  pandaBtn.addEventListener('pointerdown', (e) => {
    suppressClick = false;
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
    try { pandaBtn.setPointerCapture(e.pointerId); } catch { /* synthetic or released pointer */ }
  });
  pandaBtn.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    corner.classList.add('ps-dragging');
    pos = { x: drag.ox + dx, y: drag.oy + dy };
    applyPos();
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    corner.classList.remove('ps-dragging');
    if (moved) { suppressClick = true; chrome.storage.local.set({ ps_pos: pos }); }
  }
  pandaBtn.addEventListener('pointerup', endDrag);
  pandaBtn.addEventListener('pointercancel', endDrag);

  /* ---------- timer ---------- */
  chrome.storage.local.get({ ps_timer: state.timer, demo: true }).then((stored) => {
    state.timer = { ...state.timer, ...stored.ps_timer };
    state.demo = stored.demo !== false;
    paintTimer();
  });
  function saveTimer() { chrome.storage.local.set({ ps_timer: state.timer }); }
  function paintTimer() {
    $('.ps-pill-time').textContent = fmt(state.timer.elapsed);
    $('.ps-pill-icon').textContent = state.timer.running ? '❚❚' : '▶';
    $('.ps-pill').classList.toggle('ps-on', state.timer.running);
    $('.ps-restore-time').textContent = fmt(state.timer.elapsed);
  }
  setInterval(() => {
    if (!state.timer.running) return;
    state.timer.elapsed += 1000;
    run.ms += 1000;
    const reached = Math.floor(state.timer.elapsed / (25 * 60 * 1000));
    if (reached > state.timer.milestone) { state.timer.milestone = reached; bubble.hidden = false; }
    paintTimer();
    paintLife();
    if (Math.floor(state.timer.elapsed / 1000) % 5 === 0) { saveTimer(); saveRun(); }
  }, 1000);
  window.addEventListener('beforeunload', () => { saveTimer(); saveRun(); });

  /* ---------- panda life (chrome.storage.local, this browser only) ---------- */
  const LMIN = 60000, FOCUS_BLOCK = 25 * LMIN, STREAK_MIN = 15 * LMIN, DAY = 86400000;
  let life = { sessions: [] };
  let run = { ms: 0, problems: 0, topics: {} };
  let moodDismissed = false;
  let importBackup = null;
  let practiceTopic = null;
  const emptyRun = () => ({ ms: 0, problems: 0, topics: {} });
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function saveLife() { chrome.storage.local.set({ ps_life: life }); }
  function saveRun() { chrome.storage.local.set({ ps_run: run }); }
  chrome.storage.local.get({ ps_life: null, ps_run: null, ps_life_backup: null }).then((s) => {
    if (s.ps_life && Array.isArray(s.ps_life.sessions)) life = s.ps_life;
    if (s.ps_run && typeof s.ps_run.ms === 'number') run = { ...emptyRun(), ...s.ps_run };
    if (s.ps_life_backup && Array.isArray(s.ps_life_backup.sessions)) importBackup = s.ps_life_backup;
    paintLife();
  });
  function dayTotals() {
    const m = {};
    life.sessions.forEach((s) => { const t = (m[s.day] = m[s.day] || { ms: 0, problems: 0 }); t.ms += s.ms; t.problems += s.problems; });
    return m;
  }
  function todayTotal() {
    const t = dayTotals()[dayKey(Date.now())] || { ms: 0, problems: 0 };
    return { ms: t.ms + run.ms, problems: t.problems + run.problems };
  }
  function totalBamboo() {
    const totals = dayTotals();
    const today = dayKey(Date.now());
    let sum = 0;
    for (const key of Object.keys(totals)) {
      if (key === today) continue;
      sum += Math.floor(totals[key].ms / FOCUS_BLOCK) + totals[key].problems;
    }
    const t = todayTotal();
    return Math.max(0, sum + Math.floor(t.ms / FOCUS_BLOCK) + t.problems - (life.spent || 0));
  }
  const frozenDay = (key) => (life.freezes || []).includes(key);
  function streak() {
    const totals = dayTotals();
    const todayMs = (totals[dayKey(Date.now())] || { ms: 0 }).ms + run.ms;
    let cursor = Date.now();
    if (todayMs < STREAK_MIN && !frozenDay(dayKey(cursor))) cursor -= DAY;
    let n = 0;
    while ((totals[dayKey(cursor)] || { ms: 0 }).ms >= STREAK_MIN || frozenDay(dayKey(cursor))) { n++; cursor -= DAY; }
    return n;
  }
  function freezeOffer() {
    const y = dayKey(Date.now() - DAY);
    const missed = (dayTotals()[y] || { ms: 0 }).ms < STREAK_MIN;
    return missed && !frozenDay(y) && streak() > 0 && totalBamboo() >= 5 ? y : null;
  }
  function daysSinceStudy() {
    if (!life.sessions.length) return null;
    const last = Math.max(...life.sessions.map((s) => s.end));
    return Math.round((new Date(dayKey(Date.now())) - new Date(dayKey(last))) / DAY);
  }
  function mood() {
    if (state.timer.running) return 'happy';
    const d = daysSinceStudy();
    if (d === null || d === 1) return 'hungry';
    if (d <= 0) return 'happy';
    return 'sleepy';
  }
  function topicTrouble() {
    const agg = {};
    const add = (topics) => Object.entries(topics || {}).forEach(([k, v]) => { const t = (agg[k] = agg[k] || { solved: 0, hints: 0, mistakes: 0 }); t.solved += v.solved || 0; t.hints += v.hints || 0; t.mistakes += v.mistakes || 0; });
    life.sessions.forEach((s) => add(s.topics));
    add(run.topics);
    return Object.entries(agg).map(([topic, v]) => ({ topic, ...v })).sort((a, b) => (b.hints + b.mistakes) - (a.hints + a.mistakes));
  }
  function practiceNext() { const t = topicTrouble().find((x) => x.hints + x.mistakes > 0); return t ? t.topic : null; }
  const REVIEW_GAP = [1, 3, 7, 14];
  function scheduleReview(topic, kind) {
    const r = (life.review = life.review || {});
    const cur = r[topic] || { level: 0, due: 0 };
    if (kind === 'solved') {
      const level = Math.min(4, cur.level + 1);
      r[topic] = { level, due: Date.now() + REVIEW_GAP[level - 1] * DAY };
    } else r[topic] = { level: 0, due: Date.now() + (kind === 'mistakes' ? 0 : DAY) };
    saveLife();
  }
  function reviewDue() {
    const now = Date.now();
    return Object.entries(life.review || {})
      .filter(([, v]) => v && typeof v.due === 'number' && v.due <= now)
      .sort((a, b) => a[1].due - b[1].due)
      .map(([topic, v]) => ({ topic, overdue: Math.floor((now - v.due) / DAY) }));
  }
  function last7() {
    const totals = dayTotals();
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const t = Date.now() - i * DAY;
      const key = dayKey(t);
      out.push({ day: key, label: new Date(t).toLocaleDateString('en-US', { weekday: 'short' }), ms: (totals[key] || { ms: 0 }).ms + (i === 0 ? run.ms : 0), isToday: i === 0 });
    }
    return out;
  }
  const fmtDuration = (ms) => { const m = Math.floor(ms / LMIN); const h = Math.floor(m / 60); return h ? h + 'h ' + (m % 60) + 'm' : m + 'm'; };
  function health() {
    const d = daysSinceStudy();
    const todayMin = todayTotal().ms / LMIN;
    const h = 62 + Math.min(24, todayMin * 0.48) + Math.min(14, streak() * 2) - (d === null ? 10 : Math.min(40, d * 14));
    return Math.max(0, Math.min(100, Math.round(h)));
  }
  const healthLabel = (h) => (h >= 80 ? 'Thriving' : h >= 55 ? 'Good' : h >= 30 ? 'Peckish' : 'Needs care');
  function bumpTopic(topic, kind) {
    const t = (run.topics[topic] = run.topics[topic] || { solved: 0, hints: 0, mistakes: 0 });
    t[kind] += 1;
    scheduleReview(topic, kind);
    saveRun(); paintLife();
  }
  function paintLife() {
    $('.ps-streak-n').textContent = streak();
    $('.ps-bamboo-n').textContent = totalBamboo();
    const h = health();
    $('.ps-health-n').textContent = h;
    const hp = $('.ps-pill.ps-health');
    hp.classList.toggle('ps-mid', h < 55 && h >= 30);
    hp.classList.toggle('ps-low', h < 30);
    hp.title = 'Panda health ' + h + '/100 — ' + healthLabel(h) + '. Daily focus keeps it up.';
    const m = mood();
    corner.classList.toggle('ps-mood-happy', m === 'happy');
    corner.classList.toggle('ps-mood-hungry', m === 'hungry');
    corner.classList.toggle('ps-mood-sleepy', m === 'sleepy');
    zzzEl.hidden = m !== 'sleepy';
    const show = (m === 'hungry' || m === 'sleepy') && !moodDismissed && bubble.hidden && menu.hidden;
    moodBubble.hidden = !show || tourIdx >= 0;
    if (show) $('.ps-moodtext').textContent = m === 'hungry' ? "I'm hungry… study with me? 🎋" : 'zzz… wake me up with a study session 💤';
  }
  function endSession(withRecap) {
    if (run.ms === 0 && run.problems === 0) { run = emptyRun(); saveRun(); return; }
    const now = Date.now();
    life.sessions.push({ id: now, day: dayKey(now), end: now, ms: run.ms, problems: run.problems, topics: run.topics });
    if (life.sessions.length > 400) life.sessions = life.sessions.slice(-400);
    const gained = Math.floor(run.ms / FOCUS_BLOCK) + run.problems;
    run = emptyRun();
    saveLife(); saveRun(); paintLife();
    if (!withRecap) return;
    const today = todayTotal();
    const next = practiceNext();
    recapEl.innerHTML = '<p>Today: ' + fmtDuration(today.ms) + ' focused · ' + today.problems + ' problem' + (today.problems === 1 ? '' : 's') + ' · 🎋 +' + gained + ' bamboo' +
      (next ? ' · Practice next: <button class="ps-chip" style="padding:2px 10px;font-size:12px" data-act="recap-practice" data-value="' + esc(next) + '">' + esc(next) + '</button>' : '') +
      '</p><div class="ps-row"><span class="ps-grip" aria-hidden="true">⠿</span><span class="ps-label">session logged on this device · drag to move</span><button class="ps-close" data-act="recap-close" aria-label="Dismiss recap">✕</button></div>';
    recapEl.hidden = false;
    bubble.hidden = true;
    paintLife();
    if (gained > 0) setTimeout(() => launchFly(gained, recapEl), 400);
  }
  function launchFly(n, fromEl) {
    if (hidden) return;
    const from = fromEl.getBoundingClientRect();
    const to = pandaBtn.getBoundingClientRect();
    const tx = to.left + to.width / 2, ty = to.top + to.height / 2;
    const count = Math.min(n, 6);
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'ps-fly';
      el.textContent = '🎋';
      const sx = from.left + from.width / 2 + (i - count / 2) * 18, sy = from.top + 8;
      el.style.left = sx + 'px'; el.style.top = sy + 'px';
      el.style.setProperty('--dx', (tx - sx) + 'px');
      el.style.setProperty('--dy', (ty - sy) + 'px');
      el.style.animationDelay = (i * 90) + 'ms';
      layer.appendChild(el);
      el.addEventListener('animationend', () => el.remove());
    }
    setTimeout(munch, 900 + count * 90);
  }
  let munchTimer = null;
  function munch() {
    corner.classList.add('ps-munch');
    heartsEl.hidden = false; munchEl.hidden = false;
    clearTimeout(munchTimer);
    munchTimer = setTimeout(() => { corner.classList.remove('ps-munch'); heartsEl.hidden = true; munchEl.hidden = true; }, 1600);
  }
  function setRunning(on) {
    const was = state.timer.running;
    state.timer.running = on;
    if (was && !on) endSession(true);
    if (!was && on) { moodDismissed = false; if (tourIdx >= 0) endTour(); }
    paintTimer(); saveTimer(); paintLife();
  }
  function seedHistory() {
    let seed = 20261204;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
    const names = ['integration by parts', 'related rates', 'limits & continuity', 'chain rule'];
    const sessions = [];
    for (let i = 13; i >= 0; i--) {
      if (i === 9) continue;
      const at = new Date(Date.now() - i * DAY);
      at.setHours(16, 0, 0, 0);
      const end = at.getTime() + Math.floor(rnd() * 6) * 3600000;
      const ms = (30 + Math.floor(rnd() * 100)) * LMIN;
      const problems = 1 + Math.floor(rnd() * 4);
      const topics = {};
      for (let p = 0; p < problems; p++) {
        const name = names[Math.floor(rnd() * names.length)];
        const t = (topics[name] = topics[name] || { solved: 0, hints: 0, mistakes: 0 });
        t.solved += 1;
        if (rnd() < (name === 'related rates' ? 0.7 : 0.3)) t.hints += 1;
        if (rnd() < 0.25) t.mistakes += 1;
      }
      sessions.push({ id: end, day: dayKey(end), end, ms, problems, topics });
    }
    life = {
      sessions,
      review: {
        'related rates': { level: 1, due: Date.now() - 2 * DAY },
        'chain rule': { level: 0, due: Date.now() - DAY }
      }
    };
    saveLife(); paintLife();
    toast('Seeded 2 weeks of history 🎋');
  }
  function skipDay() {
    life.sessions.forEach((s) => { s.end -= DAY; s.day = dayKey(s.end); });
    saveLife(); paintLife();
    toast('Skipped a day — panda notices.');
  }
  function resetLife() {
    life = { sessions: [] }; run = emptyRun();
    saveLife(); saveRun(); paintLife();
    recapEl.hidden = true;
    toast('Panda life reset.');
  }
  function toggleDemo(show) { demoEl.hidden = show === undefined ? !demoEl.hidden : !show; if (!demoEl.hidden) applyDemoPos(); }
  let demoPos = null;
  const demoHead = $('.ps-demo-head');
  function applyDemoPos() {
    if (!demoPos) return;
    const w = demoEl.offsetWidth || 240, h = demoEl.offsetHeight || 190;
    demoPos.x = Math.max(8, Math.min(window.innerWidth - w - 8, demoPos.x));
    demoPos.y = Math.max(8, Math.min(window.innerHeight - h - 8, demoPos.y));
    demoEl.style.left = demoPos.x + 'px';
    demoEl.style.top = demoPos.y + 'px';
    demoEl.style.right = 'auto';
    demoEl.style.bottom = 'auto';
  }
  chrome.storage.local.get({ ps_demo_pos: null }).then((s) => {
    if (s.ps_demo_pos && typeof s.ps_demo_pos.x === 'number') { demoPos = s.ps_demo_pos; applyDemoPos(); }
  });
  window.addEventListener('resize', applyDemoPos);
  let demoDrag = null;
  demoHead.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-act]')) return;
    const r = demoEl.getBoundingClientRect();
    demoDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false };
    try { demoHead.setPointerCapture(e.pointerId); } catch { /* synthetic or released pointer */ }
  });
  demoHead.addEventListener('pointermove', (e) => {
    if (!demoDrag || e.pointerId !== demoDrag.id) return;
    const dx = e.clientX - demoDrag.sx, dy = e.clientY - demoDrag.sy;
    if (!demoDrag.moved && Math.hypot(dx, dy) < 4) return;
    demoDrag.moved = true;
    demoEl.classList.add('ps-dragging');
    demoPos = { x: demoDrag.ox + dx, y: demoDrag.oy + dy };
    applyDemoPos();
  });
  function endDemoDrag(e) {
    if (!demoDrag || e.pointerId !== demoDrag.id) return;
    const moved = demoDrag.moved;
    demoDrag = null;
    demoEl.classList.remove('ps-dragging');
    if (moved) chrome.storage.local.set({ ps_demo_pos: demoPos });
  }
  demoHead.addEventListener('pointerup', endDemoDrag);
  demoHead.addEventListener('pointercancel', endDemoDrag);

  /* ---------- movable session recap ---------- */
  let recapDrag = null;
  recapEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-act]')) return;
    const r = recapEl.getBoundingClientRect();
    recapDrag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false };
    try { recapEl.setPointerCapture(e.pointerId); } catch { /* synthetic or released pointer */ }
  });
  recapEl.addEventListener('pointermove', (e) => {
    if (!recapDrag || e.pointerId !== recapDrag.id) return;
    const dx = e.clientX - recapDrag.sx, dy = e.clientY - recapDrag.sy;
    if (!recapDrag.moved && Math.hypot(dx, dy) < 4) return;
    recapDrag.moved = true;
    recapEl.classList.add('ps-dragging');
    const w = recapEl.offsetWidth, h = recapEl.offsetHeight;
    const x = Math.max(8, Math.min(window.innerWidth - w - 8, recapDrag.ox + dx));
    const y = Math.max(8, Math.min(window.innerHeight - h - 8, recapDrag.oy + dy));
    recapEl.style.left = x + 'px';
    recapEl.style.top = y + 'px';
    recapEl.style.bottom = 'auto';
    recapEl.style.transform = 'none';
  });
  function endRecapDrag(e) {
    if (!recapDrag || e.pointerId !== recapDrag.id) return;
    recapDrag = null;
    recapEl.classList.remove('ps-dragging');
  }
  recapEl.addEventListener('pointerup', endRecapDrag);
  recapEl.addEventListener('pointercancel', endRecapDrag);

  /* ---------- panel rendering ---------- */
  function openPanel(mode) {
    state.mode = mode;
    layer.classList.add('ps-open');
    $('.ps-title').textContent = mode === 'essay' ? 'Writing coach' : mode === 'stats' ? 'My study time' : mode === 'share' ? 'Share my week' : 'Panda tutor';
    $('.ps-sub').textContent = mode === 'essay' ? 'Your ideas, sharpened' : mode === 'stats' ? 'Last 7 days on this device' : mode === 'share' ? 'A postcard of your progress' : 'One step at a time';
    render();
    panel.setAttribute('aria-label', $('.ps-title').textContent);
    syncMenu();
    const f = body.querySelector('button, input, textarea, a[href]');
    (f || $('.ps-close')).focus({ preventScroll: true });
  }
  function closePanel() {
    const wasOpen = layer.classList.contains('ps-open');
    layer.classList.remove('ps-open');
    state.mode = null;
    state.drill = null;
    state.review = false;
    state.keyform = false;
    points = [];
    redraw();
    paintMarks([]);
    if (wasOpen) pandaBtn.focus({ preventScroll: true });
  }
  function syncMenu() { pandaBtn.setAttribute('aria-expanded', String(!menu.hidden)); }
  function setThinking(on) {
    state.thinking = on;
    $('.ps-panda-btn').classList.toggle('ps-thinking', on);
  }

  function render() {
    // Keep whatever the student is typing alive across re-renders (loading -> data).
    const active = root.activeElement;
    const keep = active && active.name === 'q' ? { form: active.closest('form') && active.closest('form').dataset.form, value: active.value, caret: active.selectionStart } : null;
    $('.ps-tag').hidden = !state.demo;
    if (state.mode === 'tutor') renderTutor();
    else if (state.mode === 'essay') renderEssay();
    else if (state.mode === 'stats') renderStats();
    else if (state.mode === 'share') renderShare();
    if (state.keyform) {
      body.insertAdjacentHTML('afterbegin', '<form class="ps-card ps-amber" data-form="key"><p class="ps-label">🔑 Connect your own AI</p><p class="ps-text" style="font-size:12px;margin-top:4px">The key stays in this browser (chrome.storage) and never touches the page. Any OpenAI-compatible endpoint works.</p><div class="ps-row" style="margin-top:8px"><input class="ps-input" type="password" name="q" placeholder="sk-…" aria-label="Your API key"><button class="ps-btn" type="submit">Save</button></div><div class="ps-row" style="margin-top:6px"><button class="ps-btn ps-ghost" type="button" data-act="golive-cancel" style="flex:1">Cancel</button></div></form>');
    }
    if (keep && keep.form) {
      const f = body.querySelector('form[data-form="' + keep.form + '"]');
      const inp = f && f.q;
      if (inp) {
        inp.value = keep.value;
        inp.focus();
        try { inp.setSelectionRange(keep.caret, keep.caret); } catch { /* textarea vs input */ }
      }
    }
  }

  function renderTutor() {
    const t = state.tutor;
    if (!t.crop && !state.drill) {
      body.innerHTML = '<div class="ps-empty">Click the panda → ✏️ Circle a problem, then drag a circle around anything on this page. Panda crops just that region and teaches it back to you.</div>';
      return;
    }
    let html = state.drill && !t.crop
      ? '<div class="ps-card ' + (state.review ? 'ps-sky' : 'ps-amber') + '"><p class="ps-label">' + (state.review ? '🔁 spaced review' : '🎯 weak-spot drill') + '</p><p class="ps-text">Fresh practice on <b>' + esc(state.drill) + '</b> — panda invents a problem at your level, then teaches it. Solved it? Bank the bamboo' + (state.review ? ' and push the next review out.' : '.') + '</p></div>'
      : '<div class="ps-card"><img src="' + t.crop + '" alt="Circled region" style="max-height:120px;width:100%;object-fit:contain;background:#fff;border-radius:10px"><p class="ps-label" style="margin-top:8px">your circle · sent to panda</p></div>';
    if (t.loading && !t.data) html += '<div class="ps-loading"><i></i><i></i><i></i> Panda is reading your circle…</div><div class="ps-skel"></div><div class="ps-skel" style="width:80%"></div>';
    if (t.error && !t.data) html += '<div class="ps-card ps-error"><p class="ps-text">Oops — panda dropped that one. ' + esc(t.error) + '</p><div class="ps-row" style="margin-top:8px"><button class="ps-btn ps-soft" data-act="tutor-retry">↻ Try again</button></div></div>';
    if (t.data) {
      html += '<div class="ps-card ps-green"><p class="ps-label">Is this your problem?</p><div class="ps-math">' + tex(t.data.restated_latex, true) + '</div><span class="ps-chip ps-active" style="cursor:default;margin-top:6px">📚 ' + esc(t.data.topic || 'this problem') + '</span></div>';
      if (!t.question && !state.drill) {
        html += '<div class="ps-card"><p class="ps-text" style="margin-top:0">What are you stuck on?</p><div class="ps-chips" style="margin-top:8px">' +
          ['Where do I start?', 'Explain the method', 'Show me step by step'].map((c) => '<button class="ps-chip" data-act="tutor-chip" data-value="' + esc(c) + '">' + esc(c) + '</button>').join('') +
          '</div><form class="ps-row" data-form="tutor" style="margin-top:8px"><input class="ps-input" name="q" placeholder="Or type your own question…" aria-label="Your question"><button class="ps-btn" type="submit">→</button></form></div>';
      } else {
        if (t.question) html += '<div class="ps-card" style="padding:8px 12px"><p class="ps-text" style="margin:0;font-size:12.5px">🎯 Starting from: ' + esc(t.question) + ' <button class="ps-chip" style="padding:2px 8px;font-size:11px" data-act="tutor-change">change</button></p></div>';
        const steps = t.data.steps || [];
        steps.slice(0, t.revealed).forEach((s, i) => {
          html += '<div class="ps-card"><p class="ps-label"><span class="ps-stepnum">' + (i + 1) + '</span>step ' + (i + 1) + ' of ' + steps.length + '</p><p class="ps-text">' + textMath(s.text) + '</p>' + (s.latex ? '<div class="ps-math">' + tex(s.latex, true) + '</div>' : '') + '</div>';
        });
        if (t.loading) html += '<div class="ps-loading"><i></i><i></i><i></i> Panda is rethinking the steps…</div>';
        if (!t.loading && t.revealed < steps.length) html += '<div class="ps-row"><button class="ps-btn" data-act="tutor-next" style="flex:1">Next step →</button><button class="ps-btn ps-ghost" data-act="tutor-hint" style="flex:1">💡 Hint (counts as practice)</button></div>';
        if (!t.loading && t.revealed >= steps.length && steps.length) {
          html += '<div class="ps-card ps-final"><p class="ps-label">Final answer</p><div class="ps-math" style="background:transparent;font-size:18px;color:#25603A">' + tex(t.data.final_answer_latex || t.data.restated_latex, true) + '</div></div>';
          if (t.data.key_idea) html += '<div class="ps-card ps-amber"><p class="ps-label">💡 Key idea</p><p class="ps-text">' + esc(t.data.key_idea) + '</p></div>';
          html += t.solved
            ? '<div class="ps-card ps-green"><p class="ps-text" style="margin:0">✅ Solved — +1 🎋 banked. Nice work!</p></div>'
            : '<div class="ps-row"><button class="ps-btn" data-act="tutor-solved" style="flex:1">✅ ' + (state.drill ? 'Solved it (+1 🎋)' : 'I solved it (+1 🎋)') + '</button><button class="ps-btn ps-ghost" data-act="tutor-tricky" style="flex:1">' + (state.drill ? '🙈 Needed help' : '🤔 Still tricky') + '</button></div>';
          html += '<div class="ps-row"><button class="ps-btn ps-ghost" data-act="tutor-change" style="flex:1">Ask another way</button><button class="ps-btn ps-ghost" data-act="tutor-retry" style="flex:1">↻ Re-teach</button><button class="ps-btn ps-soft" data-act="tutor-done" style="flex:1">✅ Done</button></div>';
        }
      }
    }
    body.innerHTML = html;
  }

  function renderEssay() {
    const e = state.essay;
    if (!e.selection) {
      body.innerHTML = '<div class="ps-empty">Highlight a sentence or paragraph anywhere on this page and it lands here automatically — then you pick what to work on. Or paste it below. Panda suggests 2–3 stronger versions and explains the writing move behind each. Your ideas stay yours.</div>' +
        '<form class="ps-card" data-form="essay-manual"><p class="ps-label">your sentence</p><textarea class="ps-input ps-area" name="q" rows="4" placeholder="Paste or type the sentence you want coached…" aria-label="Sentence to coach"></textarea><div class="ps-row" style="margin-top:8px"><button class="ps-btn" type="submit">Coach it 🐼</button></div></form>';
      return;
    }
    let html = '<div class="ps-card"><p class="ps-label">your highlight</p><p class="ps-quote">' + esc(e.selection.text) + '</p><div class="ps-row" style="margin-top:8px"><button class="ps-btn ps-ghost" data-act="essay-new" style="flex:1">↺ New text</button><button class="ps-btn ps-soft" data-act="essay-done" style="flex:1">✅ Done</button></div></div>';
    html += '<div class="ps-card"><p class="ps-text" style="margin-top:0">What do you want help with?</p><p class="ps-text" style="margin-top:4px;font-size:12px;color:#5B534A">Pick a move or type your own — panda only coaches after you ask.</p><div class="ps-chips" style="margin-top:8px">' +
      ['Strengthen the analysis', 'Make it clearer', 'Better topic sentence', 'Fix flow/grammar'].map((c) => '<button class="ps-chip' + (e.request === c ? ' ps-active' : '') + '" data-act="essay-chip" data-value="' + esc(c) + '">' + esc(c) + '</button>').join('') +
      '</div><form class="ps-row" data-form="essay" style="margin-top:8px"><input class="ps-input" name="q" placeholder="Or type your own request…" aria-label="Your request"><button class="ps-btn" type="submit">Coach it 🐼</button></form></div>';
    if (e.loading) html += '<div class="ps-loading"><i></i><i></i><i></i> Panda is coaching your sentence…</div><div class="ps-skel"></div>';
    if (e.error) html += '<div class="ps-card ps-error"><p class="ps-text">Oops — panda dropped that one. ' + esc(e.error) + '</p><div class="ps-row" style="margin-top:8px"><button class="ps-btn ps-soft" data-act="essay-retry">↻ Try again</button></div></div>';
    (e.data ? e.data.suggestions : []).forEach((s, i) => {
      const diff = wordDiff(e.selection.text, s.rewrite);
      const marked = diff.out.map((o) => (o.k === 'add' ? '<span class="ps-add">' + esc(o.w) + '</span>' : esc(o.w))).join(' ');
      html += '<div class="ps-card"><p class="ps-label"><span class="ps-stepnum" style="background:#5FA8D3">' + (i + 1) + '</span>suggestion · <span style="color:#3F8F52">green = added</span></p><p class="ps-quote" style="background:rgba(251,247,239,.9)">' + marked + '</p>' +
        (diff.del.length ? '<p class="ps-text" style="font-size:11.5px;margin-top:6px">removed: <span class="ps-del">' + esc(diff.del.join(' ')) + '</span></p>' : '') +
        '<p class="ps-text" style="font-size:12.5px;color:#5B534A">💡 ' + esc(s.why) + '</p><div class="ps-row" style="margin-top:8px"><button class="ps-btn ps-ghost" style="flex:1" data-act="essay-copy" data-index="' + i + '">⧉ Copy</button>' + (e.selection.range ? '<button class="ps-btn ps-ghost" style="flex:1" data-act="essay-replace" data-index="' + i + '">Replace in page</button>' : '') + '<button class="ps-btn ps-soft" style="flex:1" data-act="essay-iterate" data-index="' + i + '">✍️ Iterate</button></div></div>';
    });
    body.innerHTML = html;
  }

  /* ---------- study time stats ---------- */
  function renderStats() {
    const days = last7();
    const today = todayTotal();
    const max = Math.max(...days.map((d) => d.ms), 30 * LMIN);
    const avg = days.reduce((s, d) => s + d.ms, 0) / 7;
    const base = 124, scale = 96 / max, avgY = base - avg * scale;
    let bars = '';
    days.forEach((d, i) => {
      const h = Math.max(d.ms > 0 ? 4 : 0, d.ms * scale);
      const x = 14 + i * 44;
      bars += '<rect x="' + x + '" y="' + (base - h) + '" width="26" height="' + h + '" rx="6" fill="' + (d.isToday ? 'url(#psBarToday)' : 'url(#psBarGrad)') + '"/>';
      if (d.ms > 0) bars += '<text x="' + (x + 13) + '" y="' + (base - h - 5) + '" text-anchor="middle" font-size="9.5" font-weight="800" fill="#5B534A" stroke="#FBF7EF" stroke-width="3" paint-order="stroke">' + Math.round(d.ms / LMIN) + 'm</text>';
      bars += '<text x="' + (x + 13) + '" y="140" text-anchor="middle" font-size="10" font-weight="' + (d.isToday ? 900 : 700) + '" fill="' + (d.isToday ? '#25603A' : '#5B534A') + '">' + (d.isToday ? 'today' : d.label) + '</text>';
    });
    const st = streak();
    const next = practiceNext();
    const due = reviewDue();
    const fz = freezeOffer();
    const h = health();
    const hGrad = h >= 55 ? 'linear-gradient(90deg,#A8E6A1,#7BC67B 60%,#3F8F52)' : h >= 30 ? 'linear-gradient(90deg,#FDF0D8,#F2B23E)' : 'linear-gradient(90deg,#F2A0B5,#E4658A)';
    body.innerHTML =
      '<div><p class="ps-label">📊 focused today</p><p class="ps-big" style="margin-top:4px">' + fmtDuration(today.ms) + '</p><p class="ps-text" style="font-size:12.5px;color:#5B534A;margin-top:4px">' + today.problems + ' problem' + (today.problems === 1 ? '' : 's') + ' solved today</p></div>' +
      '<div class="ps-card ps-green"><p class="ps-label">Panda health</p><div class="ps-row" style="align-items:center;margin-top:6px"><b style="font-size:22px;font-weight:900;color:#25603A;flex:none">❤️ ' + h + '</b><div style="flex:1;height:10px;border-radius:99px;background:rgba(30,27,24,.08);overflow:hidden"><div style="width:' + h + '%;height:100%;border-radius:99px;background:' + hGrad + '"></div></div><span class="ps-label" style="flex:none">' + healthLabel(h) + '</span></div><p class="ps-text" style="font-size:12px;color:#5B534A;margin-top:6px">Daily focus feeds panda. Skipped days bring health down — a session brings it back.</p></div>' +
      '<div class="ps-legend"><svg width="20" height="6" aria-hidden="true"><line x1="0" y1="3" x2="20" y2="3" stroke="#5B534A" stroke-width="1.6" stroke-dasharray="5 4" opacity=".75"/></svg>7-day avg ' + fmtDuration(avg) + '</div>' +
      '<svg viewBox="0 0 320 152" style="width:100%" role="img" aria-label="Focused minutes per day, last 7 days"><defs><linearGradient id="psBarGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#A8E6A1"/><stop offset="100%" stop-color="#7BC67B"/></linearGradient><linearGradient id="psBarToday" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7BC67B"/><stop offset="100%" stop-color="#25603A"/></linearGradient></defs><line x1="8" y1="' + base + '" x2="312" y2="' + base + '" stroke="#D9D3C9" stroke-width="1.5"/><line x1="8" y1="' + avgY + '" x2="312" y2="' + avgY + '" stroke="#5B534A" stroke-width="1.6" stroke-dasharray="6 6" opacity=".75"/>' + bars + '</svg>' +
      '<div class="ps-statgrid"><div class="ps-statcard"><p class="ps-label">Streak</p><b>🔥 ' + st + ' day' + (st === 1 ? '' : 's') + '</b><small>a day counts at 15m+</small></div><div class="ps-statcard ps-green"><p class="ps-label">Bamboo bank</p><b>🎋 ' + totalBamboo() + '</b><small>1 per 25m + 1 per problem</small></div></div>' +
      (due.length ? '<div class="ps-card ps-sky"><p class="ps-label">🔁 Review due</p><p class="ps-text" style="font-size:12.5px;color:#5B534A">Spaced repetition: solve it again today, then in 3, 7 and 14 days so it sticks.</p>' +
        due.slice(0, 3).map((d) => '<button class="ps-btn ps-soft" style="margin-top:8px;width:100%" data-act="review" data-value="' + esc(d.topic) + '">🔁 ' + esc(d.topic) + ' · ' + (d.overdue > 0 ? d.overdue + 'd overdue' : 'due today') + '</button>').join('') +
        (due.length > 3 ? '<p class="ps-text" style="font-size:11.5px;color:#5B534A;margin-top:6px">+' + (due.length - 3) + ' more waiting</p>' : '') + '</div>' : '') +
      (fz ? '<div class="ps-card ps-berry"><p class="ps-label">🧊 Streak at risk</p><p class="ps-text" style="font-size:12.5px;color:#5B534A">Yesterday slipped under 15m. Spend 5 🎋 to freeze that day and keep 🔥 ' + st + ' alive.</p><button class="ps-btn" style="margin-top:8px;width:100%" data-act="freeze">🧊 Freeze yesterday (5 🎋)</button></div>' : '') +
      (next ? '<div class="ps-card ps-amber"><p class="ps-label">Practice next</p><p class="ps-text">' + esc(next) + ' — the skill with the most hints and misses.</p><button class="ps-btn ps-soft" data-act="drill" style="margin-top:8px;width:100%">🎯 Drill it now — panda invents a problem</button></div>' : '<div class="ps-empty">No tricky topics yet. Use 💡 Hint or  Still tricky in the tutor and panda will queue practice here.</div>') +
      (importBackup ? '<div class="ps-card ps-amber"><p class="ps-text" style="font-size:12.5px">Imported data is live on this device.</p><button class="ps-btn ps-ghost" style="margin-top:8px;width:100%" data-act="import-undo">↺ Undo import — restore previous data</button></div>' : '') +
      '<div class="ps-row" style="margin-top:10px"><button class="ps-btn ps-ghost" style="flex:1" data-act="export">⬇️ Export data</button><button class="ps-btn ps-ghost" style="flex:1" data-act="import">⬆️ Import</button><input type="file" accept=".json,application/json" data-file="import" hidden aria-label="Import pandaStudy data JSON"></div>' +
      '<p class="ps-text" style="font-size:11px;color:#5B534A;margin-top:6px">Your history lives only in this browser. Export it to move devices or keep a backup.</p>';
  }

  /* ---------- word-level diff (LCS) for writing suggestions ---------- */
  function wordDiff(a, b) {
    const A = String(a || '').split(/\s+/).filter(Boolean).slice(0, 300);
    const B = String(b || '').split(/\s+/).filter(Boolean).slice(0, 300);
    const n = A.length, m = B.length, W = m + 1;
    const dp = new Int32Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i * W + j] = A[i] === B[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
      }
    }
    const out = [], del = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { out.push({ w: B[j], k: 'same' }); i++; j++; }
      else if (dp[(i + 1) * W + j] >= dp[i * W + j + 1]) { out.push({ w: A[i], k: 'del' }); del.push(A[i]); i++; }
      else { out.push({ w: B[j], k: 'add' }); j++; }
    }
    while (i < n) { del.push(A[i]); i++; }
    while (j < m) { out.push({ w: B[j], k: 'add' }); j++; }
    return { out, del };
  }

  /* ---------- first-run tour ---------- */
  const TOUR = [
    { t: '👋 Meet Panda', x: 'I live on every page. Drag me anywhere — or click me for the menu.' },
    { t: '✏️ Circle a problem', x: 'Pick “Circle a problem” and draw around any math on the page. I teach it back one step at a time.' },
    { t: '📝 Highlight a sentence', x: 'Select text and I coach your writing. You pick the move first — I never rewrite without being asked.' },
    { t: '▶ Feed the streak', x: 'Run the focus timer: 15+ minutes a day keeps 🔥 alive, earns 🎋 and keeps my ❤️ health up.' }
  ];
  let tourIdx = -1;
  const tourEl = $('.ps-tour');
  function paintTour() {
    if (tourIdx < 0 || tourIdx >= TOUR.length || hidden || !menu.hidden) { tourEl.hidden = true; return; }
    const s = TOUR[tourIdx];
    $('.ps-tour-title').textContent = s.t + ' · ' + (tourIdx + 1) + '/' + TOUR.length;
    $('.ps-tour-text').textContent = s.x;
    $('.ps-tourdots').innerHTML = TOUR.map((_, i) => '<i class="' + (i === tourIdx ? 'ps-on' : '') + '"></i>').join('');
    $('[data-act="tour-next"]').textContent = tourIdx === TOUR.length - 1 ? 'Start studying 🐼' : 'Next →';
    tourEl.hidden = false;
    const r = corner.getBoundingClientRect();
    const x = Math.max(8, Math.min(window.innerWidth - 260, r.left));
    let y = r.bottom + 10;
    if (y + 200 > window.innerHeight) y = Math.max(8, r.top - 210);
    tourEl.style.left = x + 'px';
    tourEl.style.top = y + 'px';
  }
  function endTour() {
    tourIdx = -1;
    tourEl.hidden = true;
    chrome.storage.local.set({ ps_tour_done: true });
    paintLife();
  }
  chrome.storage.local.get({ ps_tour_done: false }).then((s) => {
    if (!s.ps_tour_done) { tourIdx = 0; setTimeout(paintTour, 1200); }
  });
  window.addEventListener('resize', paintTour);

  /* ---------- share card ---------- */
  function makeShareCard() {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    const g = c.getContext('2d');
    const font = (w, s) => { g.font = w + ' ' + s + 'px Nunito, system-ui, sans-serif'; };
    g.fillStyle = '#FBF7EF'; g.fillRect(0, 0, 1080, 1350);
    const band = g.createLinearGradient(0, 0, 1080, 320);
    band.addColorStop(0, '#A8E6A1'); band.addColorStop(0.55, '#7BC67B'); band.addColorStop(1, '#25603A');
    g.fillStyle = band; g.fillRect(0, 0, 1080, 300);
    g.fillStyle = 'rgba(255,255,255,.14)';
    for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 137) % 1080, (i * 89) % 300, 26 + (i % 4) * 14, 0, 7); g.fill(); }
    // panda face
    g.fillStyle = '#221F1D';
    g.beginPath(); g.arc(120, 105, 42, 0, 7); g.fill();
    g.beginPath(); g.arc(232, 105, 42, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(176, 160, 78, 0, 7); g.fill();
    g.fillStyle = '#221F1D';
    g.beginPath(); g.ellipse(146, 152, 20, 26, -0.3, 0, 7); g.fill();
    g.beginPath(); g.ellipse(208, 152, 20, 26, 0.3, 0, 7); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(150, 148, 7, 0, 7); g.fill();
    g.beginPath(); g.arc(204, 148, 7, 0, 7); g.fill();
    g.fillStyle = '#221F1D'; g.beginPath(); g.ellipse(176, 186, 10, 7, 0, 0, 7); g.fill();
    font(900, 62); g.fillStyle = '#25603A'; g.fillText('pandaStudy', 300, 150);
    font(800, 30); g.fillStyle = '#3F8F52';
    const days = last7();
    g.fillText('my study week · ' + days[0].label + ' → today', 300, 200);
    const card = (x, y, w, h, fill, stroke) => { g.beginPath(); g.roundRect(x, y, w, h, 28); g.fillStyle = fill; g.fill(); g.lineWidth = 3; g.strokeStyle = stroke; g.stroke(); };
    const st = streak(), bb = totalBamboo(), h = health();
    card(60, 350, 300, 190, '#FDF0D8', 'rgba(242,178,62,.55)');
    card(390, 350, 300, 190, '#E7F5E4', 'rgba(123,198,123,.55)');
    card(720, 350, 300, 190, h >= 55 ? '#E7F5E4' : h >= 30 ? '#FDF0D8' : '#FCE7EE', h >= 55 ? 'rgba(123,198,123,.55)' : h >= 30 ? 'rgba(242,178,62,.55)' : 'rgba(228,101,138,.5)');
    font(800, 26); g.fillStyle = '#5B534A';
    g.fillText('STREAK', 90, 400); g.fillText('BAMBOO BANK', 420, 400); g.fillText('PANDA HEALTH', 750, 400);
    font(900, 64); g.fillStyle = '#1E1B18';
    g.fillText('🔥 ' + st, 90, 480); g.fillText('🎋 ' + bb, 420, 480); g.fillText('❤️ ' + h, 750, 480);
    font(800, 24); g.fillStyle = '#5B534A';
    g.fillText(st === 1 ? 'day in a row' : 'days in a row', 90, 515);
    g.fillText('25m → 1 · solved → 1', 420, 515);
    g.fillText(healthLabel(h), 750, 515);
    // chart
    const base = 1020, scale = 300 / Math.max(...days.map((d) => d.ms), 30 * LMIN);
    const avg = days.reduce((s, d) => s + d.ms, 0) / 7;
    g.strokeStyle = '#D9D3C9'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(70, base); g.lineTo(1010, base); g.stroke();
    g.strokeStyle = '#5B534A'; g.setLineDash([12, 10]); g.lineWidth = 3;
    g.beginPath(); g.moveTo(70, base - avg * scale); g.lineTo(1010, base - avg * scale); g.stroke(); g.setLineDash([]);
    days.forEach((d, i) => {
      const bh = Math.max(d.ms > 0 ? 10 : 0, d.ms * scale);
      const x = 90 + i * 134;
      const bg = g.createLinearGradient(0, base - bh, 0, base);
      if (d.isToday) { bg.addColorStop(0, '#7BC67B'); bg.addColorStop(1, '#25603A'); }
      else { bg.addColorStop(0, '#A8E6A1'); bg.addColorStop(1, '#7BC67B'); }
      g.beginPath(); g.roundRect(x, base - bh, 84, bh, 16); g.fillStyle = bg; g.fill();
      font(800, 26); g.fillStyle = '#5B534A'; g.textAlign = 'center';
      if (d.ms > 0) g.fillText(Math.round(d.ms / LMIN) + 'm', x + 42, base - bh - 14);
      font(d.isToday ? 900 : 700, 28); g.fillStyle = d.isToday ? '#25603A' : '#5B534A';
      g.fillText(d.isToday ? 'today' : d.label, x + 42, base + 44);
      g.textAlign = 'left';
    });
    font(800, 26); g.fillStyle = '#5B534A';
    g.fillText('7-day avg ' + fmtDuration(avg), 70, 640);
    card(60, 1130, 960, 130, '#fff', 'rgba(123,198,123,.5)');
    font(900, 34); g.fillStyle = '#25603A';
    g.fillText('circle · highlight · focus — grown on every page', 96, 1185);
    font(800, 26); g.fillStyle = '#5B534A';
    g.fillText('pandaStudy · your panda study buddy for Chrome', 96, 1230);
    return c.toDataURL('image/png');
  }
  function renderShare() {
    body.innerHTML = '<img class="ps-shareimg" src="' + state.share + '" alt="Your pandaStudy week share card">' +
      '<div class="ps-row"><a class="ps-btn" style="flex:1" href="' + state.share + '" download="pandastudy-my-week.png">⬇️ Save PNG</a><button class="ps-btn ps-ghost" style="flex:1" data-act="share-copy">⧉ Copy stats</button></div>' +
      '<button class="ps-btn ps-soft" data-act="close">✅ Done</button>';
  }

  /* ---------- tutor flow ---------- */
  async function runTutor(question) {
    const t = state.tutor;
    t.loading = true; t.error = null;
    if (question) t.question = question;
    if (tourIdx >= 0) endTour();
    setThinking(true); render();
    const res = await send({ type: 'tutor', image: t.crop || undefined, question: question || undefined, topic: state.drill || practiceTopic || undefined, drill: state.drill || undefined });
    practiceTopic = null;
    setThinking(false); t.loading = false;
    if (res.ok) { t.data = res.data; state.demo = !!res.demo; t.revealed = question || state.drill ? 1 : 0; t.solved = false; t.tricky = false; }
    else { t.error = res.error; }
    render();
  }

  /* ---------- essay flow ---------- */
  async function runEssay(request) {
    const e = state.essay;
    if (!e.selection) return;
    e.loading = true; e.error = null; e.request = request;
    if (tourIdx >= 0) endTour();
    setThinking(true); render();
    const res = await send({ type: 'essay', selection: e.selection.text, context: e.selection.context, request });
    setThinking(false); e.loading = false;
    if (res.ok) { e.data = res.data; state.demo = !!res.demo; }
    else e.error = res.error;
    render();
  }

  function paintMarks(rects) {
    marks.innerHTML = rects.map((r) => '<i style="left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px"></i>').join('');
  }

  function captureSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const text = sel.toString().trim();
    if (text.length < 4) return;
    const range = sel.getRangeAt(0);
    const sig = text.length + '|' + range.startOffset + '|' + range.endOffset + '|' + String(range.startContainer.textContent || '').length;
    if (state.essay.selection && state.essay.selection.sig === sig) return;
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 2 && r.height > 2);
    let context = text;
    let node = range.commonAncestorContainer;
    if (node.nodeType === 3) node = node.parentElement;
    const block = node && node.closest ? node.closest('p,div,li,td,section,article') : null;
    if (block && block.textContent) context = block.textContent.trim().slice(0, 4000);
    state.essay.selection = { text: text.slice(0, 6000), context, range: range.cloneRange(), sig };
    state.essay.data = null; state.essay.error = null; state.essay.request = null;
    paintMarks(rects);
    openPanel('essay');
  }
  let skipMouseupUntil = 0;
  // Capture phase: pages that stopPropagation on mouseup/keyup must not swallow highlights.
  document.addEventListener('mouseup', (e) => {
    if (Date.now() < skipMouseupUntil) return;
    if (host.contains(e.target)) return;
    setTimeout(captureSelection, 10);
  }, true);
  document.addEventListener('keyup', (e) => { if (e.shiftKey || e.key === 'Shift') setTimeout(captureSelection, 10); }, true);
  // Fallback for pages that eat mouse events entirely (editors, canvas apps):
  // a settled non-collapsed selection outside our own UI is a highlight.
  let selTimer = null, pointerIsDown = false;
  document.addEventListener('pointerdown', () => { pointerIsDown = true; }, true);
  document.addEventListener('pointerup', () => { pointerIsDown = false; }, true);
  document.addEventListener('pointercancel', () => { pointerIsDown = false; }, true);
  document.addEventListener('selectionchange', () => {
    clearTimeout(selTimer);
    selTimer = setTimeout(() => {
      if (pointerIsDown) return;
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      let node = sel.anchorNode;
      if (node && node.nodeType === 3) node = node.parentElement;
      if (node && host.contains(node)) return;
      captureSelection();
    }, 450);
  });

  /* ---------- circling ---------- */
  const ctx = canvas.getContext('2d');
  let points = [];
  let drawing = false;
  function sizeCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }
  function redraw() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (points.length < 2) return;
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(123,198,123,.95)'; ctx.shadowBlur = 14;
    ctx.strokeStyle = '#7BC67B'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }
  window.addEventListener('resize', sizeCanvas);
  sizeCanvas();

  const PEN_CURSOR = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'30\' height=\'30\' viewBox=\'0 0 30 30\'%3E%3Cpath d=\'M4 26l2.2-6.4L20.6 5.2a2.6 2.6 0 013.7 0l.5.5a2.6 2.6 0 010 3.7L10.4 23.8 4 26z\' fill=\'%237BC67B\' stroke=\'%2325603A\' stroke-width=\'1.6\' stroke-linejoin=\'round\'/%3E%3C/svg%3E") 3 27, crosshair';
  function startCircling() {
    state.circling = true;
    points = [];
    layer.classList.add('ps-circling');
    document.documentElement.style.cursor = PEN_CURSOR;
    hint.hidden = false;
    redraw();
  }
  function stopCircling() {
    state.circling = false;
    drawing = false;
    layer.classList.remove('ps-circling');
    document.documentElement.style.cursor = '';
    points = []; redraw();
    hint.hidden = true;
  }
  // While circling, the canvas is a real layer on top of the page: it takes the
  // pen/mouse/touch so nothing reaches the student's notes (no text selection,
  // no ink, no clicks). Outside circle mode it is click-through again.
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  function clearStroke() { points = []; redraw(); }
  function flashScan(x, y, w, h) {
    const el = document.createElement('div');
    el.className = 'ps-scan';
    el.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 600);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!state.circling) return;
    e.preventDefault(); e.stopPropagation();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    drawing = true;
    points = [{ x: e.clientX, y: e.clientY }];
    redraw();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs.length ? evs : [e]) points.push({ x: ev.clientX, y: ev.clientY });
    redraw();
  });
  canvas.addEventListener('pointerup', async (e) => {
    if (!drawing) return;
    e.preventDefault();
    drawing = false;
    const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    // Any loop, box, or even a rough diagonal swipe counts: we use its bounding box.
    if (points.length < 3 || Math.max(w, h) < 24) {
      clearStroke();
      toast('Draw a loop around the problem.');
      return; // stay in circle mode so they can just try again
    }
    stopCircling();
    const pad = 14;
    const x = Math.max(0, Math.min(...xs) - pad), y = Math.max(0, Math.min(...ys) - pad);
    const cw = Math.min(window.innerWidth - x, Math.max(w, 40) + pad * 2);
    const ch = Math.min(window.innerHeight - y, Math.max(h, 40) + pad * 2);
    // Erase the student's stroke BEFORE the screenshot so it never lands in the crop
    // and never lingers over their notes.
    clearStroke();
    await nextFrame(); await nextFrame();
    setThinking(true);
    const shot = await send({ type: 'capture' });
    flashScan(x, y, cw, ch);
    if (!shot.ok) { setThinking(false); toast('Panda could not capture this tab: ' + shot.error); return; }
    const img = new Image();
    img.onload = () => {
      const scale = img.naturalWidth / window.innerWidth;
      const out = document.createElement('canvas');
      const os = Math.min(1, 1400 / Math.max(cw * scale, ch * scale));
      out.width = Math.round(cw * scale * os); out.height = Math.round(ch * scale * os);
      const c2 = out.getContext('2d');
      c2.fillStyle = '#fff'; c2.fillRect(0, 0, out.width, out.height);
      c2.drawImage(img, x * scale, y * scale, cw * scale, ch * scale, 0, 0, out.width, out.height);
      state.tutor = { data: null, revealed: 0, question: null, loading: false, error: null, crop: out.toDataURL('image/jpeg', 0.92) };
      openPanel('tutor');
      runTutor();
    };
    img.onerror = () => { setThinking(false); toast('Panda could not read the screenshot.'); };
    img.src = shot.dataUrl;
  });
  canvas.addEventListener('pointercancel', () => { drawing = false; clearStroke(); });

  /* ---------- events ---------- */
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'menu') { if (suppressClick) { suppressClick = false; return; } menu.hidden = !menu.hidden; bubble.hidden = true; paintLife(); paintTour(); syncMenu(); }
    else if (act === 'circle') { menu.hidden = true; startCircling(); }
    else if (act === 'improve') { menu.hidden = true; openPanel('essay'); if (!state.essay.selection) toast('Highlight a sentence on the page — or paste one in the panel.'); }
    else if (act === 'stats') { menu.hidden = true; openPanel('stats'); }
    else if (act === 'drill') {
      menu.hidden = true;
      const topic = practiceNext();
      if (!topic) { toast('No weak spots yet — 💡 Hint or 🤔 Still tricky in the tutor queues one.'); return; }
      state.drill = topic;
      state.review = false;
      state.tutor = { data: null, revealed: 0, question: null, loading: false, error: null, crop: null };
      openPanel('tutor');
      runTutor();
    }
    else if (act === 'review') {
      state.drill = btn.dataset.value;
      state.review = true;
      state.tutor = { data: null, revealed: 0, question: null, loading: false, error: null, crop: null };
      openPanel('tutor');
      runTutor();
      toast('🔁 Reviewing ' + state.drill + ' — solve it to push the next review out.');
    }
    else if (act === 'freeze') {
      const y = freezeOffer();
      if (!y) { toast('Nothing to freeze right now.'); return; }
      life.freezes = [...(life.freezes || []), y];
      life.spent = (life.spent || 0) + 5;
      saveLife(); paintLife(); render();
      toast('🧊 Froze ' + y + ' — streak kept, 5 🎋 spent.');
    }
    else if (act === 'export') {
      const payload = JSON.stringify({ app: 'pandastudy', version: 1, exported: Date.now(), life }, null, 2);
      const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url; a.download = 'pandastudy-data.json';
      document.documentElement.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('⬇️ Exported pandastudy-data.json — keep it safe.');
    }
    else if (act === 'import') { const inp = body.querySelector('input[data-file="import"]'); if (inp) inp.click(); }
    else if (act === 'import-undo') {
      if (!importBackup) return;
      life = importBackup; importBackup = null;
      chrome.storage.local.remove('ps_life_backup');
      saveLife(); paintLife(); render();
      toast('↺ Previous data restored.');
    }
    else if (act === 'share') { menu.hidden = true; state.share = makeShareCard(); openPanel('share'); }
    else if (act === 'share-copy') {
      const days = last7();
      const txt = 'My pandaStudy week: 🔥 ' + streak() + ' day streak · 🎋 ' + totalBamboo() + ' bamboo · ❤️ ' + health() + '/100 health · ' + fmtDuration(days.reduce((s, d) => s + d.ms, 0)) + ' focused in 7 days.';
      try { await navigator.clipboard.writeText(txt); toast('Week stats copied — paste anywhere.'); }
      catch { toast('Copy blocked by the page.'); }
    }
    else if (act === 'golive') { state.keyform = true; render(); }
    else if (act === 'golive-cancel') { state.keyform = false; render(); }
    else if (act === 'tour-next') { tourIdx += 1; if (tourIdx >= TOUR.length) endTour(); else paintTour(); }
    else if (act === 'tour-skip') { endTour(); }
    else if (act === 'done-session') {
      menu.hidden = true;
      if (state.timer.running) setRunning(false);
      else if (run.ms > 0 || run.problems > 0) endSession(true);
      else toast('No session yet — start the timer and panda will bank it 🎋');
    }
    else if (act === 'site') { menu.hidden = true; send({ type: 'open-site' }); }
    else if (act === 'hide') { menu.hidden = true; hidden = true; chrome.storage.local.set({ ps_hidden: true }); applyHidden(); toast('Panda hidden — the 🐼 tab at the bottom brings it back.'); }
    else if (act === 'show') { hidden = false; chrome.storage.local.set({ ps_hidden: false }); applyHidden(); }
    else if (act === 'close') { closePanel(); }
    else if (act === 'timer') { if (suppressTimerClick) { suppressTimerClick = false; return; } setRunning(!state.timer.running); }
    else if (act === 'timer-reset') { endSession(false); state.timer = { elapsed: 0, running: false, milestone: 0 }; bubble.hidden = true; paintTimer(); saveTimer(); paintLife(); }
    else if (act === 'stretch') { setRunning(false); bubble.hidden = true; paintLife(); toast('Break time. Roll your shoulders, look 20 feet away for 20 seconds. 🎋'); }
    else if (act === 'keep-going') { bubble.hidden = true; paintLife(); }
    else if (act === 'mood-study') { moodDismissed = false; moodBubble.hidden = true; setRunning(true); }
    else if (act === 'mood-dismiss') { moodDismissed = true; moodBubble.hidden = true; }
    else if (act === 'recap-close') { recapEl.hidden = true; }
    else if (act === 'recap-practice') { practiceTopic = btn.dataset.value; recapEl.hidden = true; startCircling(); toast('Circle a problem to practice: ' + practiceTopic); }
    else if (act === 'demo-close') { demoEl.hidden = true; }
    else if (act === 'demo-seed') { seedHistory(); }
    else if (act === 'demo-skip') { skipDay(); }
    else if (act === 'demo-reset') { resetLife(); }
    else if (act === 'tutor-chip') { state.tutor.question = btn.dataset.value; state.tutor.revealed = 1; render(); }
    else if (act === 'tutor-change') { state.tutor.question = null; state.tutor.revealed = 0; render(); }
    else if (act === 'tutor-next') { state.tutor.revealed += 1; render(); }
    else if (act === 'tutor-hint') { bumpTopic(state.tutor.data.topic || 'this problem', 'hints'); state.tutor.revealed += 1; render(); }
    else if (act === 'tutor-solved') {
      const topic = state.drill || state.tutor.data.topic || 'this problem';
      bumpTopic(topic, 'solved');
      run.problems += 1; saveRun();
      state.tutor.solved = true; render(); paintLife();
      launchFly(1, btn);
      toast('🎋 +1 bamboo — solved!');
    }
    else if (act === 'tutor-tricky') {
      const topic = state.drill || state.tutor.data.topic || 'this problem';
      bumpTopic(topic, 'mistakes');
      state.tutor.tricky = true; render();
      toast('Logged — panda will queue ' + topic + ' for practice.');
    }
    else if (act === 'tutor-retry') { runTutor(state.tutor.question || undefined); }
    else if (act === 'tutor-done') { closePanel(); }
    else if (act === 'essay-new') {
      state.essay = { data: null, request: null, loading: false, error: null, selection: null };
      paintMarks([]);
      render();
    }
    else if (act === 'essay-done') {
      state.essay = { data: null, request: null, loading: false, error: null, selection: null };
      closePanel();
    }
    else if (act === 'essay-chip') { runEssay(btn.dataset.value); }
    else if (act === 'essay-retry') { runEssay(state.essay.request || 'Make it clearer'); }
    else if (act === 'essay-iterate') {
      const s = state.essay.data.suggestions[Number(btn.dataset.index)];
      bumpTopic('writing', 'solved');
      state.essay.selection = { text: s.rewrite, context: state.essay.selection.context, range: null, sig: 'iter|' + s.rewrite.length };
      state.essay.data = null; state.essay.error = null; state.essay.request = null;
      paintMarks([]);
      render();
      toast('Rewrite loaded as your new text — pick the next move.');
    }
    else if (act === 'essay-copy') {
      const s = state.essay.data.suggestions[Number(btn.dataset.index)];
      try { await navigator.clipboard.writeText(s.rewrite); toast('Copied to clipboard.'); }
      catch { toast('Copy blocked by the page — select the text manually.'); }
    }
    else if (act === 'essay-replace') {
      const s = state.essay.data.suggestions[Number(btn.dataset.index)];
      const sel = window.getSelection();
      let ok = false;
      try {
        sel.removeAllRanges();
        sel.addRange(state.essay.selection.range);
        ok = document.execCommand('insertText', false, s.rewrite);
      } catch { ok = false; }
      if (ok) { paintMarks([]); state.essay.selection = null; state.essay.data = null; render(); toast('Replaced in the page.'); }
      else {
        try { await navigator.clipboard.writeText(s.rewrite); toast('This page blocks direct edits — copied instead, paste to replace.'); }
        catch { toast('This page blocks direct edits — copy the suggestion manually.'); }
      }
    }
  });
  root.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const q = form.q.value.trim();
    if (!q) return;
    form.q.value = '';
    if (form.dataset.form === 'tutor') runTutor(q);
    else if (form.dataset.form === 'key') {
      chrome.storage.local.set({ demo: false, apiKey: q });
      state.demo = false;
      state.keyform = false;
      render();
      toast('Live mode on — panda now uses your key.');
      if (state.mode === 'tutor' && state.tutor.error) runTutor(state.tutor.question || undefined);
      else if (state.mode === 'essay' && state.essay.error) runEssay(state.essay.request || 'Make it clearer');
    }
    else if (form.dataset.form === 'essay-manual') {
      state.essay.selection = { text: q.slice(0, 6000), context: q.slice(0, 4000), range: null, sig: 'manual|' + q.length };
      state.essay.data = null; state.essay.error = null; state.essay.request = null;
      render();
    }
    else runEssay(q);
  });
  root.addEventListener('change', async (e) => {
    const inp = e.target.closest && e.target.closest('input[data-file="import"]');
    if (!inp || !inp.files || !inp.files[0]) return;
    try {
      const parsed = JSON.parse(await inp.files[0].text());
      const src = parsed && parsed.life ? parsed.life : parsed;
      if (!src || !Array.isArray(src.sessions)) throw new Error('shape');
      const sessions = src.sessions.filter((s) => s && typeof s.ms === 'number' && typeof s.day === 'string');
      if (!sessions.length) throw new Error('empty');
      importBackup = life;
      chrome.storage.local.set({ ps_life_backup: life });
      life = { sessions, review: src.review || {}, freezes: src.freezes || [], spent: src.spent || 0 };
      saveLife(); paintLife(); render();
      toast('Imported ' + sessions.length + ' sessions — ↺ Undo below.');
    } catch { toast('That file is not pandaStudy data.'); }
    inp.value = '';
  });
  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !layer.classList.contains('ps-open')) return;
    const f = [...panel.querySelectorAll('button, input, textarea, a[href]')].filter((el) => !el.hidden && el.getClientRects().length);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && root.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && root.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { menu.hidden = true; stopCircling(); closePanel(); demoEl.hidden = true; }
    if (e.key === 'd' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const t = e.composedPath()[0];
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      toggleDemo();
    }
  });
  let holdTimer = null, suppressTimerClick = false;
  const timerPill = $('.ps-pill[data-act="timer"]');
  timerPill.addEventListener('pointerdown', () => {
    suppressTimerClick = false;
    timerPill.classList.add('ps-held');
    holdTimer = setTimeout(() => { suppressTimerClick = true; toggleDemo(true); }, 3000);
  });
  const clearHold = () => { clearTimeout(holdTimer); timerPill.classList.remove('ps-held'); };
  timerPill.addEventListener('pointerup', clearHold);
  timerPill.addEventListener('pointerleave', clearHold);
  timerPill.addEventListener('pointercancel', clearHold);
  document.addEventListener('scroll', () => { if (state.essay.selection) paintMarks([]); }, true);

  // On the pandaStudy site, a judge pass (from a #pass= link, or one the site already saved)
  // also switches the extension to real AI, so judges don't have to type it into the popup.
  // Only that site can do this, and a user's own API key is never changed.
  (async () => {
    if (location.hostname !== 'jsetza.github.io' || !location.pathname.startsWith('/pandaStudy')) return;
    let pass = (location.hash.match(/[#&]pass=([A-Za-z0-9-]{4,64})/) || [])[1] || '';
    if (!pass) {
      try { pass = String(JSON.parse(localStorage.getItem('pandastudy_app_cfg') || '{}').pass || ''); } catch (e) { pass = ''; }
    }
    if (!/^[A-Za-z0-9-]{4,64}$/.test(pass)) return;
    const cur = await chrome.storage.local.get({ pass: '', demo: true, apiKey: '' });
    if (cur.apiKey || (cur.pass === pass && cur.demo === false)) return;
    await chrome.storage.local.set({ pass, demo: false });
    state.demo = false;
    toast('🎟️ Judge pass saved in the extension: real AI is on. Click the panda and circle a problem!');
  })().catch(() => {});
})();