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
  p.setDefaultTimeout(12000)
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
  assert.equal(await p.locator('#plate canvas').count(),0)
  const ground=await p.locator('#hero').evaluate(n=>getComputedStyle(n.parentElement.parentElement).backgroundColor)
  assert.equal(ground,'rgb(12, 12, 15)')
  const logo=p.locator('#brand-home img')
  await logo.waitFor()
  assert(await logo.evaluate(async img=>{await img.decode();return img.naturalWidth===460 && img.clientWidth===36}))
  assert.equal(await p.locator('#brand-home img').count(),1)
  assert.equal(await p.locator('[data-logo-companion]').count(),0)
  assert(await logo.evaluate(n=>getComputedStyle(n).transform==='none'))
  const rhythm=await p.evaluate(()=>{
    const all=[...document.querySelectorAll('[data-original-project]')]
    return {first:all[0].getBoundingClientRect().top/innerHeight,
      added:all.reduce((sum,e)=>sum+e.clientHeight-e.firstElementChild.clientHeight,0)/innerHeight,
      flagship:all.filter(e=>e.hasAttribute('data-flagship')).map(e=>e.dataset.originalProject),
      order:[...document.querySelectorAll('#work,#notes,#hstack')].map(e=>e.id)}
  })
  assert.deepEqual(rhythm.flagship,['kitty'])
  assert.deepEqual(rhythm.order,['work','notes','hstack'])
  assert(rhythm.first<1.55,'first original project should arrive within the second viewport')
  assert(rhythm.added<2.05,'only Kitty may reserve a pinned scroll sequence')
  console.log(name+' pacing', JSON.stringify(rhythm))
  await shot('restored-hero')
  const reservedTracks=await p.locator('[data-original-project]').evaluateAll(nodes=>nodes.map(n=>n.clientHeight))
  // Jump over previews before their underlying documents have loaded.
  await p.locator('#navigation').getByRole('link',{name:'Contact ↗'}).click()
  await p.waitForFunction(()=>{
    const head=document.querySelector('#contact h2').getBoundingClientRect()
    return head.top>=0 && head.top<innerHeight-60
  })
  await p.waitForTimeout(350)
  assert(await p.locator('#contact h2').evaluate(n=>{
    const r=n.getBoundingClientRect()
    return r.top>=0 && r.top<innerHeight-60
  }))
  await p.mouse.wheel(0,-1) // Hand scroll back to the visitor before seeking chapters.
  const hstack=p.locator('#hstack')
  await p.locator('#navigation').getByRole('link',{name:'HSTACK',exact:true}).press('Enter')
  assert.equal(await p.evaluate(()=>document.activeElement.id),'hstack')
  await hstack.getByRole('heading',{name:'Why I built HSTACK',exact:true}).waitFor()
  assert.equal(await hstack.getByRole('link',{name:/See HSTACK on GitHub/}).getAttribute('href'),'https://github.com/EnzoVezzaro/hstack')
  assert.match(await hstack.getByRole('link',{name:/one routing change/i}).getAttribute('href'),/commit\/02ea8fe/)
  if(name!=='reduced')await shot('hstack-story')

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
    await p.waitForFunction(k=>Number(document.getElementById('project-'+k)?.dataset.previewDistance)>0,slug)
    const details=await scene.evaluate(n=>{
      const f=n.querySelector('iframe'),d=f.contentDocument
      return {h:f.clientHeight,sourceHeight:d.documentElement.scrollHeight,
        sourceHeading:d.querySelector('h1')?.textContent,
        scripts:d.scripts.length,sandbox:f.getAttribute('sandbox'),bad:d.querySelectorAll('iframe,object,embed').length,
        external:d.defaultView.performance.getEntriesByType('resource').map(r=>r.name).filter(url=>!url.startsWith(location.origin+'/project-stage/')&&!url.startsWith('data:')),
        build:Number(n.dataset.buildDistance), tour:Number(n.dataset.tourDistance),
        preview:Number(n.dataset.previewDistance)}
    })
    assert.match(details.sourceHeading,expected)
    assert.equal(details.scripts,0)
    assert.equal(details.sandbox,'allow-same-origin')
    assert.equal(details.bad,0)
    assert.deepEqual(details.external,[])
    assert(details.sourceHeight>details.h*2)
    assert(details.h<height && details.h>(slug==='kitty'?height-124:height*.45),'the original has a usable viewport above its navigation')
    if(slug!=='kitty')assert.notEqual(await scene.evaluate(n=>getComputedStyle(n.firstElementChild).position),'sticky')
    const geometry=await scene.evaluate(n=>{
      const f=n.querySelector('iframe').getBoundingClientRect(), rail=n.querySelector('nav').parentElement.getBoundingClientRect()
      return { separate:f.bottom<=rail.top+1, targets:[...n.querySelectorAll('nav a,nav button')].filter(x=>getComputedStyle(x).display!=='none').map(x=>[x.offsetWidth,x.offsetHeight]) }
    })
    assert(geometry.separate,'project controls must not cover the original page')
    assert(geometry.targets.every(([w,h])=>w>=44&&h>=44),'project controls need at least 44×44px')
    assert(details.preview>0 && details.preview<details.sourceHeight-details.h,slug+' must stop before the source footer')
    if(slug==='proagents')assert(await scene.evaluate(async n=>{
      const f=n.querySelector('iframe'),c=f.contentDocument.querySelector('.pa-hero__canvas');
      const asset=f.contentWindow.getComputedStyle(c).backgroundImage;
      const image=new f.contentWindow.Image();
      image.src=asset.slice(5,-2);
      await image.decode();
      return asset.includes('proagents-hero-') && image.naturalWidth>300;
    }),'source canvas artwork must survive without running scripts')
    if(slug==='garage')assert(await scene.evaluate(n=>{
      const d=n.querySelector('iframe').contentDocument
      const lines=[...d.querySelectorAll('.w26-cut--situation .sc-split__i')]
      return lines.length>0 && lines.every(line=>Number(d.defaultView.getComputedStyle(line).opacity)>.99)
    }),'the original AI Garage statement must render, not just exist in the DOM')

    if(slug==='kitty' && reducedMotion==='no-preference'){
      await position(details.h*.70)
      await p.waitForFunction(k=>document.getElementById('project-'+k).dataset.phase==='build',slug)
      await assertSameVisibleCrew()
      const mid=await scene.evaluate(n=>[...n.querySelector('iframe').contentDocument.querySelectorAll('[data-ev-part]')].map(x=>Number(x.style.getPropertyValue('--ev-step'))))
      assert(mid.some(x=>x<.95))
      if(slug==='kitty'){
        await shot('original-being-built')
        const edits=()=>scene.evaluate(n=>{
          const d=n.querySelector('iframe').contentDocument
          const target=role=>d.querySelector('[data-ev-part="'+role+'"]')
          const title=target('title'), image=target('image'), link=target('link')
          return { text:title.style.clipPath, art:image.style.translate, button:link.style.translate || link.style.clipPath,
            alpha:[title,image,link].map(x=>x.style.opacity),
            step:Number(title.style.getPropertyValue('--ev-step')) }
        })
        // The cursor writes glyphs and moves real DOM, not a stack of opacity reveals.
        const build=details.build
        async function seek(part) {
          await position(build*part)
          await p.waitForFunction(y=>Math.abs(document.querySelector('#project-kitty').getBoundingClientRect().top+y)<2,build*part)
          await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
          return edits()
        }
        const first=await seek(.25), next=await seek(.34)
        assert(first.text && next.text && first.text!==next.text && next.step>first.step)
        await p.waitForFunction(()=>document.querySelector('[data-guide="TYPE"] [data-caret]').getAttribute('visibility')==='visible')
        const pickup=await seek(.51), moved=await seek(.60)
        assert(pickup.art && moved.art && pickup.art!==moved.art)
        const held=await seek(.78), landed=await seek(.97)
        assert(held.button && !landed.button && !landed.art && !landed.text)
        if(width<600)assert.match(held.button,/^polygon/,'mobile controls build in place without crossing text')
        assert.deepEqual(held.alpha,['','',''])
        assert.deepEqual(await seek(.34),next)
        await assertSameVisibleCrew()
      }
      await position(details.build+8)
      await p.waitForFunction(k=>document.getElementById('project-'+k).dataset.phase==='walk',slug)
      assert(await scene.evaluate(n=>[...n.querySelector('iframe').contentDocument.querySelectorAll('[data-ev-part]')].every(x=>Number(x.style.getPropertyValue('--ev-step'))>.99)))
      await assertSameVisibleCrew()
      if(slug==='kitty'){
        await position(details.build+details.tour*.74)
        await p.waitForFunction(min=>document.querySelector('#project-kitty iframe').contentWindow.scrollY>min,details.preview*.5)
        await p.waitForFunction(()=>document.querySelector('#project-kitty iframe').contentDocument.querySelector('[data-ev-work]'))
        await assertSameVisibleCrew()
        await shot('crew-working-down-page')
      }
      if(name==='desktop'||slug==='kitty')await shot(slug+'-original')
      await position(details.build+details.tour+2)
      await p.waitForFunction(([id,y])=>Math.abs(document.getElementById('project-'+id).querySelector('iframe').contentWindow.scrollY-y)<3,[slug,details.preview])
      await assertSameVisibleCrew()
      if(slug==='kitty' && name==='desktop')await shot('preview-end')
      await position(details.build*.34)
      await p.waitForFunction(id=>{
        const n=document.getElementById('project-'+id), f=n.querySelector('iframe')
        return n.dataset.phase==='build' && f.contentWindow.scrollY===0 &&
          [...f.contentDocument.querySelectorAll('[data-ev-part]')].some(el=>Number(el.style.getPropertyValue('--ev-step'))<.9)
      },slug)
      await assertSameVisibleCrew()
    }else{
      assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentDocument.documentElement.hasAttribute('data-ev-motion')),false)
      await scene.getByRole('button',{name:'Preview next section'}).click()
      await p.waitForFunction(([id,y])=>Math.abs(document.getElementById('project-'+id).querySelector('iframe').contentWindow.scrollY-y)<3,[slug,details.preview])
      await scene.getByRole('button',{name:'Return to original hero'}).click()
      assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentWindow.scrollY),0)
    }
    await scene.getByRole('link',{name:slug==='quisqueya'?'Visit GitHub':'Visit site'}).waitFor()
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  assert.deepEqual(await p.locator('[data-original-project]').evaluateAll(nodes=>nodes.map(n=>n.clientHeight)),reservedTracks,'loading previews must not shift chapter anchors')
  await p.locator('#project-kitty').getByRole('link',{name:'Next',exact:true}).click()
  assert.equal(await p.evaluate(()=>document.activeElement.id),'project-proagents')
  assert.equal(await p.evaluate(()=>location.hash),'#project-proagents')
  const story=p.locator('#notes')
  await story.getByRole('heading',{name:'Still building.',exact:true}).waitFor()
  assert.equal(await story.getByRole('link',{name:/Read my manifesto/}).getAttribute('href'),'https://github.com/EnzoVezzaro/EnzoVezzaro/blob/main/MANIFIESTO.md')
  assert.equal(await p.locator('#hero').getByRole('link',{name:/Why I build/}).getAttribute('href'),'#notes')
  const footer=p.locator('#contact')
  await footer.scrollIntoViewIfNeeded()
  await footer.getByRole('heading',{name:"Let's Build together",exact:true}).waitFor()
  assert.equal(await footer.locator('a').first().getAttribute('href'),'mailto:enzo-vezzaro@live.it')
  assert.equal(await footer.locator('[data-footer-agent]').count(),10)
  assert.equal(await logo.count(),1)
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
    for(const row of [['desktop',1440,900,'no-preference'],['phone',390,844,'no-preference'],['reduced',390,844,'reduce'],['small',320,740,'no-preference']])await check(b,...row)
    const p=await b.newPage()
    for(const route of ['/llms.txt','/projects','/articles'])assert((await p.request.get(base+route)).ok())
    console.log('Existing routes PASS')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
