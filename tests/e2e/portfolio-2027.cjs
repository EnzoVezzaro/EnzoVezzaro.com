const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const where = process.env.FOLIO_QA_DIR || '/tmp/original-sites-evidence'
const base = process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:43128'
fs.mkdirSync(where,{recursive:true})

const projects = [
 ['kitty',/Retro games in a sandbox/i],
 ['proagents',/Give your coding agent a profession/i],
 ['quisqueya',/Quisqueya/i],
 ['body4ai',/Give your AI a body/i],
 ['garage',/Your AI.\s*Your\s*Station/i],
]
async function check(browser,name,width,height,reducedMotion){
  const p=await browser.newPage({viewport:{width,height},reducedMotion})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const button=name=>p.getByRole('button',{name,exact:true})
  const shot=label=>p.screenshot({path:where+'/'+name+'-'+label+'.png'})
  await p.goto(base+'/',{waitUntil:'networkidle'})
  const original=['Enzo Vezzaro.','Constantly evolving in the digital world.']
  assert.deepEqual(await p.locator('h1').allTextContents(), original)
  await button('Run the 2027 rebuild').press('Enter')
  if(reducedMotion==='no-preference')await button('Skip animation').click()
  await button('Replay the rebuild').waitFor()
  assert.equal(await p.locator('#hero-title').evaluate(n=>n===document.activeElement),true)
  assert.equal(await p.locator('#plate svg').count()>0,true)
  const logo=p.locator('[data-logo-companion]')
  await logo.waitFor()
  assert(await logo.locator('img').first().evaluate(async img=>{await img.decode();return img.naturalWidth===460}))
  if(reducedMotion==='no-preference')await p.waitForFunction(()=>document.querySelector('[data-logo-companion]')?.dataset.logoSection==='hero')
  assert.equal(await logo.evaluate(n=>getComputedStyle(n).pointerEvents),'none')
  await shot('restored-hero')
  const field=p.locator('[data-original-crew]')
  const walkers=field.locator('[data-original-agent]')
  const persistent=await walkers.elementHandles()
  assert.equal(persistent.length,4)
  async function assertSameVisibleCrew(){
    await p.waitForFunction(()=>document.querySelector('[data-original-crew]').hasAttribute('data-crew-visible'))
    assert.equal(await field.count(),1)
    for (const n of persistent) assert(await n.evaluate(el=>el.isConnected && getComputedStyle(el).visibility==='visible' && Number(getComputedStyle(el).opacity)>.9))
  }
  for(const [slug, expected] of projects){
    const scene=p.locator('#project-'+slug)
    const position=offset=>scene.evaluate((n,y)=>scrollTo({top:scrollY+n.getBoundingClientRect().top+y,behavior:'instant'}),offset)
    await position(0)
    await p.waitForFunction(k=>Number(document.getElementById('project-'+k)?.dataset.originalParts)>=3,slug)
    const details=await scene.evaluate(n=>{
      const f=n.querySelector('iframe'),d=f.contentDocument
      return {h:f.clientHeight,sourceHeight:d.documentElement.scrollHeight,
        sourceHeading:d.querySelector('h1')?.textContent,
        scripts:d.scripts.length,sandbox:f.getAttribute('sandbox'),bad:d.querySelectorAll('iframe,object,embed').length,
        external:d.defaultView.performance.getEntriesByType('resource').map(r=>r.name).filter(url=>!url.startsWith(location.origin+'/project-stage/')&&!url.startsWith('data:')),
        p:d.querySelectorAll('[data-ev-part]').length}
    })
    assert.match(details.sourceHeading,expected)
    assert.equal(details.scripts,0)
    assert.equal(details.sandbox,'allow-same-origin')
    assert.equal(details.bad,0)
    assert.deepEqual(details.external,[])
    assert(details.sourceHeight>details.h*2)
    assert(Math.abs(details.h-height)<=1)
    if(reducedMotion==='no-preference'){
      await position(details.h*.70)
      await p.waitForFunction(k=>document.getElementById('project-'+k).dataset.phase==='build',slug)
      await assertSameVisibleCrew()
      await p.waitForFunction(id=>document.querySelector('[data-logo-companion]')?.dataset.logoSection===id,slug)
      const mid=await scene.evaluate(n=>[...n.querySelector('iframe').contentDocument.querySelectorAll('[data-ev-part]')].map(x=>Number(x.style.getPropertyValue('--ev-step'))))
      assert(mid.some(x=>x<.95))
      if(slug==='kitty')await shot('original-being-built')
      await position(details.h*1.55)
      await p.waitForFunction(k=>document.getElementById('project-'+k).dataset.phase==='walk',slug)
      assert(await scene.evaluate(n=>[...n.querySelector('iframe').contentDocument.querySelectorAll('[data-ev-part]')].every(x=>Number(x.style.getPropertyValue('--ev-step'))>.99)))
      await assertSameVisibleCrew()
      if(slug==='kitty'){
        const pose=await walkers.first().evaluate(n=>n.style.transform)
        await position(details.h*3.04)
        await p.waitForFunction(()=>document.querySelector('#project-kitty iframe').contentWindow.scrollY>700)
        await p.waitForFunction(()=>document.querySelector('#project-kitty iframe').contentDocument.querySelector('[data-ev-work]'))
        await p.waitForFunction(start=>document.querySelector('[data-original-agent=FRAME]').style.transform!==start,pose)
        await assertSameVisibleCrew()
        await shot('crew-working-down-page')
      }
      if(name==='desktop'||slug==='kitty')await shot(slug+'-original')
      const max=details.sourceHeight-details.h
      await position(details.h*1.75+Math.max(details.h*.78,max*1.02)+2)
      await p.waitForFunction(([id,y])=>document.getElementById('project-'+id).querySelector('iframe').contentWindow.scrollY>=y-16,[slug,max])
      await assertSameVisibleCrew()
      if(slug==='kitty' && name==='desktop')await shot('source-footer')
    }else{
      assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentDocument.documentElement.hasAttribute('data-ev-motion')),false)
    }
    await scene.getByRole('link',{name:slug==='quisqueya'?'GitHub ↗':'Open original ↗'}).waitFor()
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  const footer=p.locator('#contact')
  await footer.scrollIntoViewIfNeeded()
  assert.equal(await footer.locator('a').first().getAttribute('href'),'mailto:enzo-vezzaro@live.it')
  assert.equal(await footer.locator('[data-footer-agent]').count(),10)
  if(reducedMotion==='no-preference')await p.waitForFunction(()=>document.querySelector('[data-logo-companion]')?.dataset.logoSection==='contact')
  else assert.equal(await logo.getAttribute('data-logo-ready'),null)
  await shot('restored-footer')
  await button('Back to classic').click()
  assert.deepEqual(await p.locator('h1').allTextContents(),original)
  assert.deepEqual(errors,[])
  console.log(name+' PASS')
  await p.close()
}
;(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE||undefined,args:['--no-sandbox']})
  try{
    for(const row of [['desktop',1440,900,'no-preference'],['phone',390,844,'no-preference'],['reduced',390,844,'reduce']])await check(b,...row)
    const p=await b.newPage()
    for(const route of ['/llms.txt','/projects','/articles'])assert((await p.request.get(base+route)).ok())
    console.log('Existing routes PASS')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
