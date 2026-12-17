// Run against a production build. Use browser wheel events so the input loop
// keeps running independently of the page's animation callbacks.
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(process.env.PORTFOLIO_BASE_URL || 'http://localhost:43128/')
  await page.getByRole('button', { name: 'View 2027 edition' }).click()
  await page.getByRole('button', { name: 'Skip animation' }).click()
  await page.mouse.move(715, 445)
  await page.waitForFunction(() => document.querySelector('#plate')?.dataset.logoMode === 'rest')
  const distance = await page.evaluate(() => {
    const cursors = [...document.querySelectorAll('[data-card-cursor]')]
    const tracker = document.querySelector('[data-logo-solid]').parentElement
    const nodes = [...cursors, tracker]
    window.motionSamples = []
    function sample(time) {
      window.motionSamples.push({ time, y: scrollY, transforms: nodes.map(node => node.style.transform) })
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
    return document.documentElement.scrollHeight - innerHeight
  })
  for (const delta of [36, -64, 112, -140]) {
    for (let i = 0; i < Math.ceil(distance / Math.abs(delta)) + 1; i++) await page.mouse.wheel(0, delta)
    await page.waitForTimeout(350)
    const samples = await page.evaluate(() => window.motionSamples.splice(0))
    assert(Math.abs(samples.at(-1).y - (delta > 0 ? distance : 0)) < 3, 'wheel reaches the opposite end')
    const gaps = []
    const held = [0, 0, 0, 0]
    const longest = [...held]
    for (let i = 1; i < samples.length; i++) {
      const frame = samples[i], previous = samples[i - 1]
      if (frame.y === 0 || frame.y === distance) continue
      gaps.push(frame.time - previous.time)
      assert.equal(frame.transforms.length, 4)
      frame.transforms.forEach((transform, j) => {
        held[j] = transform === previous.transforms[j] ? held[j] + 1 : 0
        longest[j] = Math.max(longest[j], held[j])
      })
    }
    assert(gaps.length > 30, 'sample the full wheel journey')
    // Report machine-dependent stalls separately from stuck animation logic.
    console.log({ delta, frames: gaps.length, over50ms: gaps.filter(t => t > 50.5).length,
      worstMs: Math.round(Math.max(...gaps)), longestUnchangedFrames: longest })
    assert(Math.max(...longest) < 15, 'a cursor or the logo stopped updating while scrolling')
  }
  assert.deepEqual(errors, [])
}

;(async () => {
  // The motion case needs WebGL. Headless Chrome otherwise uses the static logo.
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try { await check(browser) } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
