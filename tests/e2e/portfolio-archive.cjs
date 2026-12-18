const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const base = process.env.PORTFOLIO_BASE_URL || 'http://localhost:43128'
const eras = {
  Web2: ['beardedncoder_website', 'kristyRepo', 'Started-Kit', '90-s-Consoles'],
  Web3: ['Urbn-Landing', 'strapi-provider-upload-web3-storage', 'aletheia-sdk', 'dominican-web3-tracker'],
  AI: ['proagents', 'hstack', 'agents-code-context', 'nano-edit-studio'],
}
const hash = text => createHash('sha256').update(text).digest('hex')

async function checkWindow(page, screen, touch) {
  const handle = screen.getByRole('button', { name: /Move preview window/ })
  await handle.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const box = await handle.boundingBox()
  const x = box.x + 24
  const y = box.y + 24
  const transform = () => screen.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42)
  if (touch) {
    const session = await page.context().newCDPSession(page)
    const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', [{ x, y }])
    await send('touchMove', [{ x, y: y - 56 }])
    await send('touchEnd', [])
    await session.detach()
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 110, y - 56, { steps: 6 })
    await page.mouse.up()
  }
  assert(Math.abs(await transform() + 56) < 2, 'window stays where released')
  await handle.press('Enter')
  assert.equal(await transform(), 0)
  await handle.press('ArrowDown')
  assert.equal(await transform(), 24)
  await handle.press('Escape')
  assert.equal(await transform(), 0)
}

