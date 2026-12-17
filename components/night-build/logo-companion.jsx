import { useEffect, useLayoutEffect, useRef } from 'react'
import s from '../../styles/LogoCompanion.module.css'

const motif = '/img/night-build/enzo-companion.webp'
const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
const mix = (a, b, t) => a + (b - a) * t
const smooth = t => { const n=clamp(t,0,1); return n*n*(3-2*n) }
const easeInOut = t => t<.5 ? 4*t*t*t : 1-(-2*t+2)**3/2
// Seventy-two tangent faces form a real CSS 3D cylinder. Each face is lit
// independently; the original illustration is used unmodified on either side.
const FACETS = 72
const THICKNESS = 22 // half the coin's edge, in 460px coin units
const segments = Array.from({ length: FACETS }, (_, i) => {
  const a = i * (360 / FACETS)
  const rad = a * Math.PI / 180
  const diffuse = Math.max(0, Math.cos(rad - (-38 * Math.PI / 180)))
  const reflected = Math.max(0, Math.cos(rad - (118 * Math.PI / 180))) ** 6
  const bounce = Math.max(0, Math.cos(rad - (64 * Math.PI / 180))) ** 3
  return { '--ev-facet-angle': a + 'deg', '--ev-facet-light': (10 + diffuse ** 1.4 * 34 + bounce * 9 + reflected * 18) + '%' }
})

const LAUNCH_MS = 1500
const FLIGHT_MS = 560
const docks = '[data-logo-dock], [data-project-logo-dock]'
const controls = 'a[href], button, summary, input, select, textarea, [role="button"]'
const type = '#hero-title, [data-assemble="tagline"], #intro, #hstack h2, #hstack p, #hstack figure, #work-title, #work header p, #notes h2, #notes p, #activism h2, #activism h3, #activism p, #activism small, #activism [data-paper-excerpt], #teaching h2, #teaching h3, #teaching p, #teaching figure, #teaching small, #contact h2, #contact [data-studio-target="IMAGE"]'

function rect(el) {
  const r = el.getBoundingClientRect()
  return { l:r.left, t:r.top, r:r.right, b:r.bottom, w:r.width, h:r.height }
}

function zone(x, y, radius, bounds) {
  return Math.max(0, Math.min(x+radius, bounds.r)-Math.max(x-radius, bounds.l)) *
    Math.max(0, Math.min(y+radius, bounds.b)-Math.max(y-radius, bounds.t))
}

function position(width, height, target, hard, soft, diameter) {
  const plans = [
    [target.x, target.y], [target.x, target.y+.14], [target.x, target.y-.16],
    [target.x-.11,target.y], [target.x+.15,target.y], [.92,.21], [.93,.69],
    [.97,.55], [.12,.56], [.78,.18], [.63,.22], [.95,.87], [.06,.84],
  ]
  let score = Infinity
  let choice
  for (const factor of [1, .79, .57]) {
    const size = diameter * target.size * factor
    const radius = size * .54 + 8
    const area = 4 * radius * radius
    for (const [u,v] of plans) {
      const x = clamp(u*width,radius,width-radius)
      const y = clamp(v*height,radius,height-radius)
      const overlap = hard.reduce((cost, r) => cost+zone(x,y,radius,r)/area,0)
      const clutter = soft.reduce((cost, r) => cost+zone(x,y,radius,r)/area,0)
      const cost = overlap*1000 + clutter*2.3 + Math.hypot(u-target.x,v-target.y)*4 + (1-factor)*1.1
      if (cost < score) { score=cost; choice={x,y,size} }
    }
    if (score < .14) break
  }
  return choice
}

function inView(r,w,h) {
  return r.h>1 && r.w>1 && r.l<w && r.r>0 && r.t<h && r.b>0
}

function obstacles(scope, width, height) {
  const hard=[...scope.querySelectorAll(controls+', [data-logo-exclusion], #github [role="img"], #github time')].map(rect).filter(r=>inView(r,width,height))
  const soft=[...scope.querySelectorAll(type)].map(rect).filter(r=>inView(r,width,height))
  return {hard,soft}
}

