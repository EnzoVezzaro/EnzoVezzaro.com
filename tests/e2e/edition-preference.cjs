const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const base = process.env.PORTFOLIO_BASE_URL || 'http://localhost:43128'

async function check(browser, width, reducedMotion, blocked = false) {
  const page = await browser.newPage({ viewport:{ width, height:844 }, reducedMotion })
  page.setDefaultTimeout(9000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(deny => {
    if (deny) Object.defineProperty(window,'localStorage',{ get(){ throw new DOMException('Storage disabled','SecurityError') } })
    window.flashes = []
    function sample() {
      const launcher = document.querySelector('[aria-label="View 2027 edition"]')
      // During restore, the launcher can be mounted under an invisible #__next.
      if (launcher?.checkVisibility({ checkOpacity:true, checkVisibilityCSS:true })) window.flashes.push('classic')
      if (document.querySelector('[data-revealing], [data-logo-mode="launch"]')) window.flashes.push('intro')
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  }, blocked)
  const button = name => page.getByRole('button',{ name, exact:true })
  const classic = button('View 2027 edition')
  const ready = button('Classic portfolio')
  await page.goto(base)
  await classic.click()
  if (reducedMotion !== 'reduce') await button('Skip animation').waitFor()
  if (blocked) await button('Skip animation').click()
  if (blocked || reducedMotion === 'reduce') await ready.waitFor()
  await page.reload()
  if (!blocked) {
    await ready.waitFor()
    await page.waitForTimeout(450)
    assert(await ready.evaluate(el => el.checkVisibility({ checkOpacity:true, checkVisibilityCSS:true })))
    assert.deepEqual(await page.evaluate(()=>window.flashes),[])
    await page.locator('#navigation a[href="#activism"], #hero a[href="#activism"]').first().evaluate(link=>link.click())
    await page.waitForURL('**/#activism')
    await page.reload()
    await ready.waitFor()
    await page.waitForFunction(()=>Math.abs(document.querySelector('#activism').getBoundingClientRect().top)<5)
    if (reducedMotion !== 'reduce') {
      await button('Replay intro').click()
      await button('Cancel').click()
    } else await ready.click()
    await classic.waitFor()
    await page.reload()
    await classic.waitFor()
    await classic.click()
    if (reducedMotion !== 'reduce') await button('Skip animation').click()
    await ready.click()
    await page.reload()
  }
  await classic.waitFor()
  assert.deepEqual(errors,[])
  console.log('PASS',width,reducedMotion,{blocked})
  await page.close()
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE})
  try {
    await checkSecondaryRoute(browser)
    await check(browser,1440,'no-preference')
    await check(browser,390,'reduce')
    await check(browser,390,'no-preference',true)
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})

async function checkSecondaryRoute(browser) {
  const page = await browser.newPage()
  await page.addInitScript(() => {
    localStorage.setItem('portfolio-edition', '2027')
    window.hiddenForRestore = false
    new MutationObserver(records => {
      if (records.some(record => record.attributeName === 'data-restoring-edition')) {
        window.hiddenForRestore = true
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-restoring-edition'] })
  })
  await page.goto(base + '/case-studies')
  assert.equal(await page.evaluate(() => window.hiddenForRestore), false, 'Secondary routes must remain visible')
  await page.close()
}
