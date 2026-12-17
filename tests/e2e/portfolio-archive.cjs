const assert = require('node:assert/strict')
const { createHash } = require('node:crypto')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const base = process.env.PORTFOLIO_BASE_URL || 'http://localhost:43128'
const eras = {
  Web2: ['beardedncoder_website', 'kristyRepo', 'Started-Kit', '90-s-Consoles'],
  Web3: ['Urbn-Landing', 'Urbn', 'aletheia-sdk', 'dominican-web3-tracker'],
  AI: ['proagents', 'hstack', 'agents-code-context', 'nano-edit-studio'],
}
const hash = text => createHash('sha256').update(text).digest('hex')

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
  for (const [era, repos] of Object.entries(eras)) {
    await activate(button(archive, era))
    assert.equal(await archive.getAttribute('data-era'), era)
    backgrounds.add(await archive.evaluate(el => getComputedStyle(el).background))
    const choices = archive.getByRole('group', { name: era + ' repositories' }).getByRole('button')
    assert.equal(await choices.count(), 4)
    const all = archive.getByRole('link', { name: 'Show all on GitHub' })
    assert.equal(await all.getAttribute('href'), 'https://github.com/EnzoVezzaro?tab=repositories')
    assert.equal(await all.getAttribute('target'), '_blank')
    const last = await choices.last().boundingBox()
    const link = await all.boundingBox()
    assert(link.height >= 44 && link.y >= last.y + last.height - 1)
    for (const [i, repo] of repos.entries()) {
      await activate(choices.nth(i))
      assert.equal(await choices.nth(i).getAttribute('aria-pressed'), 'true')
      assert((await screen.locator('a').getAttribute('href')).endsWith('/' + repo))
      await screen.locator('img').evaluate(img => img.decode())
      await activate(button(screen, 'Source'))
      assert.match(await screen.locator('a').getAttribute('href'), /\/blob\/[a-f0-9]{40}\/.+#L\d+-L\d+$/)
      assert(await screen.locator('code span').count() >= 4)
      assert(await archive.evaluate(el => el.scrollWidth <= el.clientWidth))
      if (reducedMotion === 'reduce') assert.equal(await screen.evaluate(el => el.getAnimations({ subtree:true }).length), 0)
      await activate(button(screen, 'Preview'))
    }
  }
  assert.equal(backgrounds.size, 3)
  assert.deepEqual(errors, [])
  await page.close()
  console.log('PASS', width, touch ? 'touch' : 'keyboard', reducedMotion, 'hash, layers, anchors, three themes, twelve previews and source views, Show all')
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE, args: ['--enable-unsafe-swiftshader'] })
  try {
    for (const width of [1440, 820, 390, 320]) await check(browser, width, width === 320 ? 'reduce' : 'no-preference')
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