// Chapters in reading order. Each one with a reserved dock is a station the
// logo rides exactly; the rest (desktop hero exit, footer) use free placement.
function findChapters(scope) {
  const items=[]
  const add=(el,name,x,y,size,turn)=>el&&items.push({el,name,x,y,size,turn,dock:el.querySelector(docks)})
  add(scope.querySelector('#hero'),'hero',.89,.72,.90,-16)
  add(scope.querySelector('#notes'),'notes',.82,.34,.92,20)
  add(scope.querySelector('#hstack'),'hstack',.94,.80,.82,19)
  add(scope.querySelector('#work header'),'work',.85,.35,1,25)
  const turns=[-25,26,-26,38,-30]
  ;[...scope.querySelectorAll('[data-original-project]')].forEach((el,i)=>add(el,el.dataset.originalProject,.91,.69,.79,turns[i%turns.length]))
  add(scope.querySelector('#activism'),'activism',.91,.25,1,18)
  add(scope.querySelector('#certificates'),'certificates',.88,.28,.8,-12)
  add(scope.querySelector('#teaching'),'teaching',.9,.28,.86,18)
  add(scope.querySelector('#contact'),'contact',.84,.31,1.08,-14)
  return items
}

// The station is the entered chapter (its dock, plate or top has come up from the
// bottom edge) nearest the reading line. It works the same scrolling either way.
function station(chapters, height, plate) {
  const last=chapters[chapters.length-1]
  if (last && (window.scrollY+height>=document.documentElement.scrollHeight-4 || rect(last.el).b<=height+4)) return last
  // A full-screen preview owns its rail. The previous rail may still be
  // closer to the reading line even though it has already left the viewport.
  const project=chapters.find(({el})=>{
    if (!el.hasAttribute('data-original-project')) return false
    const r=rect(el)
    return r.t<=height*.5 && r.b>height*.5
  })
  if (project) return project
  const cue=height*.42
  let pick=chapters[0], best=Infinity
  for (const chapter of chapters) {
    const docked=chapter.name==='hero' || chapter.dock
    const r=rect(chapter.name==='hero' ? plate : chapter.dock ?? chapter.el)
    // On tall screens the footer can peek in below the research panel.
    if (chapter.name==='contact' && r.t>height*.5) continue
    const entry=docked ? r.t+r.h*.5 : r.t+48
    if (entry>=height) continue
    const distance=Math.abs(entry-cue)
    if (distance<best) { best=distance; pick=chapter }
  }
  return pick
}

const visible = (p,w,h) => p && p.x+p.size*.5>0 && p.x-p.size*.5<w && p.y+p.size*.5>0 && p.y-p.size*.5<h
const whole = (p,w,h) => p.x-p.size*.5>=-1 && p.x+p.size*.5<=w+1 && p.y-p.size*.5>=-1 && p.y+p.size*.5<=h+1

