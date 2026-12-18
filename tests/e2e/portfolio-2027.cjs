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
const visibleMarks=`(()=>{
  const seen=el=>{ if(!el) return false; const r=el.getBoundingClientRect(), cs=getComputedStyle(el)
    return r.width>1 && r.height>1 && cs.visibility==='visible' && r.right>0 && r.bottom>0 && r.left<innerWidth && r.top<innerHeight }
  return [...document.querySelectorAll('img[src*="enzo-companion"]')].filter(seen).length
})()`
// The real artwork starts in the header socket; the hero takes over behind its ledge.
async function logoOrigin(p,width,height,name){
  await p.evaluate(()=>{
    window.__logoFrames=[]
    const center=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}}
    const shown=el=>!!el && getComputedStyle(el).visibility==='visible' && el.getBoundingClientRect().width>1
    function sample(at){
      const socket=document.querySelector('[data-logo-origin]'), img=socket?.querySelector('img')
      const solid=document.querySelector('[data-logo-solid]'), tracker=solid?.parentElement
      const plate=document.querySelector('#plate')
      if(socket) window.__logoFrames.push({ at,
        assembling: [...document.querySelectorAll('[data-assemble]')].filter(el=>{
          const cut=parseFloat(el.style.getPropertyValue('--cut'))
          return cut>0 && cut<100 && el.getBoundingClientRect().width>0
        }).length, socket:center(socket), loaded:img?.naturalWidth > 0, socketImg:shown(img),
        coin:tracker&&shown(tracker)&&tracker.closest('[data-logo-ready]')?center(tracker):null,
        clip:tracker?.style.clipPath,yaw:parseFloat(solid?.style.transform.split("rotateY(")[1]), plate:plate&&center(plate), mode:plate?.dataset.logoMode??null })
      if(window.__logoFrames.length<900) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await p.waitForFunction(()=>document.querySelector('[data-logo-origin] img'))
  const brand=p.locator('#navigation').getByRole('link',{name:'Enzo Vezzaro, back to top'})
  assert.equal(await brand.getAttribute('href'),'#hero')
  assert.equal(await p.locator('#brand-home svg').count(),0,'no generic monogram in the header')
  assert(await brand.evaluate(el=>el.closest('[inert]')?.getBoundingClientRect().bottom >= innerHeight),
    'the new background fills the screen before the remaining sections mount')
  await p.waitForFunction(()=>{
    const cover=document.querySelector('[data-revealing]')
    return cover && document.querySelector('main h1')?.textContent==='Enzo Vezzaro.' &&
      parseFloat(getComputedStyle(cover).clipPath.split('(')[1]) > 54 &&
      parseFloat(getComputedStyle(cover).clipPath.split('(')[1]) < innerWidth
  })
  const box=await brand.boundingBox()
  assert(box.width>=44 && box.height>=44,'home link keeps a 44px target')
  await p.waitForFunction(()=>document.querySelector('[data-logo-companion]')?.dataset.logoMode==='launch')
  await p.waitForFunction(()=>['rest','dock','drift'].includes(document.querySelector('[data-logo-companion]')?.dataset.logoMode),null,{timeout:25000})
  await p.waitForTimeout(250)
  const frames=await p.evaluate(()=>window.__logoFrames)
  assert(frames.some(f=>f.assembling>=2),'multiple hero elements are built in parallel')
  const started=frames.findIndex(f=>f.coin)
  assert(frames[0].loaded,'the illustration is ready on the first reveal frame')
  assert(started>0,'the mark must be sampled before and during launch')
  assert(frames.slice(0,started).some(f=>f.socketImg),'the original artwork sits in the socket before launch')
  const first=frames[started]
  const after=frames.slice(started)
  const rise=after.filter(f=>f.mode==='launch')
  assert(after.every(f=>f.coin && !f.socketImg),'no duplicate while the plate owns the mark')
  assert(first.coin.y-first.coin.h/2 >= first.plate.y+first.plate.h*.4,'starts below the lip')
  assert(rise.every(f=>f.clip && Math.abs(f.coin.x-f.plate.x)<4),'clipped vertical reveal')
  assert(rise.some(f=>f.yaw<-8) && rise.some(f=>f.yaw>6),'glance left and sweep right')
  const peak=Math.max(...rise.map(f=>(f.plate.y-f.coin.y)/f.coin.h))
  assert(peak>.025 && peak<.07,'soft overshoot')
  assert(rise.at(-1).at-first.at>1200 && !after.at(-1).clip,'settles and releases the clip')
  const last=after[after.length-1]
  assert(Math.abs(last.coin.x-last.plate.x)<last.plate.w*.2 && Math.abs(last.coin.y-last.plate.y)<last.plate.h*.2,'it lands in the hero plate')
  assert.equal(await p.evaluate(visibleMarks),1,'exactly one visible logo once landed')
  const layers=await p.evaluate(()=>{
    const z=el=>Number(getComputedStyle(el).zIndex)||0
    const coin=z(document.querySelector('[data-logo-solid]').parentElement)
    return {coin,header:z(document.querySelector('#navigation')),name:[...document.querySelectorAll('#hero-title b')].map(z)}
  })
  assert(layers.header>layers.coin && layers.name.every(n=>n>layers.coin),'header and name stay above the traveling mark')
}
// At rest, the mark may never sit on a control or on copy outside the hero.
async function assertCoinClear(p,label){
  await p.waitForFunction(()=>['rest','dock','roam'].includes(document.querySelector('[data-logo-companion]')?.dataset.logoMode))
  const hits=await p.evaluate(()=>{
    const coin=document.querySelector('[data-logo-solid]').getBoundingClientRect()
    const pad=2, c={l:coin.left+pad,t:coin.top+pad,r:coin.right-pad,b:coin.bottom-pad}
    const text=el=>{const range=document.createRange();range.selectNodeContents(el);return [...range.getClientRects()]}
    return [...document.querySelector('#navigation').parentElement.querySelectorAll('a, button, summary, h2, h3, p, pre, #contact small')]
      .filter(el=>!el.closest('#hero,[aria-hidden="true"]') && getComputedStyle(el).visibility==='visible')
      .filter(el=>(/^(A|BUTTON|SUMMARY)$/.test(el.tagName)?[el.getBoundingClientRect()]:text(el))
        .some(r=>r.width>0 && r.left<c.r && r.right>c.l && r.top<c.b && r.bottom>c.t))
      .map(el=>el.tagName+':'+el.textContent.trim().slice(0,32))
  })
  assert.deepEqual(hits,[],label+': the logo must not cover controls or copy')
}
async function check(browser,name,width,height,reducedMotion,touch=false){
  const p=await browser.newPage({viewport:{width,height},reducedMotion,hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const button=name=>p.getByRole('button',{name,exact:true})
  const shot=label=>p.screenshot({path:where+'/'+name+'-'+label+'.png'})
  await p.goto(base+'/',{waitUntil:'domcontentloaded',timeout:30000})
  await p.evaluate(()=>document.fonts.ready)
  const classic = require('../../content/index/hero.json')
  const original=[classic.header.name, classic.header.usp]
  const heroCopy = require('../../content/index/hero-2027.json')
  const message = heroCopy.paragraph+' '+heroCopy.punchline
  assert((await p.locator('main').textContent()).includes(classic.paragraph))
  assert.deepEqual(await p.locator('h1').allTextContents(), original)
  if(touch)await button('View 2027 edition').tap()
  else await button('View 2027 edition').press('Enter')
  const expectCursors=reducedMotion==='no-preference'
  // The intro must reuse the persistent three-arrow set: no second labeled crew.
  let introCursors=null
  if(expectCursors){
    const layer=p.locator('[data-card-cursors]')
    await layer.waitFor()
    assert.equal(await layer.locator('[data-card-cursor]').count(),3)
    assert.equal(await p.locator('[data-agent]').count(),0,'the intro uses the persistent cursors, not a second labeled set')
    introCursors=await p.evaluateHandle(()=>Array.from(document.querySelectorAll('[data-card-cursor]')))
  }else assert.equal(await p.locator('[data-card-cursors]').count(),0,'no cursor layer under reduced motion')
  if(reducedMotion==='no-preference')await logoOrigin(p,width,height,name)
  await button('Replay intro').waitFor()
  if(expectCursors)assert(await introCursors.evaluate(nodes=>nodes.every(n=>n.isConnected && Number(getComputedStyle(n).opacity)>.9)),'the same cursors survive the intro handoff without a reset')
  assert.equal(await p.locator('#hero-title').evaluate(n=>n===document.activeElement),true)
  const tagline = p.locator('[data-assemble="tagline"]')
  assert.equal(await tagline.textContent(), require('../../content/index/hero-2027.json').tagline)
  assert(await tagline.evaluate(el => {
    const r = el.getBoundingClientRect()
    return r.top >= document.querySelector('#hero-title').getBoundingClientRect().bottom &&
      r.right <= innerWidth && r.bottom <= document.querySelector('#links').getBoundingClientRect().top
  }), 'tagline fits below the name and above the links')
  assert.equal(await p.locator('#plate canvas').count(),0)
  assert.equal(await p.locator('#intro').textContent(),message)
  const ground=await p.locator('#hero').evaluate(n=>getComputedStyle(n.parentElement.parentElement).backgroundColor)
  assert.equal(ground,'rgb(12, 12, 15)')
  const logo=p.locator('[data-logo-companion]')
  await logo.waitFor()
  assert(await logo.locator('img').first().evaluate(async img=>{await img.decode();return img.naturalWidth===460}))
  const solid=await logo.locator('[data-logo-solid]').elementHandle()
  assert.equal(await p.locator('#hero #plate [data-logo-solid]').count(),1)
  assert.equal(await p.locator('[data-logo-solid]').count(),1)
  if(reducedMotion==='no-preference')await p.waitForFunction(()=>document.querySelector('[data-logo-companion]')?.dataset.logoSection==='hero')
  const initial=await solid.evaluate(n=>({width:n.getBoundingClientRect().width,pose:getComputedStyle(n).transform}))
  const fit=await logo.evaluate(plate=>{
    const r=plate.querySelector('[data-logo-solid]').getBoundingClientRect()
    const ratio=r.width/plate.getBoundingClientRect().width
    const clear=[...document.querySelectorAll('#hero-title b,#navigation nav a')].every(el=>{
      const range=document.createRange()
      range.selectNodeContents(el)
      const b=range.getBoundingClientRect()
      return b.bottom<=r.top || b.top>=r.bottom || b.right<=r.left || b.left>=r.right
    })
    return ratio>.64 && ratio<.86 && clear && r.top>=0 && r.bottom<=innerHeight
  })
  assert(fit,'hero logo fills its reserved space without crossing the name or navigation')
  if(reducedMotion==='no-preference')assert.match(initial.pose,/matrix3d/)
  else assert.equal(initial.pose,'none')
  assert.equal(await logo.evaluate(n=>getComputedStyle(n).pointerEvents),'none')
  assert.equal(await p.evaluate(visibleMarks),1,'one visible logo at rest, never a duplicate in the header')
  assert.equal(await p.locator('[data-logo-origin]').getAttribute('data-handed-off'),'')
  assert.deepEqual(await p.locator('#navigation nav a').allTextContents(),['About','HSTACK','Work','Contact'])
  const chapters=p.getByRole('navigation',{name:'Chapters'})
  assert(await chapters.evaluate(el=>{
    const row=el.firstElementChild.offsetHeight
    return el.children.length===9 && [...el.children].every(link=>document.getElementById(link.hash.slice(1))) &&
      el.clientHeight===3*row && el.scrollHeight>el.clientHeight &&
      getComputedStyle(el).overflowY==='auto'
  }),'the hero menu shows three rows and scrolls to all nine chapters')
  if(process.env.PORTFOLIO_LOGO_ONLY==='1'){
    if(expectCursors){
      await p.mouse.move(width-1,1)
      await p.waitForTimeout(950)
      const [yaw,pitch]=await solid.evaluate(el=>el.style.transform.match(/-?[\d.]+(?=deg)/g).map(Number))
      assert(Math.abs(yaw)<=10 && Math.abs(pitch)<=6)
      assert(touch ? Math.abs(yaw)<1 && Math.abs(pitch)<1 : yaw>8 && pitch>4)
      await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
      await p.waitForTimeout(950)
      assert(await solid.evaluate(el=>Math.abs(parseFloat(el.style.transform.slice(8)))<1))
    }
    assert.deepEqual(errors,[])
    await shot('logo')
    await p.close()
    console.log(name,'hero PASS')
    return
  }
  // Story → HSTACK → Work: the featured project is the hinge between them.
  assert(await p.evaluate(()=>{
    const top=id=>document.getElementById(id).getBoundingClientRect().top
    return top('notes')<top('hstack') && top('hstack')<top('work') && top('work')<top('activism') && top('activism')<top('teaching') && top('teaching')<top('contact')
  }),'HSTACK sits between the story and the work')
  assert(await p.locator('#hero').evaluate(hero=>{
    const logoLayer=Number(getComputedStyle(hero.querySelector('[data-logo-solid]').parentElement).zIndex);
    return [...hero.querySelectorAll('h1 b')].every(line=>Number(getComputedStyle(line).zIndex)>logoLayer);
  }),'the traveling logo must not cover either line of the name')
  assert.doesNotMatch(await p.locator('main').innerText(), /how the cursors work|I scripted the three cursors|watch the crew/i)
  assert.equal(await p.locator('#notes details').count(),0)
  await shot('restored-hero')
  const reel = p.locator('[data-assemble="film"]')
  assert.deepEqual(await reel.locator('a').evaluateAll(links=>links.map(el=>el.hash)), projects.map(([slug])=>'#project-'+slug))
  assert(await p.locator('#brand-home').evaluate(el=>el.innerText.trim().length>0 && getComputedStyle(el.firstElementChild,'::after').content==='none'))
  await reel.getByRole('button',{name:'Next project preview'}).click()
  await p.waitForFunction(()=>document.querySelector('[data-assemble="film"] [aria-live]').textContent==='ProAgents')
  await reel.getByRole('button',{name:'Previous project preview'}).click()
  await p.waitForFunction(()=>document.querySelector('[data-assemble="film"] [aria-live]').textContent==='Kitty Game Composer')
  await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
  const reservedTracks=await p.locator('[data-original-project]').evaluateAll(nodes=>nodes.map(n=>n.clientHeight))
  // Track the original nodes through the first jump, lazy mounts and reverse scroll.
  // A delayed visibility check misses agents carried away by the previous chapter.
  if(expectCursors)await introCursors.evaluate(nodes=>{
    window.__cursorJourney={frames:0,misses:0,maxStep:0,edits:0,trails:0}
    const previous=new Map()
    const sample=()=>{
      const journey=window.__cursorJourney
      if(!journey)return
      journey.frames++
      if(document.querySelector('[data-cursor-edit]'))journey.edits++
      for(const node of nodes){
        if(node.dataset.cursorTask==='inspect' && !node.previousElementSibling.hidden)journey.trails++
        const r=node.getBoundingClientRect()
        const last=previous.get(node)
        if(last)journey.maxStep=Math.max(journey.maxStep,Math.hypot(r.x-last.x,r.y-last.y))
        previous.set(node,r)
        if(!node.isConnected || !r.width || r.left<0 || r.top<0 ||
           r.left>=innerWidth || r.top>=innerHeight || Number(getComputedStyle(node).opacity)<.9)
          journey.misses++
      }
      requestAnimationFrame(sample)
    }
    sample()
  })
  // Jump over previews before their underlying documents have loaded.
  await p.locator('#navigation').getByRole('link',{name:'Contact'}).click()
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
  await p.locator('#navigation').getByRole('link',{name:'HSTACK',exact:true}).click()
  await p.waitForFunction(()=>location.hash==='#hstack' && document.activeElement?.id==='hstack')
  const hstack=p.locator('#hstack')
  await hstack.getByRole('heading',{name:'HSTACK.',exact:true}).waitFor()
  assert(await hstack.evaluate(n=>{const r=n.getBoundingClientRect();return r.top<innerHeight*.5 && r.bottom>0}),'the HSTACK anchor lands on the chapter')
  assert.equal(await hstack.getByRole('link',{name:/See HSTACK on GitHub/}).getAttribute('href'),'https://github.com/EnzoVezzaro/hstack')
  for(const name of ['How it works','Make it yours']) await hstack.getByRole('heading',{name}).waitFor()
  assert.equal(await hstack.locator('pre').textContent(),'npx skills add EnzoVezzaro/hstack')
  assert.equal(await hstack.getByRole('link',{name:/Setup guide/}).getAttribute('href'),'https://github.com/EnzoVezzaro/hstack#quick-start')
  await shot('hstack-open')
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__copied=text}}}))
  if(touch)await button('Copy command').tap()
  else await button('Copy command').press('Enter')
  await button('Copied').waitFor()
  assert.equal(await p.evaluate(()=>window.__copied),await hstack.locator('pre').textContent())
  assert(await hstack.evaluate(n=>[...n.querySelectorAll('h2,h3,p,pre,a,button')].every(el=>el.scrollWidth<=el.clientWidth+1 || getComputedStyle(el).overflowX!=='visible')),'no clipped HSTACK text')
  assert(await hstack.evaluate(n=>[...n.querySelectorAll('a,button')].every(el=>el.offsetHeight>=24)))
  if(reducedMotion==='no-preference'){
    // A heading is typed as it crosses the lower edge, and restored on exit.
    await p.evaluate(()=>{
      const title=document.querySelector('#notes h2')
      scrollBy({top:title.getBoundingClientRect().top-innerHeight+Math.min(240,innerHeight*.26)*.5,behavior:'instant'})
    })
    await p.waitForFunction(()=>document.querySelector('#notes h2[data-cursor-edit="type"]')?.style.clipPath &&
      document.querySelector('[data-card-cursor][data-cursor-task="build"]')!==null)
    await shot('story-typing')
    // Flow into and out of the hinge: story dock, HSTACK dock, Work dock.
    for(const [id,chapter] of [['notes','notes'],['hstack','hstack'],['work','work']]){
      await p.evaluate(k=>{const n=document.getElementById(k).querySelector('[data-logo-dock]');scrollTo({top:scrollY+n.getBoundingClientRect().top-innerHeight*.35,behavior:'instant'})},id)
      await p.waitForFunction(k=>document.querySelector('[data-logo-companion]').dataset.logoSection===k,chapter)
      await assertCoinClear(p,name+' '+id)
      if(id==='hstack')await shot('hstack-feature')
    }
    assert.equal(await p.locator('#notes h2').evaluate(n=>n.style.clipPath),'')
    // Reverse scrubbing returns the one mark to the hero plate.
    await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
    await p.waitForFunction(()=>document.querySelector('[data-logo-companion]').dataset.logoSection==='hero')
    await p.waitForFunction(()=>{const c=document.querySelector('[data-logo-solid]').getBoundingClientRect(),pl=document.querySelector('#plate').getBoundingClientRect()
      return Math.abs(c.left+c.width/2-(pl.left+pl.width/2))<pl.width*.2 && Math.abs(c.top+c.height/2-(pl.top+pl.height/2))<pl.height*.2})
    assert.equal(await p.evaluate(visibleMarks),1)
  }else await shot('hstack-feature')

  // CardCursors imported from AI Garage NYC: three label-free arrows over a
  // visible preview, at every width with motion allowed.
  const cursorLayer=p.locator('[data-card-cursors]')
  const cursorMarks=cursorLayer.locator('[data-card-cursor]')
  if(expectCursors){
    await cursorLayer.waitFor()
    assert.equal(await cursorMarks.count(),3)
    assert.equal(await cursorLayer.getAttribute('aria-hidden'),'true')
    assert.equal(await cursorLayer.evaluate(n=>getComputedStyle(n).pointerEvents),'none')
    assert.equal(await cursorMarks.evaluateAll(nodes=>nodes.every(n=>!n.textContent.trim() && !!n.querySelector('svg path'))),true,'cursors are plain arrows without labels')
  }else assert.equal(await cursorLayer.count(),0,'no cursor layer under reduced motion')
  assert.equal(await p.locator('[data-original-crew],[data-original-agent],[data-guide],[data-caret]').count(),0,'the previous labeled project cursor crew is gone')
  async function assertVisibleCardCursors(){
    if(!expectCursors)return
    await p.waitForFunction(()=>{
      const zone=[...document.querySelectorAll('[data-project-viewport]')].find(z=>{const r=z.getBoundingClientRect();return r.bottom>60&&r.top<innerHeight-60})
      if(!zone)return false
      const r=zone.getBoundingClientRect()
      return [...document.querySelectorAll('[data-card-cursor]')].some(n=>{
        const m=/translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(n.style.transform)
        if(!m)return false
        const x=Number(m[1]),y=Number(m[2])
        return Number(getComputedStyle(n).opacity)>.9 && x>=r.left && x<=r.right && y>=r.top && y<=r.bottom
      })
    },null,{timeout:12000})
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
        preview:Number(n.dataset.previewDistance)}
    })
    assert.match(details.sourceHeading,expected)
    assert.equal(details.scripts,0)
    assert.equal(details.sandbox,'allow-same-origin')
    assert.equal(details.bad,0)
    assert.deepEqual(details.external,[])
    assert(details.sourceHeight>details.h*2)
    assert(details.h<height && details.h>height-124,'the preview and the navigation occupy separate rows')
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

    if(reducedMotion==='no-preference'){
      const startY=await p.evaluate(()=>scrollY)
      assert(await scene.evaluate(n=>Math.abs(n.clientHeight-n.firstElementChild.clientHeight)<2),'no extra scroll track')
      await p.waitForFunction(id=>document.getElementById('project-'+id).dataset.phase==='done',slug)
      assert.equal(await p.evaluate(()=>scrollY),startY,'the page stays in place during assembly')
      assert(await scene.evaluate(n=>{
        const doc=n.querySelector('iframe').contentDocument
        return !doc.querySelector('[data-ev-active]') &&
          [...doc.querySelectorAll('[data-ev-part],[data-ev-work]')].every(el=>
            Number(el.style.getPropertyValue('--ev-step'))===1 &&
            !el.style.clipPath && !el.style.translate && !el.style.scale && !el.style.rotate)
      }),slug+' must finish every edit without scrolling')
      await assertVisibleCardCursors()
      await p.waitForFunction(id=>document.querySelector('#plate').dataset.logoSection===id,slug)
      await assertCoinClear(p,name+' '+slug)
      if(slug==='proagents')assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentDocument.querySelector('.pa-hero__lede').dataset.evPart),'caption')
      if(slug==='kitty'){
        const paths=await introCursors.evaluate(async nodes=>{
          const start=nodes.map(n=>n.getBoundingClientRect())
          const moved=nodes.map(()=>0)
          const started=performance.now()
          do {
            await new Promise(requestAnimationFrame)
            nodes.forEach((n,i)=>{
              const r=n.getBoundingClientRect()
              moved[i]=Math.max(moved[i],Math.hypot(r.x-start[i].x,r.y-start[i].y))
            })
          }while(performance.now()-started<1800)
          return moved
        })
        assert(paths.every(d=>d>3),'each cursor moves after assembly: '+paths)
      }
      if(name==='desktop'||slug==='kitty')await shot(slug+'-original')
    }else{
      assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentDocument.documentElement.hasAttribute('data-ev-motion')),false)
    }
    await scene.getByRole('button',{name:'Preview next section'}).click()
    await p.waitForFunction(([id,y])=>Math.abs(document.getElementById('project-'+id).querySelector('iframe').contentWindow.scrollY-y)<3,[slug,details.preview])
    await scene.getByRole('button',{name:'Return to original hero'}).click()
    assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentWindow.scrollY),0)
    await scene.getByRole('link',{name:slug==='quisqueya'?'View on GitHub':'Visit site'}).waitFor()
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  assert.deepEqual(await p.locator('[data-original-project]').evaluateAll(nodes=>nodes.map(n=>n.clientHeight)),reservedTracks,'loading previews must not shift chapter anchors')
  await p.locator('#project-kitty').getByRole('link',{name:'Next',exact:true}).click()
  assert.equal(await p.evaluate(()=>document.activeElement.id),'project-proagents')
  assert.equal(await p.evaluate(()=>location.hash),'#project-proagents')
  const story=p.locator('#notes')
  await story.getByRole('heading',{name:'Writing code was never the whole job.',exact:true}).waitFor()
  assert.equal(await story.getByRole('link',{name:/Read my manifesto/}).getAttribute('href'),'https://github.com/EnzoVezzaro/EnzoVezzaro/blob/main/MANIFIESTO.md')
  assert.equal(await p.locator('#hero').getByRole('link',{name:/Why I build/}).getAttribute('href'),'#notes')
  await p.locator('#project-garage').getByRole('link',{name:'Next',exact:true}).click()
  await p.waitForFunction(()=>location.hash==='#github' && document.activeElement.id==='github')
  const mosaic=p.locator('#github [data-logo-exclusion]')
  await mosaic.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const mona=mosaic.locator('canvas')
  const still=mosaic.locator('img')
  if(expectCursors){
    await mona.waitFor()
    assert(!await still.isVisible(),'the moving Mona replaces her fallback')
    const start=await mona.boundingBox()
    await p.waitForFunction(x=>Math.abs(document.querySelector('#github [data-logo-exclusion] canvas')
      .getBoundingClientRect().left-x)>10,start.x)
  }else{
    await still.evaluate(img=>img.decode())
    assert(await still.isVisible() && !await mona.isVisible(),'reduced motion shows the static Mona')
  }
  assert(await mosaic.evaluate(grid=>{
    const r=grid.getBoundingClientRect()
    const art=grid.querySelector('canvas').getBoundingClientRect()
    return art.width>0 && art.left>=r.left && art.right<=r.right+1 && art.top>=r.top && art.bottom<=r.bottom
  }),'Mona stays inside the GitHub mosaic')
  await p.locator('#hero a[href="#activism"]').evaluate(link=>link.click())
  await p.waitForFunction(()=>location.hash==='#activism' && document.activeElement.id==='activism')
  const activism=p.locator('#activism')
  if(expectCursors){
    await p.waitForFunction(()=>document.querySelector('#plate').dataset.logoSection==='activism')
    await p.waitForFunction(()=>document.querySelectorAll('[data-card-cursor][data-smoking]').length===3)
    assert(await cursorMarks.evaluateAll(async nodes=>{
      const plumes=nodes.map(n=>n.querySelector('canvas'))
      const sample=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
      const before=plumes.map(sample)
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      return plumes.every((c,i)=>{
        const pixels=sample(c)
        if(!nodes[i].querySelector('svg').getAnimations().length || !c.offsetWidth) return false
        // Every row from the tip to the diffuse upper quarter must carry smoke.
        for(let y=c.height-1;y>=c.height/4;y--){
          const row=pixels.subarray(y*c.width*4,(y+1)*c.width*4)
          if(!row.some((v,k)=>k%4===3 && v>5))return false
        }
        return pixels.some((v,k)=>v!==before[i][k])
      })
    }),'each swaying cursor emits a continuous moving plume in Cannabis reform')
    await assertCoinClear(p,name+' activism')
  }
  assert.equal(await activism.getByRole('link').count(),6)
  assert.equal(await activism.getByRole('link',{name:'Read the paper (in Spanish)'}).getAttribute('href'),'https://zenodo.org/records/20976242')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  const teaching=p.locator('#teaching')
  await p.locator('#hero a[href="#teaching"]').evaluate(link=>link.click())
  await p.waitForFunction(()=>location.hash==='#teaching' && document.activeElement.id==='teaching')
  await teaching.locator('img').evaluate(img=>img.decode())
  await teaching.getByRole('heading',{name:'AI Maker Lab'}).waitFor()
  if(expectCursors){
    await p.waitForFunction(()=>document.querySelector('#plate').dataset.logoSection==='teaching')
    await assertCoinClear(p,name+' teaching')
    assert.equal(await cursorLayer.locator('[data-smoking]').count(),0)
  }
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
  await shot('teaching')
  const footer=p.locator('#contact')
  await footer.evaluate(el=>el.scrollIntoView({block:'end',behavior:'instant'}))
  const contactLinks=footer.getByRole('navigation',{name:'Contact links'})
  assert.deepEqual(await contactLinks.locator('a').evaluateAll(links=>links.map(a=>a.href)),
    ['https://github.com/EnzoVezzaro','https://www.linkedin.com/in/enzo-vezzaro/'])
  await footer.getByRole('heading',{name:"Let's build something together.",exact:true}).waitFor()
  assert.equal(await footer.locator('a').first().getAttribute('href'),'mailto:enzo-vezzaro@live.it')
  assert.equal(await footer.locator('[data-footer-agent]').count(),0,'the footer keeps the original crew without a second set')
  if(reducedMotion==='no-preference'){
    await p.waitForFunction(()=>document.querySelector('[data-logo-companion]')?.dataset.logoSection==='contact')
    await p.waitForFunction(()=>document.querySelector('#plate').dataset.logoMode==='roam')
    // The classroom and the footer both use the normal cursors.
    assert(await cursorMarks.evaluateAll(nodes=>{
      const boundary=document.querySelector('#activism').getBoundingClientRect().bottom
      return nodes.every(n=>n.hasAttribute('data-smoking')===(n.getBoundingClientRect().top+2<boundary))
    }),'each cursor stops smoking when its tip crosses into the footer')
    await assertCoinClear(p,name+' footer')
    const start=await solid.boundingBox()
    await p.waitForFunction(y=>Math.abs(document.querySelector('[data-logo-solid]').getBoundingClientRect().top-y)>20,start.y)
    await assertCoinClear(p,name+' moving footer')
  }else assert.equal(await logo.getAttribute('data-logo-ready'),null)
  assert.equal(await p.locator('#project-garage').getByRole('link',{name:'Next',exact:true}).getAttribute('href'),'#github')
  assert(await solid.evaluate(n=>n.isConnected))
  if(expectCursors){
    const journey=await p.evaluate(()=>{
      const result=window.__cursorJourney
      delete window.__cursorJourney
      return result
    })
    console.log(name,'cursor journey',journey)
    assert.equal(journey.trails,0,'roaming cursors leave no lines')
    assert(journey.frames>0 && journey.misses===0,'all three original arrows must stay in view throughout the journey')
    assert(journey.maxStep>0 && journey.maxStep<Math.hypot(width,height)*.15,'the crew moves without jumping between chapters')
    assert(journey.edits>0,'the crew works on real page elements outside the previews')
    await footer.locator('a').first().focus()
    await p.waitForFunction(()=>!!document.querySelector('[data-card-cursor][data-cursor-task="follow"]'))
    const positions=()=>introCursors.evaluate(nodes=>nodes.map(n=>n.style.transform))
    const initialPositions=await positions()
    await p.waitForFunction(old=>[...document.querySelectorAll('[data-card-cursor]')].every((n,i)=>n.style.transform!==old[i]),initialPositions)
  }else assert.equal(await cursorLayer.count(),0)
  assert.equal(await footer.getByRole('button',{name:/cursor motion/i}).count(),0)
  await shot('restored-footer')
  // The quiet home affordance: the socket link returns to the top of the edition.
  await p.locator('#navigation').getByRole('link',{name:'Enzo Vezzaro, back to top'}).evaluate(n=>n.scrollIntoView())
  await p.locator('#navigation').getByRole('link',{name:'Enzo Vezzaro, back to top'}).click()
  await p.waitForFunction(()=>location.hash==='#hero' && document.activeElement?.id==='hero')
  await button('Classic portfolio').click()
  assert.deepEqual(await p.locator('h1').allTextContents(),original)
  // A fresh visit tests the ordinary top-to-bottom journey independently of
  // the hash jumps above. No additional wheel event may be needed per project.
  if(name==='desktop'||name==='phone'){
    await button('View 2027 edition').click()
    await button('Skip animation').click()
    await button('Replay intro').waitFor()
    for(const [slug] of projects){
      const project=p.locator('#project-'+slug)
      const result=await project.evaluate(async n=>{
        n.scrollIntoView({behavior:'instant',block:'start'})
        const y=scrollY
        let working=false, intermediate=false, overlap=false
        const started=performance.now()
        while(n.dataset.phase!=='done' && performance.now()-started<12000){
          await new Promise(requestAnimationFrame)
          if(!n.hasAttribute('data-stage-ready'))continue
          const doc=n.querySelector('iframe').contentDocument
          const value=Number(n.querySelector('[data-project-rail] i').style.getPropertyValue('--scene-progress'))
          if(value>0 && value<1){
            for(const el of doc.querySelectorAll('[data-ev-part][data-ev-active]')){
              const step=Number(el.style.getPropertyValue('--ev-step'))
              if(step<=0 || step>=1)continue
              const style=doc.defaultView.getComputedStyle(el)
              if(style.opacity!=='1' || el.style.opacity)throw Error(n.id+' faded '+el.dataset.evPart)
              if(el.style.clipPath || el.style.translate || el.style.scale)intermediate=true
            }
          }
          if(document.querySelector('[data-cursor-task="preview"]'))working=true
          if(n.id==='project-kitty'){
            const [a,b]=[...doc.querySelectorAll('.hero .btn-row a')].map(el=>el.getBoundingClientRect())
            if(a && b && a.right>b.left+1 && a.bottom>b.top+1)overlap=true
          }
        }
        return {working,intermediate,overlap,stationary:y===scrollY,phase:n.dataset.phase,
          premature:['build','done'].includes(n.nextElementSibling?.dataset.phase)}
      })
      assert.deepEqual(result,{working:true,intermediate:true,overlap:false,stationary:true,phase:'done',premature:false},slug+' viewport build')
      await shot(slug+'-complete')
      console.log(name,slug,'automatic build PASS')
    }
    await p.locator('#project-kitty').evaluate(n=>n.scrollIntoView({behavior:'instant'}))
    assert.equal(await p.locator('#project-kitty').getAttribute('data-phase'),'done')
  }
  assert.deepEqual(errors,[])
  console.log(name+' PASS')
  await p.close()
}
;(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE||undefined,args:['--no-sandbox',
    // Headless Chrome has no GPU; give the classic page's WebGL theme a software context like a real browser.
    '--disable-gpu-compositing','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    const rows=[['desktop',1440,900,'no-preference'],['tablet',820,1180,'no-preference',true],['phone',390,844,'no-preference',true],
      ['small',320,640,'no-preference',true],['reduced',390,844,'reduce']]
    for(const row of rows.filter(r=>!process.env.PORTFOLIO_ROWS||process.env.PORTFOLIO_ROWS.split(',').includes(r[0])))await check(b,...row)
    const p=await b.newPage()
    for(const route of ['/llms.txt','/projects','/articles'])assert((await p.request.get(base+route)).ok())
    console.log('Existing routes PASS')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
