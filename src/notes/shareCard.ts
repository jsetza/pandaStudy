import * as L from '../app/life'
import { shareFile, type ShareOutcome } from './shareFile'

// A 1080×1080 postcard of today's progress, drawn on canvas so it works offline.
export async function shareToday(life: L.Life, liveMs = 0, liveProblems = 0): Promise<{ file: File; result: ShareOutcome }> {
  const today = L.todayTotal(life, liveMs, liveProblems)
  const streak = L.streak(life, liveMs)
  const bamboo = L.totalBamboo(life, liveMs, liveProblems)
  const health = L.health(life, liveMs)
  const c = document.createElement('canvas')
  c.width = 1080
  c.height = 1080
  const g = c.getContext('2d')!

  const bg = g.createLinearGradient(0, 0, 1080, 1080)
  bg.addColorStop(0, '#F6F1E7')
  bg.addColorStop(1, '#E7F5E4')
  g.fillStyle = bg
  g.fillRect(0, 0, 1080, 1080)

  const band = g.createLinearGradient(0, 0, 1080, 0)
  band.addColorStop(0, '#7BC67B')
  band.addColorStop(0.6, '#3F8F52')
  band.addColorStop(1, '#25603A')
  g.fillStyle = band
  g.fillRect(0, 0, 1080, 250)

  // panda face (same geometry as the logo)
  g.save()
  g.translate(90, 45)
  g.scale(1.6, 1.6)
  g.fillStyle = '#221f1d'
  g.beginPath(); g.arc(26, 24, 15, 0, 7); g.fill()
  g.beginPath(); g.arc(74, 24, 15, 0, 7); g.fill()
  g.fillStyle = '#fff'
  g.beginPath(); g.arc(50, 54, 38, 0, 7); g.fill()
  g.lineWidth = 3; g.strokeStyle = '#221f1d'; g.stroke()
  g.fillStyle = '#221f1d'
  g.beginPath(); g.ellipse(35, 48, 11, 13, -0.31, 0, 7); g.fill()
  g.beginPath(); g.ellipse(65, 48, 11, 13, 0.31, 0, 7); g.fill()
  g.fillStyle = '#fff'
  g.beginPath(); g.arc(36, 46, 4, 0, 7); g.fill()
  g.beginPath(); g.arc(64, 46, 4, 0, 7); g.fill()
  g.fillStyle = '#221f1d'
  g.beginPath(); g.ellipse(50, 66, 6, 4.5, 0, 0, 7); g.fill()
  g.lineWidth = 2.6; g.lineCap = 'round'
  g.beginPath(); g.moveTo(50, 70); g.lineTo(50, 73); g.stroke()
  g.beginPath(); g.moveTo(50, 73); g.quadraticCurveTo(45, 78, 41, 74); g.stroke()
  g.beginPath(); g.moveTo(50, 73); g.quadraticCurveTo(55, 78, 59, 74); g.stroke()
  g.restore()

  g.fillStyle = '#FFFFFF'
  g.font = '800 58px Nunito, ui-rounded, system-ui, sans-serif'
  g.fillText('pandaStudy Notes', 280, 110)
  g.font = '700 34px Nunito, ui-rounded, system-ui, sans-serif'
  g.fillStyle = 'rgba(255,255,255,.85)'
  g.fillText(new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }), 282, 165)

  g.fillStyle = '#25603A'
  g.font = '800 44px Nunito, ui-rounded, system-ui, sans-serif'
  g.fillText('Today I showed up. 🎋', 80, 340)

  const stats: [string, string, string][] = [
    [L.fmtDuration(today.ms), 'focused today', '#3F8F52'],
    [String(today.problems), today.problems === 1 ? 'problem solved' : 'problems solved', '#2F5FD0'],
    [`${streak} day${streak === 1 ? '' : 's'}`, 'streak 🔥', '#D9822B'],
    [String(bamboo), 'bamboo banked 🎋', '#25603A'],
  ]
  stats.forEach(([big, small, color], i) => {
    const x = 80 + (i % 2) * 480
    const y = 400 + Math.floor(i / 2) * 240
    g.fillStyle = '#FFFFFF'
    roundRect(g, x, y, 440, 200, 36)
    g.fill()
    g.strokeStyle = 'rgba(123,198,123,.5)'
    g.lineWidth = 3
    roundRect(g, x, y, 440, 200, 36)
    g.stroke()
    g.fillStyle = color
    g.font = '800 74px Nunito, ui-rounded, system-ui, sans-serif'
    g.fillText(big, x + 36, y + 100)
    g.fillStyle = '#5B534A'
    g.font = '700 32px Nunito, ui-rounded, system-ui, sans-serif'
    g.fillText(small, x + 38, y + 156)
  })

  // health bar
  g.fillStyle = '#FFFFFF'
  roundRect(g, 80, 880, 920, 90, 30)
  g.fill()
  g.fillStyle = '#5B534A'
  g.font = '800 32px Nunito, ui-rounded, system-ui, sans-serif'
  g.fillText(`Panda health ❤️ ${health}/100 · ${L.healthLabel(health)}`, 110, 937)
  const hw = 300 * (health / 100)
  g.fillStyle = '#EEE9DF'
  roundRect(g, 660, 908, 300, 30, 15)
  g.fill()
  g.fillStyle = health >= 55 ? '#7BC67B' : health >= 30 ? '#F2B23E' : '#E4658A'
  if (hw > 4) { roundRect(g, 660, 908, hw, 30, 15); g.fill() }

  g.fillStyle = '#5B534A'
  g.font = '700 28px Nunito, ui-rounded, system-ui, sans-serif'
  g.fillText('jsetza.github.io/pandaStudy/notes', 80, 1030)

  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'))
  const file = new File([blob], `pandastudy-${L.dayKey(Date.now())}.png`, { type: 'image/png' })
  return { file, result: await shareFile(file) }
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}