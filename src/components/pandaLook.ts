import { useEffect, useState } from 'react'

// How the student's own panda looks and moves. Saved on this device and shared by
// pandaStudy Notes and the pandaStudy app (same site, same localStorage).

export type Eyes = 'round' | 'sparkle' | 'sleepy' | 'wink' | 'happy' | 'big'
export type Mouth = 'smile' | 'grin' | 'cat' | 'open' | 'tongue' | 'calm'
export type Motion = 'bob' | 'bounce' | 'sway' | 'float' | 'dance' | 'still'
export type Accessory = 'bamboo' | 'none' | 'bow' | 'glasses' | 'cap' | 'headphones' | 'crown'

export type Look = {
  name: string
  showName: boolean
  fur: string
  patch: string
  blush: string
  accent: string
  eyes: Eyes
  mouth: Mouth
  blink: boolean
  motion: Motion
  accessory: Accessory
}

export const DEFAULT_LOOK: Look = {
  name: 'Bao',
  showName: true,
  fur: '#FFFFFF',
  patch: '#221F1D',
  blush: '#F2A0B5',
  accent: '#3F8F52',
  eyes: 'round',
  mouth: 'smile',
  blink: true,
  motion: 'bob',
  accessory: 'bamboo',
}

export const PRESETS: { label: string; look: Partial<Look> }[] = [
  { label: 'Classic', look: { fur: '#FFFFFF', patch: '#221F1D', blush: '#F2A0B5', accent: '#3F8F52' } },
  { label: 'Cocoa', look: { fur: '#F4E6D4', patch: '#6B4630', blush: '#F0A08C', accent: '#C7782E' } },
  { label: 'Ember', look: { fur: '#FFF1E6', patch: '#C4532A', blush: '#F28C6B', accent: '#E0902E' } },
  { label: 'Mint', look: { fur: '#F1FBF4', patch: '#2E7D5B', blush: '#9BE3B8', accent: '#3FB37A' } },
  { label: 'Midnight', look: { fur: '#E9ECF7', patch: '#2B3270', blush: '#A9B4F5', accent: '#5B6BE0' } },
  { label: 'Sakura', look: { fur: '#FFF5F8', patch: '#B4507A', blush: '#FF9EC2', accent: '#E4658A' } },
  { label: 'Ghost', look: { fur: '#FFFFFF', patch: '#9AA3AD', blush: '#D9E3EC', accent: '#7B8794' } },
]

const KEY = 'pandastudy_panda_look'
const EVT = 'pandastudy-look'

export function loadLook(): Look {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...DEFAULT_LOOK, ...JSON.parse(raw) }
  } catch {
    /* defaults */
  }
  return { ...DEFAULT_LOOK }
}

export function saveLook(look: Look) {
  try {
    localStorage.setItem(KEY, JSON.stringify(look))
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVT))
}

// Live-updating look: changes in the customizer (or another tab) show up everywhere.
export function useLook(): Look {
  const [look, setLook] = useState(loadLook)
  useEffect(() => {
    const on = () => setLook(loadLook())
    window.addEventListener(EVT, on)
    window.addEventListener('storage', on)
    return () => {
      window.removeEventListener(EVT, on)
      window.removeEventListener('storage', on)
    }
  }, [])
  return look
}

// Darker/lighter shade of a hex color, for outlines and inner ears.
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)))
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255)
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)
}
