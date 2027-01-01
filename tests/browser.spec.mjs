import { test, expect } from '@playwright/test'

const errors = new WeakMap()
test.beforeEach(async ({ page }) => {
  const list = []
  errors.set(page, list)
  page.on('pageerror', (err) => list.push(err.message))
  page.on('response', (res) => {
    if (res.status() >= 400) list.push(res.url() + ' ' + res.status())
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') list.push(msg.text())
  })
})
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))

test('title, settings, start, pause, resume and abandon', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Controls' }).click()
  await expect(page.getByText('Ring bell', { exact: false })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByText('Settings', { exact: true }).click()
  await page.getByLabel('Difficulty').selectOption('story')
  await page.getByLabel('Reduce motion').check()
  await page.getByLabel('Resolution').selectOption('low')
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByTitle('Mute audio', { exact: true }).click()
  await page.reload()
  await expect(page.getByTitle('Unmute audio')).toBeVisible()
  await page.getByText('Settings', { exact: true }).click()
  await expect(page.getByLabel('Reduce motion')).toBeChecked()
  await expect(page.getByLabel('Difficulty')).toHaveValue('story')
  await page.keyboard.press('Escape')
  await page.getByText('Begin Descent').click()
  await expect(page.locator('#hud')).toBeVisible({ timeout: 45000 })
  await expect.poll(() => page.evaluate(() => !!document.pointerLockElement)).toBe(true)
  // Both buttons must work even though they share a single pointer.
  await page.mouse.down({ button: 'right' })
  await page.mouse.down({ button: 'left' })
  await page.mouse.up({ button: 'left' })
  await expect(page.locator('#mag')).toHaveText('1')
  await page.mouse.up({ button: 'right' })
  await page.keyboard.press('p')
  await page.getByRole('button', { name: 'Lost tickets', exact: false }).click()
  await expect(page.getByText('Ticket 1 · Missing')).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.locator('#hud')).toBeVisible()
  await page.keyboard.press('p')
  await page.getByText('Return to title').click()
  await page.getByText('End journey', { exact: true }).click()
  await expect(page.locator('#begin')).toBeVisible()
})

test('touch layout works in portrait and landscape', async ({ browser }) => {
  const ctx = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
    baseURL: 'http://127.0.0.1:4175',
  })
  const page = await ctx.newPage()
  const list = []
  page.on('pageerror', (err) => list.push(err.message))
  await page.goto('/')
  await page.locator('#begin').tap()
  await expect(page.locator('#touchShot')).toBeVisible({ timeout: 45000 })
  await expect(page.locator('#touchBell')).toBeInViewport()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.locator('#touchShot')).toBeInViewport()
  await expect(page.locator('#stick')).toBeInViewport()
  await expect(page.locator('#mission')).toContainText('Ring', { timeout: 45000 })
  await page.locator('#touchBell').tap()
  await expect(page.locator('#bellHint')).toContainText('Bound')
  await page.locator('#touchShot').tap()
  await expect(page.locator('#mag')).toHaveText('1')
  await page.locator('#pauseBtn').tap()
  await expect(page.getByText('Paused', { exact: true })).toBeVisible()
  await ctx.close()
  expect(list).toEqual([])
})

test('complete a journey with real DOM input through the iron shot ending', async ({ page }) => {
  // Step only the frame clock. All interactions still go through the controls.
  await page.addInitScript(() => {
    let serial = 0,
      time = 40000
    const frames = new Map()
    window.requestAnimationFrame = (fn) => {
      frames.set(++serial, fn)
      return serial
    }
    window.cancelAnimationFrame = (id) => frames.delete(id)
    performance.now = () => time
    window.advance = async (count, keys = []) => {
      const key = (type, code) => document.dispatchEvent(new KeyboardEvent(type, { code, key: code }))
      for (const k of keys) key('keydown', k)
      for (let i = 0; i < count; i++) {
        time += 100
        const pending = Array.from(frames.values())
        frames.clear()
        for (const step of pending) step(time)
        if (i % 8 === 0) await new Promise((resolve) => setTimeout(resolve, 1))
      }
      for (const k of keys) key('keyup', k)
    }
  })
  await page.goto('/')
  await page.evaluate(() => {
    document.querySelector('[data-go=options]').click()
    for (const [name, value] of [
      ['difficulty', 'story'],
      ['quality', 'low'],
    ]) {
      const select = document.querySelector('[name=' + name + ']')
      select.value = value
      select.dispatchEvent(new Event('input', { bubbles: true }))
    }
    document.querySelector('[data-go=back]').click()
    document.querySelector('#begin').click()
  })
  await page.waitForFunction(() => document.querySelector('#menu').hidden, null, {
    polling: 200,
    timeout: 45000,
  })
  const walk = (frames, ...keys) => page.evaluate(([n, k]) => window.advance(n, k), [frames, keys])
  const aim = (x) =>
    page.evaluate((dx) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: dx })), x)
  const mission = page.locator('#mission')
  await walk(33)
  await walk(1, 'KeyF', 'Enter')
  await walk(5, 'KeyW')
  await walk(1, 'KeyE')
  await walk(15, 'KeyW')
  await walk(48)
  await expect(mission).toContainText('Step onto')
  await walk(16, 'KeyD')
  await walk(5, 'KeyS')
  await walk(48, 'KeyD')
  await walk(6, 'KeyS')
  await expect(page.locator('#action')).toContainText('Take signal fuse')
  await walk(1, 'KeyE')
  await walk(16, 'KeyW')
  await walk(9, 'KeyA')
  await walk(21, 'KeyW')
  await walk(11, 'KeyD')
  await walk(11, 'KeyW')
  await expect(page.locator('#action')).toContainText('Install fuse')
  await walk(1, 'KeyE')
  await walk(11, 'KeyS')
  await walk(39, 'KeyA')
  await aim(-188)
  await walk(6)
  await expect(mission).toContainText('Stationmaster')
  await walk(1, 'KeyF')
  await walk(51, 'Enter')
  await expect(mission).toContainText('Start the locomotive')
  await aim(188)
  await walk(14, 'KeyS')
  await walk(26, 'KeyA')
  await walk(1, 'KeyE')
  await expect(page.locator('#menu')).toHaveAttribute('data-screen', 'upgrade')
  await page.evaluate(() => document.querySelector('[data-go=iron]').click())
  await walk(33)
  await walk(1, 'KeyF')
  await walk(4, 'Enter')
  await walk(35)
  await walk(4, 'Enter')
  await walk(30)
  await walk(1, 'KeyF')
  await walk(17, 'Enter')
  await walk(20)
  await walk(22, 'Enter')
  await walk(18)
  await expect(page.locator('#menu')).toHaveAttribute('data-screen', 'won')
  await expect(page.locator('h2')).toHaveText('Limbo cleared')
  await page.evaluate(() => document.querySelector('[data-go=journal]').click())
  await expect(page.getByText('The guard’s punch')).toBeVisible()
})
