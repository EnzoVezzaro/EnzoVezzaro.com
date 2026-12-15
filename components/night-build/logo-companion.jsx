import { useEffect, useRef } from 'react'
import s from '../../styles/LogoCompanion.module.css'

const motif = '/img/night-build/enzo-companion.png'
const clamp = (value, low, high) => Math.max(low, Math.min(high, value))
const mix = (a, b, t) => a + (b - a) * t
const ledges = [-5,-4,-3,-2,-1,0,1,2,3,4,5]
const controls = 'a[href], button, summary, input, select, textarea, [role="button"], nav'
const type = '#hero-title, #intro, #plate, #work-title, #notes h2, #notes p, #contact h2, #contact [data-studio-target="IMAGE"]'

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

function obstacles(scope, chapter, width, height) {
  const hard=[...scope.querySelectorAll(controls)].map(rect).filter(r=>inView(r,width,height))
  const soft=[...scope.querySelectorAll(type)].map(rect).filter(r=>inView(r,width,height))
  const frame=chapter?.el.querySelector('iframe')
  const child=frame?.contentDocument
  if (child?.body) {
    const viewport=rect(frame)
    const sx=viewport.w/Math.max(1,child.documentElement.clientWidth)
    const sy=viewport.h/Math.max(1,child.documentElement.clientHeight)
    for (const el of child.querySelectorAll(controls)) {
      const r=rect(el)
      const candidate={l:r.l*sx+viewport.l,t:r.t*sy+viewport.t,r:r.r*sx+viewport.l,b:r.b*sy+viewport.t,w:r.w*sx,h:r.h*sy}
      if(inView(candidate,width,height))hard.push(candidate)
    }
  }
  return {hard,soft}
}

function findChapters(scope) {
  const items=[]
  const hero=scope.querySelector('#hero')
  if(hero) items.push({el:hero, name:'hero', x:.47,y:.17,size:1.12,turn:-22})
  const work=scope.querySelector('#work header')
  if(work) items.push({el:work,name:'work',x:.85,y:.35,size:1,turn:25})
  const works=[
    [.91,.69,.79,-25], [.08,.65,.77,26], [.91,.65,.77,-26],
    [.11,.33,.78,38], [.92,.42,.83,-30],
  ]
  ;[...scope.querySelectorAll('[data-original-project]')].forEach((el,i)=>{
    const [x,y,size,turn]=works[i%works.length]
    items.push({el,x,y,size,turn,name:el.dataset.originalProject})
  })
  for(const [id,x,y,size,turn] of [['notes',.82,.34,.92,20],['contact',.84,.31,1.08,-14]]) {
    const el=scope.querySelector('#'+id)
    if(el) items.push({el,x,y,size,turn,name:id})
  }
  return items
}

function preferred(chapters,width,height) {
  const cue=height*.46
  if (!chapters.length) return {x:.88,y:.25,size:.8,turn:-17}
  const distances=chapters.map(chapter=>{
    const r=rect(chapter.el)
    const past=r.b<cue
    const dist=past?cue-r.b:r.t>cue?r.t-cue:0
    return {chapter,dist,r}
  }).sort((a,b)=>a.dist-b.dist)
  const {chapter,r}=distances[0]
  const mobile=width<768
  if (!mobile) return {...chapter, y:clamp(chapter.y-r.t/height*.12,.14,.87)}
  const x=chapter.name==='hero'?.89:chapter.x<.2?.095:.91
  const y=chapter.name==='hero'?.21:chapter.name==='contact'?.41:.68
  return {...chapter,x,y,size:Math.min(chapter.size,.89)}
}