async function check(browser, width, reducedMotion) {
  const phone = width < 740
  const touch = width <= 820
  const page = await browser.newPage({
    viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: touch, reducedMotion,
  })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(10000)
  await page.addInitScript(() => localStorage.setItem('portfolio-edition', '2027'))
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  const activate = control => touch ? control.tap() : control.press('Enter')
  const button = (scope, name) => scope.getByRole('button', { name, exact: true })
  const lab = page.locator('#metaverse')
  const archive = page.locator('#eras')
  for (const id of ['metaverse', 'eras']) {
    const link = page.locator('a[href="#' + id + '"]').first()
    await activate(link)
    await page.waitForFunction(id => document.activeElement.id === id && location.hash === '#' + id, id)
    const section = page.locator('#' + id)
    assert(await section.evaluate(el => el.scrollWidth <= el.clientWidth))
    if (id === 'eras') break
    const title = lab.getByRole('heading', { name: 'Who controls your data?' })
    assert(await title.evaluate(el => el.scrollWidth <= el.clientWidth && el.offsetHeight < 2.5 * parseFloat(getComputedStyle(el).lineHeight)))
    assert.deepEqual(await lab.getByRole('link').evaluateAll(links => links.map(link => link.href)), [
      'https://github.com/filecoin-project/devgrants/issues/394#issuecomment-985375282',
      'https://aletheia-data.gitbook.io/aletheia',
      'https://aletheia-sdk.netlify.app/',
    ])
    const input = lab.locator('input')
    const example = 'Nómina de Empleados, 2022-2026'
    assert.equal(await input.inputValue(), example)
    assert(await input.evaluate(el => el.scrollWidth <= el.clientWidth), 'the full example fits')
    const first = hash(example)
    const edited = example.replace('ó', 'o')
    const next = hash(edited)
    const pixels = lab.locator('path[fill="url(#glass-pixels)"]').first()
    await page.waitForFunction(hex => document.querySelector('#metaverse code')?.textContent === hex, first)
    const before = await pixels.getAttribute('d')
    await input.fill(edited)
    await page.waitForFunction(hex => document.querySelector('#metaverse code').textContent === hex, next)
    assert.notEqual(before, await pixels.getAttribute('d'))
    const diff = (BigInt('0x' + first) ^ BigInt('0x' + next)).toString(2).replaceAll('0', '').length
    assert((await lab.locator('output').textContent()).startsWith(diff + ' of 256'))
    await activate(button(lab, 'Stack layers'))
    await activate(button(lab, 'Separate layers'))
    await activate(lab.getByRole('button', { name: /Try another/ }))
    assert.notEqual(await input.inputValue(), edited)
  }
  const backgrounds = new Set()
  const screen = archive.locator('[data-archive-screen]')
  await checkWindow(page, screen, touch)
  // Exercise native new-tab navigation without depending on GitHub's availability.
  await page.context().route('https://github.com/*/*', route => route.fulfill({
    contentType: 'text/html', body: '<title>Source</title>',
  }))
  for (const [era, repos] of Object.entries(eras)) {
    await activate(button(archive, era))
    assert.equal(await archive.getAttribute('data-era'), era)
    backgrounds.add(await archive.evaluate(el => getComputedStyle(el).background))
    const choices = archive.getByRole('group', { name: era + ' repositories' }).getByRole('button')
    assert.equal(await choices.count(), 4)
    await choices.first().press('ArrowUp')
    assert.equal(await choices.last().getAttribute('aria-pressed'), 'true')
    await choices.last().press('ArrowDown')
    assert.equal(await choices.first().getAttribute('aria-pressed'), 'true')
    const all = archive.getByRole('link', { name: 'Show all on GitHub' })
    assert.equal(await all.getAttribute('href'), 'https://github.com/EnzoVezzaro?tab=repositories')
    assert.equal(await all.getAttribute('target'), '_blank')
    const last = await choices.last().boundingBox()
    const link = await all.boundingBox()
    assert(link.height >= 44 && link.y >= last.y + last.height - 1)
    for (const [i, repo] of repos.entries()) {
      await activate(choices.nth(i))
      assert.equal(await choices.nth(i).getAttribute('aria-pressed'), 'true')
      const repository = await screen.getByRole('link', { name: /GitHub/ }).getAttribute('href')
      const owner = ['strapi-provider-upload-web3-storage', 'aletheia-sdk'].includes(repo) ? 'Aletheia-Data' : 'EnzoVezzaro'
      assert.equal(repository, 'https://github.com/' + owner + '/' + repo)
      const preview = screen.locator('img')
      await preview.evaluate(img => img.decode())
      const image = await preview.getAttribute('src')
      const source = screen.getByRole('link', { name: 'Source', exact: true })
      const href = await source.getAttribute('href')
      assert.equal(href, repository)
      const [tab] = await Promise.all([page.waitForEvent('popup'), activate(source)])
      await tab.waitForURL(href, { timeout: 5000 })
      assert.equal(await tab.evaluate(() => window.opener), null)
      await tab.close()
      assert.equal(await preview.getAttribute('src'), image)
      assert(await preview.isVisible())
      assert.equal(new URL(page.url()).hash, '#eras')
      assert(await archive.evaluate(el => el.scrollWidth <= el.clientWidth))
      if (reducedMotion === 'reduce') assert.equal(await screen.evaluate(el => el.getAnimations({ subtree:true }).length), 0)
    }
  }
  assert.equal(backgrounds.size, 3)
  const classroom = page.locator('#teaching')
  const photo = classroom.getByRole('button', { name: /Flip for the question/ })
  await photo.scrollIntoViewIfNeeded()
  await activate(photo)
  await activate(classroom.getByRole('button', { name: /Back to the photo/ }))
  assert.equal(await photo.getAttribute('aria-expanded'), 'false')
  assert.equal(await classroom.getByRole('link', { name: /Guess the Artist/ }).getAttribute('href'), '/games/guess-the-artist/guess-the-artist.html')
  assert.deepEqual(errors, [])
  await page.close()
  console.log('PASS', width, touch ? 'touch' : 'keyboard', reducedMotion, 'hash, layers, anchors, three themes, twelve previews and source tabs, Show all')
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, args: ['--enable-unsafe-swiftshader'] })
  try {
    for (const width of [1440, 820, 390, 320]) await check(browser, width, width === 320 ? 'reduce' : 'no-preference')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
