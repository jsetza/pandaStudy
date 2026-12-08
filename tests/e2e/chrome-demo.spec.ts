import { test, expect, type Page } from '@playwright/test'

// Spare judge pass for the smoke test — real AI through the pandaStudy pass server.
const PASS = 'BAMBOO-2T9X39'
const GATSBY_ORIGINAL =
  'In the novel, Gatsby throws huge parties every weekend at his mansion in West Egg. The green light is important to Gatsby and it means a lot to him. He stares at it across the bay because Daisy lives there, and over time the light becomes a symbol of everything he hopes to win back.'

const doc = (page: Page) => page.frameLocator('#cv-screen')

// Draw a loop around an element inside the scaled iframe, in top-level page pixels.
async function circle(page: Page, selector: string) {
  const r = await doc(page)
    .locator(selector)
    .evaluate((el) => {
      const b = el.getBoundingClientRect()
      return { x: b.x, y: b.y, w: b.width, h: b.height, iw: window.innerWidth }
    })
  const ib = await page.locator('#cv-screen').boundingBox()
  if (!ib) throw new Error('iframe not laid out')
  const k = ib.width / r.iw
  const cx = ib.x + (r.x + r.w / 2) * k
  const cy = ib.y + (r.y + r.h / 2) * k
  const rx = (r.w / 2 + 26) * k
  const ry = (r.h / 2 + 22) * k
  await page.mouse.move(cx + rx, cy)
  await page.mouse.down()
  for (let i = 1; i <= 20; i++) {
    const a = (i / 20) * Math.PI * 2
    await page.mouse.move(cx + rx * Math.cos(a), cy + ry * Math.sin(a))
  }
  await page.mouse.up()
}

async function openCircleMode(page: Page) {
  const f = doc(page)
  await f.locator('[data-act="menu"]').click()
  await f.locator('[data-act="circle"]').click()
}

test('judge link offers both views and the pass follows the Chrome choice', async ({ page }) => {
  await page.goto('/notes/index.html#pass=' + PASS)
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('How do you want to try pandaStudy?')
  await expect(dialog.getByRole('button', { name: /Chrome extension/ })).toBeVisible()
  await expect(dialog.getByRole('button', { name: /iPad notes/ })).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Use full screen' })).toBeVisible()
  await dialog.getByRole('button', { name: /Chrome extension/ }).click()
  await expect(page).toHaveURL(/chrome\.html#pass=/)
  await expect(doc(page).locator('#q1')).toBeVisible()
})

test('demo mode answers with no pass and no key', async ({ page }) => {
  await page.goto('/notes/chrome.html')
  const f = doc(page)
  await expect(f.locator('#q1')).toBeVisible()
  await expect(f.locator('.cd-coach')).toContainText('Try the real extension')
  await openCircleMode(page)
  await circle(page, '#q1')
  await expect(f.locator('.ps-card', { hasText: 'Is this your problem?' })).toBeVisible({ timeout: 30_000 })
  await expect(f.locator('.ps-tag')).toBeVisible()
})

test('full judge loop: circle Q1, question Q3, replace Gatsby sentence, timer, switch to iPad', async ({ page }) => {
  await page.goto('/notes/chrome.html#pass=' + PASS)
  const f = doc(page)
  await expect(f.locator('#q1')).toBeVisible()
  await expect(page.locator('.cv-banner')).toContainText('real pandaStudy Chrome extension')
  await expect(page.locator('.cv-banner a')).toHaveAttribute('href', '../pandastudy-extension.zip')

  // 1 — circle question 1, real AI steps arrive.
  await openCircleMode(page)
  await circle(page, '#q1')
  await expect(f.locator('.ps-card', { hasText: 'Is this your problem?' })).toBeVisible({ timeout: 120_000 })
  await expect(f.locator('.ps-tag')).toBeHidden() // pass means live AI, not the demo badge
  await f.locator('[data-act="tutor-chip"]', { hasText: 'Show me step by step' }).click()
  await expect(f.locator('.ps-stepnum').first()).toBeVisible()
  await f.locator('[data-act="close"]').first().click()

  // 2 — circle the wrong work on question 3 and ask about it.
  await openCircleMode(page)
  await circle(page, '#q3')
  await expect(f.locator('.ps-card', { hasText: 'Is this your problem?' })).toBeVisible({ timeout: 120_000 })
  await f.locator('form[data-form="tutor"] input[name="q"]').fill('Is my answer right?')
  await f.locator('form[data-form="tutor"] button[type="submit"]').click()
  await expect(f.locator('.ps-card', { hasText: 'Is my answer right?' })).toBeVisible({ timeout: 120_000 })
  await expect(f.locator('.ps-stepnum').first()).toBeVisible()
  await f.locator('[data-act="close"]').first().click()

  // 3 — highlight the green-light sentence, coach it, replace it in the doc.
  await f.locator('#gatsby').evaluate((p) => {
    const full = p.textContent || ''
    const start = full.indexOf('The green light')
    const end = full.indexOf('him.', start) + 4
    const range = document.createRange()
    range.setStart(p.firstChild!, start)
    range.setEnd(p.firstChild!, end)
    const sel = window.getSelection()!
    sel.removeAllRanges()
    sel.addRange(range)
  })
  await expect(f.locator('.ps-quote', { hasText: 'The green light' })).toBeVisible({ timeout: 15_000 })
  await f.locator('[data-act="essay-chip"][data-value="Make it clearer"]').click()
  const replace = f.locator('[data-act="essay-replace"]').first()
  await expect(replace).toBeVisible({ timeout: 120_000 })
  await replace.click()
  await expect(f.locator('#gatsby')).not.toHaveText(GATSBY_ORIGINAL)
  await expect(f.locator('.ps-toast', { hasText: 'Replaced in the page' })).toBeVisible()
  await f.locator('[data-act="close"]').first().click()

  // 4 — start the study timer.
  await f.locator('.ps-pill[data-act="timer"]').click()
  await expect(f.locator('.ps-pill[data-act="timer"]')).toHaveClass(/ps-on/)

  // All four coach marks completed.
  await expect
    .poll(() => f.locator('body').evaluate(() => localStorage.getItem('psx_coach_done')))
    .toBe('{"1":true,"2":true,"3":true,"4":true}')

  // Switch to iPad with the same pass — the notes app claims it and says so.
  await page.locator('#cv-switch').click()
  await expect(page).toHaveURL(/ipad\.html#pass=BAMBOO-2T9X39/)
  const notes = page.frameLocator('#iv-screen')
  await expect(notes.locator('text=Judge pass saved')).toBeVisible({ timeout: 30_000 })
})