export default function LogoCompanion({ step, restored }) {
  const host=useRef(null)
  const medallion=useRef(null)
  const built=step>=6

  // The socket stays visible until the reserved hero plate takes ownership.
  useLayoutEffect(()=>{
    if (!built) return
    const origin=document.querySelector('[data-logo-origin]')
    origin?.setAttribute('data-handed-off','')
    return ()=>origin?.removeAttribute('data-handed-off')
  },[built])

  useEffect(()=>{
    if (!built) return
    const root=host.current
    const coin=medallion.current
    const solid=coin.querySelector('[data-logo-solid]')
    const face=coin.querySelector('.'+s.front)
    const scope=root.closest('main') ?? root.parentElement
    const motion=window.matchMedia('(prefers-reduced-motion: no-preference)')
    let chapters=findChapters(scope)
    let now=null, raf=0, lastTime=0, dirty=true
    let range=1, offset=scrollY, velocity=0, previousY=scrollY, pointerX=0, pointerY=0
    let riding=null, aim=null, flight=null, footerTime=0
    let launch=motion.matches && !restored ? {t:0} : null
    let ready=false, disposed=false
    const fine=matchMedia('(hover: hover) and (pointer: fine)')
    const image=face.querySelector('img')

    function target(chapter, ctx) {
      const {width,height,mobile,diameter,y}=ctx
      if (chapter.name==='contact' && rect(chapter.el).b <= height+4) {
        const heading=rect(chapter.el.querySelector('h2'))
        const email=rect(chapter.el.querySelector('a[href^="mailto:"]'))
        const links=rect(chapter.el.querySelector('nav'))
        const bottom=(email.b+links.t)/2
        const size=Math.min(diameter,width*.09)
        const top=clamp(heading.t+heading.h*.12,size*.65,bottom)
        return {
          kind:'roam', top, bottom, size, diameter:size, width,
          edge:Math.min(size,width*.07), gap:links.t-email.b,
          clearance:Math.max(email.w,links.w)/2+size*.65
        }
      }
      if (chapter.name==='hero') {
        const a=rect(root)
        const anchor={lip:a.h*.4,x:a.l+a.w*.5, y:a.t+a.h*.5, size:Math.min(a.w*.75,height*.57,462)}
        if (mobile) return {kind:'dock', ...anchor}
        // Desktop: shrink and slide right ahead of the descent, so the mark spends
        // as little time as possible behind the name on its way out of the hero.
        const boxes=ctx.boxes
        const free=position(width,height,chapter,boxes.hard,boxes.soft,diameter)
        const p=smooth((y-Math.min(126,height*.16))/Math.max(215,height*.42))
        const lead=smooth(Math.min(1,p*1.6))
        return {kind:'drift', lip:anchor.lip, progress:p, x:mix(anchor.x,free.x,lead), y:mix(anchor.y,free.y,p), size:mix(anchor.size,free.size,lead)}
      }
      if (chapter.dock) {
        const d=rect(chapter.dock)
        // The story dock sticks to the viewport. Glide within its empty
        // column instead of holding the same screen position during a scroll.
        const glide=chapter.name==='notes' && d.w>=120 ? .5-.5*Math.cos(y/125) : 0
        return {kind:'dock', x:d.l+d.w*(.5+.24*glide), y:d.t+d.h*.5, size:d.w}
      }
      const place=mobile
        ? {...chapter, x:.91, y:chapter.name==='contact'?.41:.68, size:Math.min(chapter.size,.89)}
        : {...chapter, y:clamp(chapter.y-rect(chapter.el).t/height*.12,.14,.87)}
      const boxes=ctx.boxes
      return {kind:'drift', ...position(width,height,place,boxes.hard,boxes.soft,diameter)}
    }

    function refresh() {
      const width=window.innerWidth, height=window.innerHeight
      const y=window.scrollY
      offset=y
      range=Math.max(1,document.documentElement.scrollHeight-height)
      if (chapters.some(c=>!c.el.isConnected) || !chapters.length) chapters=findChapters(scope)
      // Docked chapters already reserve space. Only measure obstacles in free flight.
      let bounds
      const ctx={width,height,y,mobile:width<768,
        get boxes(){ return bounds ??= obstacles(scope,width,height) },
        diameter:width<768?clamp(width*.131,38,66):clamp(width*.068,65,112)}
      const wanted=station(chapters,height,root)
      let goal=target(wanted,ctx)
      if (launch && (wanted.name!=='hero' || y>4)) {
        launch=null
        coin.style.removeProperty('clip-path')
        now=null
      }
      // Between widely spaced docks, leave the page edge before the artwork
      // gets clipped. Rejoin the same dock smoothly when scrolling back.
      if (!(wanted.name==='hero' && y<=4) && goal.kind==='dock' && !whole({...goal,size:goal.size*1.15+6},width,height)) {
        const free=position(width,height,{x:.95,y:.42,size:1},ctx.boxes.hard,ctx.boxes.soft,Math.min(44,width*.08))
        goal={kind:'drift', ...free}
      }
      if (!launch && now && riding?.el===wanted.el && aim?.kind!==goal.kind && !flight)
        flight={from:{...now},t:0}
      // Re-measurement replaces chapter records, but the station is the
      // same DOM node. Never queue a stale return flight during launch.
      if (!riding || wanted.el===riding.el || launch) riding=wanted
      else if (goal.kind==='roam' || goal.kind==='drift' || !visible(now,width,height) || whole(goal,width,height)) {
        // Move on: drift targets are always on screen; a reserved dock is flown to
        // only once it is fully visible, otherwise an off-screen mark simply waits there.
        // Rapid wheel input can cross another chapter before landing.
        // Keep momentum instead of restarting the slow lead-in each time.
        const continuing=flight!==null
        flight=now && visible(now,width,height) ? {from:{...now},t:0,continuing} : null
        if(!flight) now=null
        riding=wanted
      }
      aim=riding===wanted?goal:target(riding,ctx)
      if (root.dataset.logoSection!==riding.name) root.dataset.logoSection=riding.name
    }

    function point(event) {
      if(!fine.matches || event.pointerType!=='mouse')return
      pointerX=clamp(event.clientX/innerWidth*2-1,-1,1)
      pointerY=clamp(event.clientY/innerHeight*2-1,-1,1)
    }
    function pointLeave() { pointerX=0; pointerY=0 }

    function paint(time) {
      raf=0
      if(!motion.matches || document.hidden || root.hasAttribute("data-static"))return
      if(dirty){refresh();dirty=false}
      if(launch && aim && !visible(aim,innerWidth,innerHeight)){
        lastTime=0
        return
      }
      if(!aim)return
      const elapsed=lastTime?clamp(time-lastTime,0,35):0
      lastTime=time
      const dt=elapsed/1000, seconds=time/1000
      // Ease through the turns and the middle of each crossing. The sideways
      // swell carries the coin around each crest instead of stopping there.
      if (aim.kind==='roam') {
        const phase=footerTime*Math.PI/11
        const angle=phase-.065*Math.sin(4*phase)
        const side=Math.cos(angle)
        const descent=smooth(Math.abs(Math.sin(angle))/.66)
        const lane=side*(1+(aim.width < 390 ? .47 : .18)*(1-side*side))
        const sway=aim.edge*.26*Math.sin(4*angle)*(1-descent)
        const offset=(aim.width/2-aim.edge)*lane+sway
        const size=mix(aim.diameter,Math.min(aim.diameter,aim.gap*.57),descent)
        // Leave room for the email and social links at the narrowest point.
        const space=smooth((Math.abs(offset)-aim.clearance)/(aim.width*.14))
        const amplitude=mix((aim.gap-size)*.32,Math.min(aim.width*.06,58),space)
        aim.x=aim.width/2+offset
        aim.y=mix(aim.top,aim.bottom+amplitude*Math.sin(8*angle),descent)
        aim.size=size
        if (!flight && !launch) footerTime+=dt
      } else footerTime=0
      const damp=lambda=>1-Math.exp(-lambda*dt)
      // Garage Companion's angular motion, in degrees for CSS 3D.
      const progress=clamp(offset/range,0,1)
      const turn=progress*Math.PI*2, degrees=180/Math.PI
      velocity=mix(velocity,dt?(offset-previousY)/dt:0,damp(6))
      previousY=offset
      const hero=riding.name==='hero'
      aim.ry=hero ? clamp(pointerX*10+.55*Math.sin(seconds*.45),-10,10)
        : degrees*.18*Math.sin(turn)*(1-.25*progress)+(riding.turn||0)*.15
      aim.rx=hero ? clamp(-pointerY*6+.35*Math.sin(seconds*.52),-6,6)
        : degrees*(-.04+.03*Math.sin(turn*2))
      aim.rz=degrees*clamp(-velocity*.00012,-.12,.12)+.3*Math.sin(seconds*.35)
      // The face's highlight slides opposite the turn, so light reads as fixed
      // in the room while the medallion rotates through it.
      face.style.setProperty('--ev-lx', Math.round(50 - clamp(aim.ry / 110, -1, 1) * 26) + '%')
      let moving=false, float=1, mode='drift'
      if (launch) {
        launch.t=Math.min(1,launch.t+elapsed/LAUNCH_MS)
        const t=launch.t
        // The stationary lip is 90% down the plate. Convert the cut to
        // unscaled tracker pixels so it stays put as the face rises.
        const lip=aim.lip
        const lift=t<.72 ? mix(lip+aim.size*.56,-aim.size*.045,smooth(t/.72))
          : -aim.size*.045*(1-smooth((t-.72)/.28))
        const cut=230+(lift-lip)*460/aim.size
        coin.style.clipPath=t<1 ? 'inset(-50% -50% '+cut+'px)' : ''
        const glance=t<.32 ? -10*smooth(t/.32) : t<.7
          ? mix(-10,8,smooth((t-.32)/.38)) : 8*(1-smooth((t-.7)/.3))
        now={...aim,y:aim.y+lift,ry:glance,rx:3*(1-smooth(t)),rz:0}
        float=0
        mode='launch'
        moving=t<1
        if(!moving)launch=null
      } else if (!now) {
        now={...aim}
      } else {
        const amount=damp(9)
        if (flight) {
          flight.t=Math.min(1,flight.t+elapsed/FLIGHT_MS)
          const t=flight.t, e=flight.continuing ? 1-(1-t)**3 : easeInOut(t)
          for (const key of ['x','y','size']) now[key]=mix(flight.from[key],aim[key],e)
          now.size*=1-.45*Math.sin(Math.PI*e)
          mode='flight'
          if (t<1) moving=true
          else flight=null
        } else if (aim.kind==='dock') {
          // Docked: follow the reserved box exactly, so scrolling either way is deterministic.
          now.x=aim.x; now.y=aim.y; now.size=aim.size
          mode='dock'
        } else {
          for (const key of ['x','y','size']) now[key]=mix(now[key],aim[key],amount)
        }
        now.rx=mix(now.rx,aim.rx,damp(5))
        now.ry=mix(now.ry,aim.ry,damp(5))
        now.rz=mix(now.rz,aim.rz,damp(4))
      }
      const px = n=>n.toFixed(2)+'px'
      const deg = n=>n.toFixed(2)+'deg'
      // Direct transforms keep per-frame changes out of the 72 bevel faces.
      const y=now.y+float*Math.sin(seconds*1.1)*now.size*.012
      coin.style.transform=`translate3d(${px(now.x-230)},${px(y-230)},0) scale(${(now.size/460).toFixed(4)})`
      solid.style.transform=`rotateY(${deg(now.ry)}) rotateX(${deg(now.rx)}) rotateZ(${deg(now.rz)})`
      if (!root.hasAttribute('data-logo-ready')) root.setAttribute('data-logo-ready','')
      if(!moving && aim.kind==='roam') mode='roam'
      else if(!moving && Math.hypot(now.x-aim.x,now.y-aim.y,now.size-aim.size)<.5)
        mode=aim.kind==='dock'?'dock':'rest'
      if (root.dataset.logoMode!==mode) root.dataset.logoMode=mode
      if(visible(now,innerWidth,innerHeight) || moving)raf=requestAnimationFrame(paint)
      else lastTime=0
    }
    function schedule(){
      dirty=true
      if(ready && motion.matches && !root.hasAttribute("data-static") && !raf && !document.hidden)raf=requestAnimationFrame(paint)
    }
    function sync(){
      cancelAnimationFrame(raf);raf=0;now=null;lastTime=0;velocity=0;previousY=scrollY;riding=null;flight=null
      if (!ready) return
      if(motion.matches && !root.hasAttribute('data-static')){
        chapters=findChapters(scope)
        schedule()
      } else {
        launch=null
        coin.style.removeProperty('clip-path')
        coin.style.removeProperty('transform')
        solid.style.removeProperty('transform')
        root.setAttribute('data-static','')
        root.removeAttribute('data-logo-ready');root.removeAttribute('data-logo-section');root.removeAttribute('data-logo-mode')
      }
    }
    function mediaLoad(event){
      if(event.target?.tagName==='IFRAME') schedule()
    }
    const watch = new ResizeObserver(()=>{
      chapters=findChapters(scope)
      schedule()
    })
    const onOut=(e)=>{ if (!e.relatedTarget) pointLeave() }
    window.addEventListener('pointermove',point)
    window.addEventListener('pointerout',onOut)
    window.addEventListener('blur',pointLeave)
    watch.observe(scope)
    function prepare(){
      if(disposed)return
      // CSS builds the cylinder. Respect the static fallback on devices
      // without a graphics context, releasing the probe immediately.
      let gl
      if(motion.matches){
        try { gl=document.createElement('canvas').getContext('webgl') }
        catch { gl=null }
        gl?.getExtension('WEBGL_lose_context')?.loseContext()
      }
      root.toggleAttribute('data-static',!gl)
      ready=true
      sync()
    }
    image.decode().then(prepare,prepare)
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule,{passive:true})
    scope.addEventListener('load',mediaLoad,true)
    function onVis(){ if (document.hidden){ cancelAnimationFrame(raf); raf=0; lastTime=0 } else { schedule() } }
    document.addEventListener('visibilitychange',onVis)
    motion.addEventListener('change',prepare)
    return ()=>{
      disposed=true
      document.removeEventListener('visibilitychange',onVis)
      window.removeEventListener('pointermove',point)
      window.removeEventListener('pointerout',onOut)
      window.removeEventListener('blur',pointLeave)
      watch.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll',schedule)
      window.removeEventListener('resize',schedule)
      scope.removeEventListener('load',mediaLoad,true)
      motion.removeEventListener('change',prepare)
    }
  },[built,restored])

  return <div id="plate" ref={host} className={s.plate} data-logo-companion="" data-depth={step>=7} aria-hidden="true">
    {built && <>
      <div ref={medallion} className={s.tracker}>
        <i className={s.shadow} aria-hidden="true" />
        <div className={s.coin} data-logo-solid="">
          <i className={s.ring} aria-hidden="true" />
          <div className={s.front}>
            {/* eslint-disable-next-line @next/next/no-img-element -- Preserve exact transparent artwork. */}
            <img src={motif} width="460" height="460" alt="" />
          </div>
          {segments.map((style,i)=><i key={i} className={s.rim} style={style} aria-hidden="true" />)}
          <div className={s.back} />
        </div>
      </div>
    </>}
  </div>
}