export default function LogoCompanion() {
  const host=useRef(null)
  const medallion=useRef(null)

  useEffect(()=>{
    const root=host.current
    const coin=medallion.current
    const scope=root.closest('main') ?? root.parentElement
    const motion=window.matchMedia('(prefers-reduced-motion: no-preference)')
    let chapters=findChapters(scope)
    let now=null, next=null, raf=0, lastTime=0, lastY=-1, dirty=true
    let selected=''
    let lastObstacles=null

    function refresh() {
      const width=window.innerWidth, height=window.innerHeight
      const y=window.scrollY
      let place=preferred(chapters,width,height)
      if(!place.el){chapters=findChapters(scope);place=preferred(chapters,width,height)}
      const step=lastY<0?0:y-lastY
      lastY=y
      const diameter=width<768?clamp(width*.131,38,66):clamp(width*.068,65,112)
      const boxes=obstacles(scope,place,width,height)
      const choice=position(width,height,place,boxes.hard,boxes.soft,diameter)
      if(choice){
        const abs=Math.sin(y*.0042)
        next={...choice, scale:choice.size/diameter, rx:9+abs*10+clamp(step*.29,-9,13),
          ry:clamp(place.turn+abs*21+step*.52,-65,64), rz:abs*6-3}
      }
      lastObstacles=boxes
      if(selected!==place.name){selected=place.name;root.dataset.logoSection=selected}
    }

    function paint(time) {
      raf=0
      if(!motion.matches)return
      if(dirty){refresh();dirty=false}
      if(!next)return
      const elapsed=lastTime?clamp(time-lastTime,5,35):16
      lastTime=time
      if (!now) now={...next}
      else {
        const amount=1-Math.exp(-elapsed/90)
        for(const key of ['x','y','size','scale','rx','ry','rz']) now[key]=mix(now[key],next[key],amount)
        // If a newly visible control has crossed our route, jump to a clear dock
        // rather than pausing or letting the logo sit on top of it.
        if(lastObstacles?.hard.some(r=>zone(now.x,now.y,now.size*.49,r)>24)){
          now.x=next.x
          now.y=next.y
          now.scale=next.scale
          now.size=next.size
        }
      }
      const px = n=>n.toFixed(2)+'px'
      const deg = n=>n.toFixed(2)+'deg'
      coin.style.setProperty('--ev-x',px(now.x))
      coin.style.setProperty('--ev-y',px(now.y))
      coin.style.setProperty('--ev-scale',now.scale.toFixed(3))
      coin.style.setProperty('--ev-rx',deg(now.rx))
      coin.style.setProperty('--ev-ry',deg(now.ry))
      coin.style.setProperty('--ev-rz',deg(now.rz))
      root.setAttribute('data-logo-ready','')
      if(Math.max(...['x','y','size','rx','ry','rz'].map(key=>Math.abs(now[key]-next[key])))>.09)raf=requestAnimationFrame(paint)
      else lastTime=0
    }
    function schedule(){
      dirty=true
      if(motion.matches&&!raf)raf=requestAnimationFrame(paint)
    }
    function sync(){
      cancelAnimationFrame(raf);raf=0;now=null;lastY=-1;lastTime=0
      if(motion.matches){chapters=findChapters(scope);schedule()}
      else {root.removeAttribute('data-logo-ready');root.removeAttribute('data-logo-section')}
    }
    function mediaLoad(event){
      if(event.target?.tagName==='IFRAME') schedule()
    }
    const watch = new ResizeObserver(()=>{
      chapters=findChapters(scope)
      schedule()
    })
    watch.observe(scope)
    sync()
    window.addEventListener('scroll',schedule,{passive:true})
    window.addEventListener('resize',schedule,{passive:true})
    scope.addEventListener('load',mediaLoad,true)
    motion.addEventListener('change',sync)
    return ()=>{
      watch.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll',schedule)
      window.removeEventListener('resize',schedule)
      scope.removeEventListener('load',mediaLoad,true)
      motion.removeEventListener('change',sync)
    }
  },[])

  /* eslint-disable @next/next/no-img-element -- Preserve original transparent PNG and exact front/back art. */
  return <div ref={host} className={s.companion} data-logo-companion="" aria-hidden="true">
    <div ref={medallion} className={s.tracker}>
      <div className={s.coin}>
        <div className={s.front}><img src={motif} width="460" height="460" alt="" /></div>
        {ledges.map(z=><i key={z} className={s.rim} style={{'--ev-edge-z':z+'px'}} />)}
        <div className={s.back}><img src={motif} width="460" height="460" alt="" /></div>
      </div>
    </div>
    <img className={s.still} src={motif} width="460" height="460" alt="" />
  </div>
  /* eslint-enable @next/next/no-img-element */
}
