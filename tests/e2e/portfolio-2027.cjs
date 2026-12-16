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
// The real artwork starts in the header socket; the single 3D mark launches from it.
async function logoOrigin(p,width,height,name){
  await p.evaluate(()=>{
    window.__logoFrames=[]
    const center=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}}
    const shown=el=>!!el && getComputedStyle(el).visibility==='visible' && el.getBoundingClientRect().width>1
    function sample(at){
      const socket=document.querySelector('[data-logo-origin]'), img=socket?.querySelector('img')
      const solid=document.querySelector('[data-logo-solid]'), tracker=solid?.parentElement
      const plate=document.querySelector('#plate')
      if(socket) window.__logoFrames.push({ at, socket:center(socket), socketImg:shown(img),
        coin:tracker&&shown(tracker)&&tracker.closest('[data-logo-ready]')?center(solid):null,
        plate:plate&&center(plate), mode:plate?.dataset.logoMode??null })
      if(window.__logoFrames.length<900) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await p.waitForFunction(()=>document.querySelector('[data-logo-origin] img'))
  const brand=p.locator('#navigation').getByRole('link',{name:'Enzo Vezzaro, back to top'})
  assert.equal(await brand.getAttribute('href'),'#hero')
  assert.equal(await p.locator('#navigation svg').count(),0,'no generic monogram in the header')
  const box=await brand.boundingBox()
  assert(box.width>=44 && box.height>=44,'home link keeps a 44px target')
  await p.waitForFunction(()=>document.querySelector('[data-logo-companion]')?.dataset.logoMode==='launch')
  await p.waitForFunction(()=>['rest','dock','drift'].includes(document.querySelector('[data-logo-companion]')?.dataset.logoMode),null,{timeout:8000})
  await p.waitForTimeout(250)
  const frames=await p.evaluate(()=>window.__logoFrames)
  const started=frames.findIndex(f=>f.coin)
  assert(started>0,'the mark must be sampled before and during launch')
  assert(frames.slice(0,started).some(f=>f.socketImg),'the original artwork sits in the socket before launch')
  const first=frames[started]
  assert(Math.hypot(first.coin.x-first.socket.x,first.coin.y-first.socket.y)<4,'the 3D mark is born on the header socket')
  assert(Math.abs(first.coin.w-first.socket.w)<first.socket.w*.3,'it starts at the socket size')
  assert.equal(first.socketImg,false,'socket hands off in the same frame (no copy)')
  const after=frames.slice(started)
  assert(after.every(f=>f.coin && !f.socketImg),'one continuous mark: no pop, fade or copy during the launch')
  // A teleport would appear as one sampled step covering a large part of the route.
  // The eased launch moves in small steps; headless may drop a paint frame between samples.
  const path=Math.hypot(after.at(-1).coin.x-first.coin.x,after.at(-1).coin.y-first.coin.y)
  const steps=after.slice(1).map((f,i)=>Math.hypot(f.coin.x-after[i].coin.x,f.coin.y-after[i].coin.y))
  const duration=after.at(-1).at-first.at
  if(process.env.PORTFOLIO_DEBUG)console.log(after.map(f=>[Math.round(f.at),Math.round(f.coin.x),Math.round(f.coin.y),Math.round(f.coin.w),f.mode].join(' ')).join('\n'))
  if(process.env.PORTFOLIO_DEBUG)console.log(name,'launch path',Math.round(path),'max step',Math.max(...steps).toFixed(1),'duration',Math.round(duration),'samples',after.length)
  assert(Math.max(...steps)<path*.15,'the launch travels in eased steps, never a teleport')
  assert(duration>500,'the launch takes real travel time to cross the page')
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
  await p.waitForFunction(()=>['rest','dock'].includes(document.querySelector('[data-logo-companion]')?.dataset.logoMode))
  const hits=await p.evaluate(()=>{
    const coin=document.querySelector('[data-logo-solid]').getBoundingClientRect()
    const pad=2, c={l:coin.left+pad,t:coin.top+pad,r:coin.right-pad,b:coin.bottom-pad}
    const text=el=>{const range=document.createRange();range.selectNodeContents(el);return [...range.getClientRects()]}
    return [...document.querySelectorAll('.night a, .night button, .night summary, .night h2, .night h3, .night p, .night pre')]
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
  await p.goto(base+'/',{waitUntil:'networkidle'})
  const original=['Enzo Vezzaro.','Constantly evolving in the digital world.']
  assert.deepEqual(await p.locator('h1').allTextContents(), original)
  if(touch)await button('Run the 2027 rebuild').tap()
  else await button('Run the 2027 rebuild').press('Enter')
  const expectCursors=reducedMotion==='no-preference' && width>=720
  // The intro must reuse the persistent three-arrow set: no second labeled crew.
  let introCursor=null
  if(expectCursors){
    const layer=p.locator('[data-card-cursors]')
    await layer.waitFor()
    assert.equal(await layer.locator('[data-card-cursor]').count(),3)
    assert.equal(await p.locator('[data-agent]').count(),0,'the intro uses the persistent cursors, not a second labeled set')
    introCursor=await layer.locator('[data-card-cursor]').first().elementHandle()
  }else assert.equal(await p.locator('[data-card-cursors]').count(),0,'no cursor layer under reduced motion or below 720px')
  if(reducedMotion==='no-preference')await logoOrigin(p,width,height,name)
  await button('Replay the rebuild').waitFor()
  if(expectCursors)assert(await introCursor.evaluate(n=>n.isConnected && Number(getComputedStyle(n).opacity)>.9),'the same cursors survive the intro handoff without a reset')
  assert.equal(await p.locator('#hero-title').evaluate(n=>n===document.activeElement),true)
  assert.equal(await p.locator('#plate canvas').count(),0)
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
  assert.deepEqual(await p.locator('#navigation nav a').allTextContents(),['About','HSTACK','Work','Contact ↗'])
  // Story → HSTACK → Work: the featured project is the hinge between them.
  assert(await p.evaluate(()=>{
    const top=id=>document.getElementById(id).getBoundingClientRect().top
    return top('notes')<top('hstack') && top('hstack')<top('work') && top('work')<top('contact')
  }),'HSTACK sits between the story and the work')
  assert(await p.locator('#hero').evaluate(hero=>{
    const logoLayer=Number(getComputedStyle(hero.querySelector('[data-logo-solid]').parentElement).zIndex);
    return [...hero.querySelectorAll('h1 b')].every(line=>Number(getComputedStyle(line).zIndex)>logoLayer);
  }),'the traveling logo must not cover either line of the name')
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
  await p.locator('#navigation').getByRole('link',{name:'HSTACK',exact:true}).click()
  await p.waitForFunction(()=>location.hash==='#hstack' && document.activeElement?.id==='hstack')
  const hstack=p.locator('#hstack')
  await hstack.getByRole('heading',{name:'HSTACK.',exact:true}).waitFor()
  assert(await hstack.evaluate(n=>{const r=n.getBoundingClientRect();return r.top<innerHeight*.5 && r.bottom>0}),'the HSTACK anchor lands on the chapter')
  assert.equal(await hstack.getByRole('link',{name:/See HSTACK on GitHub/}).getAttribute('href'),'https://github.com/EnzoVezzaro/hstack')
  assert.match(await hstack.getByRole('link',{name:'commit 02ea8fe'}).getAttribute('href'),/EnzoVezzaro\.com\/commit\/02ea8fe6f60566ea2503c924cc89579509a6533b$/)
  await hstack.getByText('Illustrative walkthrough',{exact:true}).waitFor()
  assert.match(await hstack.locator('figcaption').textContent(),/not a recorded HSTACK run, and nothing on this page calls an AI model/)
  // All four steps stay readable without interacting or animating.
  const steps=hstack.getByRole('list',{name:'Walkthrough steps'}).getByRole('listitem')
  assert.equal(await steps.count(),4)
  for(const text of ['The preview deployed green','came back as the homepage’s HTML','one file, nothing else','on the new deploy'])
    assert(await hstack.getByText(text).first().isVisible(),text)
  const step=label=>hstack.getByRole('button',{name:new RegExp(label+'$')})
  if(touch)await step('Isolate').tap()
  else { await step('Reproduce').focus(); await p.keyboard.press('Tab'); await p.keyboard.press('Space') }
  assert.equal(await step('Isolate').getAttribute('aria-pressed'),'true')
  await hstack.getByText('200  content-type: text/html',{exact:false}).waitFor()
  await step('Verify').press('Enter')
  assert.equal(await step('Verify').getAttribute('aria-pressed'),'true')
  assert.equal(await step('Isolate').getAttribute('aria-pressed'),'false')
  await hstack.getByText('Show it working where it failed.',{exact:true}).waitFor()
  await hstack.getByText('content-type: application/javascript',{exact:false}).waitFor()
  assert(await hstack.evaluate(n=>[...n.querySelectorAll('h2,h3,p,pre,a,button')].every(el=>el.scrollWidth<=el.clientWidth+1 || getComputedStyle(el).overflowX!=='visible')),'no clipped HSTACK text')
  assert(await hstack.evaluate(n=>[...n.querySelectorAll('a,button')].every(el=>el.offsetHeight>=24)))
  if(reducedMotion==='no-preference'){
    // Flow into and out of the hinge: story dock, HSTACK dock, Work dock.
    for(const [id,chapter] of [['notes','notes'],['hstack','hstack'],['work','work']]){
      await p.evaluate(k=>{const n=document.getElementById(k).querySelector('[data-logo-dock]');scrollTo({top:scrollY+n.getBoundingClientRect().top-innerHeight*.35,behavior:'instant'})},id)
      await p.waitForFunction(k=>document.querySelector('[data-logo-companion]').dataset.logoSection===k,chapter)
      await assertCoinClear(p,name+' '+id)
      if(id==='hstack')await shot('hstack-feature')
    }
    // Reverse scrubbing returns the one mark to the hero plate.
    await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
    await p.waitForFunction(()=>document.querySelector('[data-logo-companion]').dataset.logoSection==='hero')
    await p.waitForFunction(()=>{const c=document.querySelector('[data-logo-solid]').getBoundingClientRect(),pl=document.querySelector('#plate').getBoundingClientRect()
      return Math.abs(c.left+c.width/2-(pl.left+pl.width/2))<pl.width*.2 && Math.abs(c.top+c.height/2-(pl.top+pl.height/2))<pl.height*.2})
    assert.equal(await p.evaluate(visibleMarks),1)
  }else await shot('hstack-feature')

  // CardCursors imported from AI Garage NYC: three label-free arrows over a
  // visible preview, only with motion allowed and a wide enough viewport.
  const cursorLayer=p.locator('[data-card-cursors]')
  const cursorMarks=cursorLayer.locator('[data-card-cursor]')
  if(expectCursors){
    await cursorLayer.waitFor()
    assert.equal(await cursorMarks.count(),3)
    assert.equal(await cursorLayer.getAttribute('aria-hidden'),'true')
    assert.equal(await cursorLayer.evaluate(n=>getComputedStyle(n).pointerEvents),'none')
    assert.equal(await cursorMarks.evaluateAll(nodes=>nodes.every(n=>!n.textContent.trim() && !!n.querySelector('svg path'))),true,'cursors are plain arrows without labels')
  }else assert.equal(await cursorLayer.count(),0,'no cursor layer under reduced motion or below 720px')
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
        build:Number(n.dataset.buildDistance), tour:Number(n.dataset.tourDistance),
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
      await position(details.h*.70)
      await p.waitForFunction(k=>document.getElementById('project-'+k).dataset.phase==='build',slug)
      await assertVisibleCardCursors()
      await p.waitForFunction(id=>document.querySelector('[data-logo-companion]')?.dataset.logoSection===id,slug)
      assert(await solid.evaluate(n=>n.isConnected && n.getBoundingClientRect().width>0))
      await p.waitForFunction(w=>document.querySelector('[data-logo-solid]').getBoundingClientRect().width<w*.65,initial.width)
      await assertCoinClear(p,name+' '+slug)
      if(slug==='proagents')assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentDocument.querySelector('.pa-hero__lede').dataset.evPart),'caption','ProAgents prose should be typed, never dragged as artwork')
      const mid=await scene.evaluate(n=>[...n.querySelector('iframe').contentDocument.querySelectorAll('[data-ev-part]')].map(x=>Number(x.style.getPropertyValue('--ev-step'))))
      assert(mid.some(x=>x<.95))
      if(slug==='kitty'){
        await shot('original-being-built')
        const edits=()=>scene.evaluate(n=>{
          const d=n.querySelector('iframe').contentDocument
          const target=role=>d.querySelector('[data-ev-part="'+role+'"]')
          const title=target('title'), image=target('image'), link=target('link')
          return { text:title.style.clipPath, art:image.style.translate, button:link.style.translate||link.style.clipPath,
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
        const pickup=await seek(.51), moved=await seek(.60)
        assert(pickup.art && moved.art && pickup.art!==moved.art)
        const held=await seek(.78), landed=await seek(.97)
        assert(held.button && !landed.button && !landed.art && !landed.text)
        assert.deepEqual(held.alpha,['','',''])
        assert.deepEqual(await seek(.34),next)
        await assertVisibleCardCursors()
      }
      await position(details.build+8)
      await p.waitForFunction(k=>document.getElementById('project-'+k).dataset.phase==='walk',slug)
      assert(await scene.evaluate(n=>[...n.querySelector('iframe').contentDocument.querySelectorAll('[data-ev-part]')].every(x=>Number(x.style.getPropertyValue('--ev-step'))>.99)))
      await assertVisibleCardCursors()
      if(slug==='kitty'){
        await position(details.build+details.tour*.74)
        await p.waitForFunction(min=>document.querySelector('#project-kitty iframe').contentWindow.scrollY>min,details.preview*.5)
        await p.waitForFunction(()=>document.querySelector('#project-kitty iframe').contentDocument.querySelector('[data-ev-work]'))
        await assertVisibleCardCursors()
        await shot('cursors-working-down-page')
      }
      if(name==='desktop'||slug==='kitty')await shot(slug+'-original')
      await position(details.build+details.tour+2)
      await p.waitForFunction(([id,y])=>Math.abs(document.getElementById('project-'+id).querySelector('iframe').contentWindow.scrollY-y)<3,[slug,details.preview])
      await assertVisibleCardCursors()
      await p.waitForFunction(id=>document.getElementById('project-'+id).dataset.phase==='done',slug)
      assert.equal(await scene.evaluate(n=>n.querySelector('iframe').contentDocument.querySelectorAll('[data-ev-active]').length),0,'release every tool at the last fractional scroll offset')
      if(slug==='kitty' && name==='desktop')await shot('preview-end')
      await position(details.build*.34)
      await p.waitForFunction(id=>{
        const n=document.getElementById('project-'+id), f=n.querySelector('iframe')
        return n.dataset.phase==='build' && f.contentWindow.scrollY===0 &&
          [...f.contentDocument.querySelectorAll('[data-ev-part]')].some(el=>Number(el.style.getPropertyValue('--ev-step'))<.9)
      },slug)
      await assertVisibleCardCursors()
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
  if(reducedMotion==='no-preference'){
    await p.waitForFunction(()=>document.querySelector('[data-logo-companion]')?.dataset.logoSection==='contact')
    await assertCoinClear(p,name+' footer')
  }else assert.equal(await logo.getAttribute('data-logo-ready'),null)
  assert.equal(await p.locator('#project-garage').getByRole('link',{name:'Next',exact:true}).getAttribute('href'),'#contact')
  assert(await solid.evaluate(n=>n.isConnected))
  await shot('restored-footer')
  // The quiet home affordance: the socket link returns to the top of the edition.
  await p.locator('#navigation').getByRole('link',{name:'Enzo Vezzaro, back to top'}).evaluate(n=>n.scrollIntoView())
  await p.locator('#navigation').getByRole('link',{name:'Enzo Vezzaro, back to top'}).click()
  await p.waitForFunction(()=>location.hash==='#hero' && document.activeElement?.id==='hero')
  await button('Back to classic').click()
  assert.deepEqual(await p.locator('h1').allTextContents(),original)
  assert.deepEqual(errors,[])
  console.log(name+' PASS')
  await p.close()
}
;(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_EXECUTABLE||undefined,args:['--no-sandbox',
    // Headless Chrome has no GPU; give the classic page's WebGL theme a software context like a real browser.
    '--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    const rows=[['desktop',1440,900,'no-preference'],['tablet',820,1180,'no-preference',true],['phone',390,844,'no-preference',true],
      ['small',320,640,'no-preference',true],['reduced',390,844,'reduce']]
    for(const row of rows.filter(r=>!process.env.PORTFOLIO_ROWS||process.env.PORTFOLIO_ROWS.split(',').includes(r[0])))await check(b,...row)
    const p=await b.newPage()
    for(const route of ['/llms.txt','/projects','/articles'])assert((await p.request.get(base+route)).ok())
    console.log('Existing routes PASS')
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
