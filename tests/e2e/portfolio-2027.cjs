const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const fs = require('node:fs')
const out = process.env.FOLIO_QA_DIR || '/tmp/portfolio-2027-evidence'
const base = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:4177'
fs.mkdirSync(out, { recursive: true })

async function verify(browser, name, width, height, reducedMotion = 'no-preference') {
  const p = await browser.newPage({ viewport: { width, height }, reducedMotion })
  const errors = []
  p.on('pageerror', error => errors.push(error.message))
  const button = label => p.getByRole('button', { name: label, exact: true })
  const launcher = button('Run the 2027 rebuild')
  const replay = button('Replay the rebuild')
  const screen = stage => p.screenshot({ path: out + '/' + name + '-' + stage + '.png' })
  const focused = el => el.evaluate(node => node === document.activeElement)

  await p.goto(base + '/', { waitUntil: 'networkidle' })
  const original = ['Enzo Vezzaro.', 'Constantly evolving in the digital world.']
  assert.deepEqual(await p.locator('h1').allTextContents(), original)
  assert.deepEqual(await p.locator('#Navbar a').allTextContents().then(list => list.filter(Boolean)), ['About Me', 'Articles', 'Projects'])
  for (const heading of ['Featured Projects', 'About Me', 'Technical']) {
    await p.getByRole('heading', { name: heading, exact: true }).first().waitFor()
  }
  assert.equal(await p.locator('[data-agent]').count(), 0)
  const bounds = await launcher.boundingBox()
  assert(bounds.height >= 44)
  for (const element of await p.locator('main .button').all()) {
    const other = await element.boundingBox()
    if (!other) continue
    assert(bounds.x + bounds.width <= other.x || bounds.x >= other.x + other.width ||
      bounds.y + bounds.height <= other.y || bounds.y >= other.y + other.height, name + ' launcher overlaps CTA')
  }
  await screen('classic')
  await launcher.press('Enter')
  if (reducedMotion === 'no-preference') {
    await p.locator('[data-agent="VERIFY"]').waitFor()
    const tags = await p.locator('[data-agent]').evaluateAll(nodes => nodes.map(n => n.dataset.agent))
    assert.equal(tags.length, 10)
    assert.equal(new Set(tags).size, 10)
    assert.equal(await p.locator('[data-agent][data-active=true]').count(), 1)
    assert.equal(await focused(button('Skip animation')), true)
    await p.waitForFunction(() => Number(document.querySelector('[data-step]').dataset.step) >= 4)
    assert.match(await p.locator('#intro p').innerText(), /open-source/)
    await screen('activation')
    if (name === 'desktop') await button('Skip animation').click()
  }
  await replay.waitFor()
  assert.equal(await focused(p.locator('#hero-title')), true)
  assert.equal(await p.locator('[data-step]').getAttribute('data-step'), '10')
  assert.equal(await p.locator('[data-case]').count(), 5)
  assert.equal(await p.locator('[data-case] a').count(), 5)
  assert.equal(await p.locator('[data-agent]').count(), 0)
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
  assert(await p.locator('h1 span').evaluate(e => e.getBoundingClientRect().right <= innerWidth))
  if (reducedMotion === 'reduce') {
    assert.equal(await p.locator('#plate svg').first().evaluate(e => getComputedStyle(e).transform), 'none')
    assert.equal(await p.locator('#hero-title').evaluate(el => el.getAnimations().length), 0)
  }
  await p.waitForTimeout(700)
  await screen('final')
  const sculpture = p.getByRole('button', { name: /Change sculpture/ })
  for (const label of ['Figure eight', 'Cinquefoil', 'Trefoil']) {
    await sculpture.click()
    assert((await sculpture.getAttribute('aria-label')).includes(label))
  }
  if (name === 'desktop') {
    const shift = () => p.locator('#plate').evaluate(e => getComputedStyle(e).getPropertyValue('--core-shift'))
    const before = await shift()
    await p.evaluate(() => scrollBy(0, 200))
    await p.waitForTimeout(160)
    assert.notEqual(await shift(), before)
  }
  await p.locator('#work').evaluate(el => el.scrollIntoView())
  await screen('work')
  for (const [i, item] of (await p.locator('[data-case]').all()).entries()) {
    await item.scrollIntoViewIfNeeded()
    const art = item.locator('img')
    await art.evaluate(img => img.decode())
    assert.equal(await art.evaluate(img => img.naturalWidth), width <= 560 && i !== 2 ? 540 : 1440)
    assert.equal(new URL(await item.locator('a').getAttribute('href')).protocol, 'https:')
    if (name === 'desktop') {
      const position = v => item.evaluate((el, value) => {
        const sticky = parseFloat(getComputedStyle(el.firstElementChild).top)
        window.scrollTo(0, scrollY + el.getBoundingClientRect().top - sticky +
          (el.offsetHeight - el.firstElementChild.offsetHeight) * value)
      }, v)
      await position(.19)
      await p.waitForFunction(el => el.style.getPropertyValue('--cut') > .14 &&
        el.style.getPropertyValue('--cut') < .27, await item.elementHandle())
      assert.equal(await item.locator('[data-build-cursor]').count(), 3)
      assert(await item.locator('[data-build-cursor]').first().evaluate(el => Number(getComputedStyle(el).opacity) > .2))
      await position(.81)
      await p.waitForFunction(el => el.style.getPropertyValue('--cut') > .75, await item.elementHandle())
      assert(await item.locator('a').evaluate(a => a.getBoundingClientRect().bottom <= innerHeight))
      await screen('project-' + (i + 1))
    } else {
      assert.equal(await item.first().evaluate(el => getComputedStyle(el.firstElementChild).position), 'static')
    }
  }
  await p.getByText('What the ten agents changed').click()
  assert.equal(await p.locator('#notes details li').count(), 10)
  await p.locator('#contact').scrollIntoViewIfNeeded()
  await screen('contact')
  assert.equal(await p.locator('#contact a').first().getAttribute('href'), 'mailto:enzo-vezzaro@live.it')
  await replay.click()
  if (reducedMotion === 'no-preference') {
    await p.keyboard.press('Escape')
    await replay.waitFor()
    await replay.click()
    await button('Cancel').click()
  } else {
    await button('Back to classic').click()
  }
  await launcher.waitFor()
  assert.equal(await focused(launcher), true)
  assert.deepEqual(await p.locator('h1').allTextContents(), original)
  assert.deepEqual(errors, [])
  console.log(name + ' PASS')
  await p.close()
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE || undefined, headless: true, args: ['--no-sandbox'] })
  try {
    await verify(browser, 'desktop', 1440, 960)
    await verify(browser, 'mobile', 390, 844)
    await verify(browser, 'small', 320, 720)
    await verify(browser, 'reduced', 390, 844, 'reduce')
    const p = await browser.newPage()
    const r = await p.request.get(base + '/llms.txt')
    assert.equal(r.status(), 200)
    assert.match(await r.text(), /Quisqueya/)
    assert.equal((await p.request.get(base + '/projects')).ok(), true)
    assert.equal((await p.request.get(base + '/articles')).ok(), true)
    console.log('machine-readable notes, /projects, /articles PASS')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
