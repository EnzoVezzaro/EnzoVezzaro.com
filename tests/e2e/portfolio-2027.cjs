const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const where = process.env.FOLIO_QA_DIR || '/tmp/studio27-evidence'
const base = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:4189'
fs.mkdirSync(where, {recursive:true})

async function check(browser, name, width, height, reducedMotion) {
  const p = await browser.newPage({viewport:{width,height},reducedMotion})
  const errors = []
  p.on('pageerror', e=>errors.push(e.message))
  const shot = label=>p.screenshot({path:where+'/'+name+'-'+label+'.png'})
  const button = name=>p.getByRole('button',{name,exact:true})
  const start = button('Run the 2027 rebuild')
  await p.goto(base+'/',{waitUntil:'networkidle'})
  const original = ['Enzo Vezzaro.', 'Constantly evolving in the digital world.']
  assert.deepEqual(await p.locator('h1').allTextContents(), original)
  assert.deepEqual(await p.locator('#Navbar a').allTextContents().then(x=>x.filter(Boolean)),['About Me','Articles','Projects'])
  await start.press('Enter')
  if(reducedMotion!=='reduce') {
    await p.waitForFunction(()=>document.querySelector('[data-step]').dataset.step==='5')
    assert.equal(await p.locator('[data-agent]').count(),10)
    assert.equal(await p.locator('[data-hero-piece=type]').getAttribute('data-mounted'),'false')
    await p.waitForFunction(()=>document.querySelector('[data-hero-piece=type]').dataset.mounted==='true')
    await shot('hero-build')
    await button('Skip animation').click()
  }
  const replay=button('Replay build ↺')
  await replay.waitFor()
  assert.equal(await p.locator('#hero-title').evaluate(n=>n===document.activeElement),true)
  assert.equal(await p.locator('[data-hero-piece][data-mounted=false]').count(),0)
  assert.equal(await p.locator('[data-agent]').count(),0)
  await shot('hero')
  const chapters=await p.locator('[data-studio-scene]').all()
  assert.equal(chapters.length,5)
  for(const [i,c] of chapters.entries()){
    const h=c.locator('h3')
    const art=c.locator('figure')
    const range=(position)=>c.evaluate((n,[pos,desktop])=>{
      const r=n.getBoundingClientRect()
      const y=innerHeight
      const extra=r.height-n.firstElementChild.offsetHeight
      const local=desktop ? pos*(extra+y*.15)-y*.12 : pos*y*.49-y*.89
      scrollTo({top:scrollY+r.top+local,behavior:'instant'})
    },[position,width>900 && height>=710])
    await range(.35)
    await p.waitForTimeout(110)
    if(reducedMotion!=='reduce' && name==='desktop'){
      assert(await c.locator('[data-work-agent]').evaluateAll(ns=>ns.some(n=>Number(getComputedStyle(n).opacity)>.25)))
      if(i===0) await shot('work-build')
    }
    await range(.88)
    await p.waitForTimeout(120)
    if(i!==1)await art.locator('img').evaluate(async img=>{img.loading='eager';await img.decode()})
    const t=await h.boundingBox()
    assert(t.x>=0 && t.x+t.width<=width+1)
    assert(await c.locator('[data-studio-part=type]').evaluate(n=>Number(getComputedStyle(n).opacity)>.98))
    if(name==='desktop' || i===0) await shot('work-'+(i+1))
    if(i===0 || i===2) {
      const trigger=c.getByRole('button',{name:/Preview full page/})
      await trigger.click()
      const panel=p.getByRole('dialog')
      await panel.waitFor()
      const img=panel.locator('img')
      await img.evaluate(im=>im.decode())
      assert(await img.evaluate(im=>im.naturalHeight>innerHeight*2))
      const body=panel.getByLabel('Scroll the full page capture')
      assert(await body.evaluate(el=>el.scrollHeight>el.clientHeight*2))
      await body.evaluate(el=>el.scrollTop=el.scrollHeight)
      assert(await body.evaluate(el=>el.scrollTop+el.clientHeight>=el.scrollHeight-2))
      if(i===2)assert.match(await panel.getByRole('link',{name:/Open original/}).getAttribute('href'),/github\.com.+Quisqueya/)
      if(i===0 && name==='desktop')await shot('whole-page-bottom')
      await p.keyboard.press('Escape')
      await panel.waitFor({state:'hidden'})
      assert(await trigger.evaluate(n=>n===document.activeElement))
    }
  }
  const footer=p.locator('#contact')
  await footer.scrollIntoViewIfNeeded()
  assert.equal(await footer.locator('a').first().getAttribute('href'),'mailto:enzo-vezzaro@live.it')
  await footer.getByRole('button',{name:/Studio light/}).click()
  assert.equal(await footer.getByRole('button',{name:/Studio light/}).getAttribute('aria-pressed'),'true')
  const pause=footer.getByRole('button',{name:/Pause/})
  if(reducedMotion!=='reduce'){
    assert.equal(await footer.locator('[data-studio-cursor]').count(),4)
    await pause.click()
    await footer.getByRole('button',{name:/Resume/}).waitFor()
    await footer.getByRole('button',{name:/Resume/}).click()
  }else{
    assert.equal(await pause.isVisible(),false)
  }
  await shot('footer')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  await button('Back to classic').click()
  assert.deepEqual(await p.locator('h1').allTextContents(), original)
  assert(await start.evaluate(n=>n===document.activeElement))
  assert.deepEqual(errors,[])
  console.log(name+' PASS')
  await p.close()
}

;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE||undefined,args:['--no-sandbox']})
 try{
   for(const row of [['desktop',1440,900,'no-preference'],['phone',390,844,'no-preference'],['small',320,720,'no-preference'],['reduced',390,844,'reduce']])await check(browser,...row)
   const p=await browser.newPage()
   for(const route of ['/llms.txt','/projects','/articles'])assert((await p.request.get(base+route)).ok())
   console.log('Protected existing routes PASS')
 }finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
