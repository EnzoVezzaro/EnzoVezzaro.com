const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const base = process.env.PORTFOLIO_BASE_URL || 'http://localhost:43128'

async function check(browser, width, mode) {
  const mobile = width < 850
  const page = await browser.newPage({
    viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile,
    reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference',
  })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('portfolio-edition', '2027'))
  if (mode === 'fallback') await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      if (kind === 'webgl' && this.closest('[data-mona-board]')) {
        window.triedMona = true
        return null
      }
      return original.call(this, kind, options)
    }
  })
  await page.goto(base, { waitUntil:'domcontentloaded' })
  const board = page.locator('[data-mona-board]')
  const canvas = board.locator('canvas')
  const still = board.locator('img')
  await page.locator('#github time').first().waitFor({timeout:5000}).catch(() => {})
  await board.evaluate(el => {
    window.swats = []
    el.addEventListener('mona-swat', e => window.swats.push(e.detail.id))
    el.scrollIntoView({block:'center', behavior:'instant'})
  })
  if (mode === 'tap' || mode === 'automatic') {
    await canvas.waitFor()
    assert(!await still.isVisible())
    if (mode === 'automatic') {
      await page.waitForFunction(() => Number.isInteger(window.swats[0]), null, {timeout:23000})
      const index = await page.evaluate(() => window.swats[0])
      const arrow = page.locator('[data-card-cursor]').nth(index)
      await page.waitForFunction(i => document.querySelectorAll('[data-card-cursor]')[i].dataset.cursorTask === 'recoil', index)
      await page.waitForFunction(i => {
        const a = document.querySelectorAll('[data-card-cursor]')[i].getBoundingClientRect()
        const m = document.querySelector('[data-mona-board] canvas').getBoundingClientRect()
        return Math.hypot(a.left - m.left - m.width / 2, a.top - m.top - m.height * .4) > m.width * .6
      }, index)
      assert.equal(await arrow.getAttribute('data-cursor-task'), 'recoil')
    } else {
      const r = await board.boundingBox()
      const x = r.x + r.width * .65, y = r.y + r.height * .5
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.mouse.move(x, y)
      await page.waitForFunction(target => {
        const m = document.querySelector('[data-mona-board] canvas').getBoundingClientRect()
        return Math.abs(m.left + m.width / 2 - target) < m.width * .08
      }, x)
      for (const mood of ['happy','surprised','swat']) {
        const m = await canvas.boundingBox()
        const tip = [m.x + m.width / 2, m.y + m.height * .39]
        if (mobile) await page.touchscreen.tap(...tip)
        else await page.mouse.click(...tip)
        await board.locator('[data-mood="' + mood + '"]').waitFor()
        await page.waitForTimeout(300)
      }
      await page.waitForFunction(() => window.swats.length > 0)
      assert.deepEqual(await page.evaluate(() => window.swats), ['user'])
    }
    await board.locator('[data-mood="idle"]').waitFor()
    assert(await board.evaluate(el => {
      const m = el.querySelector('canvas').getBoundingClientRect(), r = el.getBoundingClientRect()
      return m.left >= r.left && m.right <= r.right && m.top >= r.top && m.bottom <= r.bottom
    }))
    await page.evaluate(() => window.scrollTo({top:0, behavior:'instant'}))
    await page.waitForTimeout(250)
    const transform = () => canvas.evaluate(el => el.parentElement.style.transform)
    const stopped = await transform()
    await page.waitForTimeout(250)
    assert.equal(await transform(), stopped, 'Mona pauses when the board leaves the viewport')
    await page.emulateMedia({reducedMotion:'reduce'})
  }
  if (mode === 'fallback') await page.waitForFunction(() => window.triedMona)
  await still.waitFor()
  await still.evaluate(img => img.decode())
  assert(!await canvas.isVisible())
  assert.deepEqual(errors, [])
  console.log('PASS', width, mode)
  await page.close()
}

;(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE, args:['--enable-unsafe-swiftshader']})
  try {
    for (const [width, mode] of [[1440,'tap'], [390,'tap'], [320,'automatic'], [1440,'automatic'], [820,'reduced'], [390,'fallback']]) {
      await check(browser, width, mode)
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
