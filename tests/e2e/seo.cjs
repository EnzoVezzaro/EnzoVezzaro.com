const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const base = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:43128'
const origin = 'https://enzovezzaro.com'

async function check() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXECUTABLE })
  try {
    const page = await browser.newPage({ javaScriptEnabled: false })
    const get = async path => {
      const result = await page.request.get(base + path)
      assert.equal(result.status(), 200, path)
      return result.text()
    }
    const sitemap = await get('/sitemap.xml')
    const notes = await get('/llms.txt')
    assert.ok((await get('/robots.txt')).includes('Sitemap: ' + origin + '/sitemap.xml'))
    const titles = new Set()
    const descriptions = new Set()
    for (const path of ['/', '/projects', '/articles', '/case-studies']) {
      const result = await page.goto(base + path, { waitUntil: 'domcontentloaded' })
      assert.equal(result.status(), 200, path)
      const one = async (selector, attr) => {
        const el = page.locator(selector)
        assert.equal(await el.count(), 1, path + ' ' + selector)
        const value = attr ? await el.getAttribute(attr) : await el.textContent()
        assert.ok(value?.trim(), selector)
        return value
      }
      titles.add(await one('title'))
      descriptions.add(await one('meta[name=description]', 'content'))
      const heading = await page.locator(path === '/' ? 'h1' : 'main h2').first().textContent()
      assert.ok(heading.trim())
      assert.equal(await one('link[rel=canonical]', 'href'), origin + path)
      assert.equal(await one('meta[property="og:url"]', 'content'), origin + path)
      const image = new URL(await one('meta[property="og:image"]', 'content'))
      assert.equal(image.origin, origin)
      assert.ok((await page.request.get(base + image.pathname)).ok())
      const index = path !== '/case-studies'
      assert.equal(sitemap.includes('<loc>' + origin + path + '</loc>'), index)
      assert.equal(await page.locator('meta[name=robots][content*=noindex]').count(), index ? 0 : 1)
      if (index) {
        const graph = JSON.parse(await one('script[type="application/ld+json"]'))['@graph']
        const person = graph.find(node => node['@type'] === 'Person')
        assert.equal(person.name, 'Enzo Vezzaro')
        const entity = graph.find(node => node['@id'] === origin + path + '#page').mainEntity
        if (path === '/') assert.equal(entity['@id'], person['@id'])
        if (path === '/projects') {
          const projects = require('../../content/projects/featured.json')
          assert.equal(entity.itemListElement.length, projects.length)
          for (const [i, project] of projects.entries()) {
            assert.equal(entity.itemListElement[i].name, project.project)
            assert.ok(await page.locator('main').getByText(project.project, {exact:true}).count())
          }
          assert.ok(notes.includes('HSTACK'))
        }
      }
      console.log('PASS', path, heading, index ? 'indexable' : 'noindex')
    }
    for (const slug of ['kitty', 'proagents', 'quisqueya', 'body4ai', 'garage']) {
      const path = '/project-stage/' + slug + '.html'
      assert.match(await get(path), /<meta name="robots" content="noindex/i, path)
      assert.ok(!sitemap.includes(path))
    }
    console.log('PASS five embedded previews excluded')
    assert.equal(titles.size, 4)
    assert.equal(descriptions.size, 4)
  } finally {
    await browser.close()
  }
}

check().catch(error => { console.error(error); process.exitCode = 1 })
