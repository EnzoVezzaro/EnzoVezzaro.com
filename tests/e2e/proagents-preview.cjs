const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const base = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:43128'

async function check(browser, width, failures) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: width < 500 })
  page.setDefaultTimeout(12000)
  let requests = 0
  let pendingImage
  await page.route('**/project-stage/proagents.html', async route => {
    if (++requests <= failures) return route.abort()
    if (failures) return route.continue()
    // A source mask must survive target selection, including later layout passes.
    const response = await route.fetch()
    const body = (await response.text()).replace('</head>', '<style>.pa-nav { clip-path: inset(1px) }</style></head>')
    await route.fulfill({ response, body })
  })
  // Keep the last image pending until the complete hero is on screen.
  await page.route('**/project-stage/assets/6094a515c07a234ec4-lossless.webp', route => { pendingImage = route })
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  const button = name => page.getByRole('button', { name, exact: true })
  await button('View 2027 edition').click()
  await button('Skip animation').click()
  const project = page.locator('#project-proagents')
  await project.evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
  if (failures === 2) await project.getByRole('button', { name: 'Retry preview' }).click()
  await page.waitForSelector('#project-proagents[data-stage-ready][data-phase="done"]')
  assert.equal(requests, failures + 1)
  assert(pendingImage)
  const frame = project.frameLocator('iframe')
  if (!failures) {
    const nav = frame.locator('.pa-nav').first()
    assert.equal(await nav.evaluate(el => getComputedStyle(el).clipPath), 'inset(1px)')
    assert.equal(await nav.getAttribute('data-ev-part'), null)
  }
  const title = frame.locator('h1')
  assert.match(await title.innerText(), /Give your coding agent a profession/i)
  assert(await title.isVisible())
  assert.equal(await title.evaluate(el => el.ownerDocument.readyState), 'interactive')
  if (process.env.FOLIO_QA_DIR) await page.screenshot({ path: process.env.FOLIO_QA_DIR + '/proagents-' + width + '.png' })
  await pendingImage.continue()
  await page.waitForFunction(() => document.querySelector('#project-proagents iframe').contentDocument.readyState === 'complete')
  assert.equal(await project.getAttribute('data-phase'), 'done')
  await project.getByRole('button', { name: 'Preview next section' }).click()
  await page.waitForFunction(() => document.querySelector('#project-proagents iframe').contentWindow.scrollY > 0)
  await page.close()
  console.log('ProAgents PASS', { width, failures })
}

;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE })
  try {
    await check(browser, 1440, 0)
    await check(browser, 390, 1)
    await check(browser, 320, 2)
  } finally {
    await browser.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
