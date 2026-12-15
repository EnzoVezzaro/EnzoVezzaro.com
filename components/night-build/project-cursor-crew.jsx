import { useEffect, useRef } from 'react'
import s from '../../styles/OriginalProjects.module.css'
import { stages } from './stage-registry'

const ARROW = 'M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z'
const jobs = [
  ['FRAME','Structure','#67cb95'],
  ['TYPE','Typography','#7da8ff'],
  ['MEDIA','Artwork','#e9b566'],
  ['LINK','Controls','#e59abe'],
]
// From AI Garage NYC's CardCursors: one fixed crew, live DOM targets and
// frame-rate-independent easing. Unlike the reference the crew never fades:
// it reads the pose the stage computed for the same scroll position, so each
// arrow sits on the edit it is making (outline, caret, held block).
const damp = (current,target,lambda,dt)=>current+(target-current)*(1-Math.exp(-lambda*dt))
const clamp = (n,min,max)=>Math.max(min,Math.min(n,max))

function park(i,w,h) {
  return [i%2===0 ? 12 : w-33, h * (i<2?.23:.69)]
}
const rectPath = (x,y,w,h)=>`M${x} ${y}H${x+w}V${y+h}H${x}Z`
function stroke(el, d, draw) {
  const set = (attr,value) => { if(el.getAttribute(attr)!==value)el.setAttribute(attr,value) }
  if (!d || !(draw > 0.001)) { set('visibility','hidden'); return }
  set('visibility','visible')
  set('d',d)
  set('stroke-dasharray',Math.min(1,draw).toFixed(4)+' 1')
}

export default function ProjectCursorCrew({ deck }) {
  const field=useRef(null)
  useEffect(()=>{
    const root=deck.current, layer=field.current
    if (!root||!layer) return
    const chapters=[...root.querySelectorAll('[data-original-project]')]
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const svg=layer.querySelector('svg')
    const walkers=[...layer.querySelectorAll('[data-original-agent]')].map((el,i)=>{
      const [x,y]=park(i,innerWidth,innerHeight)
      const g=svg.querySelector(`[data-guide="${el.dataset.originalAgent}"]`)
      return {el,chip:el.querySelector('span'),x,y,
        outline:g.querySelector('[data-outline]'),wire:g.querySelector('[data-wire]'),caret:g.querySelector('[data-caret]')}
    })
    let raf=0,last=0,dirty=true,geometry=null
    const flag=(el,name,on)=>{if(el.hasAttribute(name)!==on)el.toggleAttribute(name,on)}
    function tick(now) {
      raf=0
      if (dirty) {
        dirty=false
        const w=innerWidth,h=innerHeight
        const onscreen=chapters.map(node=>({node,r:node.getBoundingClientRect()}))
          .filter(({r})=>r.top<h && r.bottom>0)
        // Read all visible geometry before applying any changes to the pages.
        for(const entry of onscreen)entry.frame=entry.node.querySelector('iframe')?.getBoundingClientRect()
        const selected=onscreen.find(({r})=>r.top<=h*.44 && r.bottom>h*.44) ?? onscreen[0]
        geometry={w,h,onscreen,selected}
        if(!media.matches)for(const {node,r} of onscreen)stages.get(node)?.sync(r)
      }
      const {w,h,selected}=geometry
      const frame=selected?.frame
      const top=Math.max(0,frame?.top??0),bottom=Math.min(h,frame?.bottom??h)
      const active=Boolean(selected && bottom-top>52 && !media.matches && !document.hidden)
      flag(layer,'data-crew-visible',active)
      if(!active){last=0;return}
      const dt=last ? Math.min(.05,(now-last)/1000) : .016
      last=now
      const pose=stages.get(selected.node)?.pose
      const clip='inset('+top+'px 0px '+(h-bottom)+'px 0px)'
      if(svg.style.clipPath!==clip)svg.style.clipPath=clip
      if(layer.dataset.crewChapter!==selected.node.dataset.originalProject)layer.dataset.crewChapter=selected.node.dataset.originalProject
      let settled=true
      for(const [i,walker] of walkers.entries()){
        let [dx,dy]=park(i,w,bottom-top)
        dy+=top
        const role=frame?pose?.roles[i]:null
        const rawX=frame&&role?frame.left+role.x-4:0
        const rawY=frame&&role?frame.top+role.y-2:0
        const working=Boolean(role?.active && rawY>=top-4 && rawY<=bottom-20 && rawX>=-4 && rawX<w-12)
        // Keep the pointer tip on its real edit; inactive pointers stay clear of the copy.
        if(working){dx=rawX;dy=rawY}
        const ox=frame?.left??0, oy=frame?.top??0
        const g=working?role.guide:null
        stroke(walker.outline,g&&rectPath(ox+g.x,oy+g.y,g.w,g.h),g?.draw)
        const wire=working?role.wire:null
        stroke(walker.wire,wire&&`M${ox+wire.x1} ${oy+wire.y1}C${ox+wire.x1} ${oy+(wire.y1+wire.y2)/2} ${ox+wire.x2-40} ${oy+wire.y2} ${ox+wire.x2} ${oy+wire.y2}`,wire?.draw)
        const c=working?role.caret:null
        stroke(walker.caret,c&&`M${ox+c.x} ${oy+c.top}V${oy+c.bottom}`,c?1:0)
        const x=clamp(dx,4,w-20), y=clamp(dy,top,Math.max(top,bottom-24))
        if (working || Math.hypot(walker.x-x,walker.y-y)<.7) {walker.x=x;walker.y=y}
        else {
          walker.x=damp(walker.x,x,18,dt)
          walker.y=damp(walker.y,y,18,dt)
          settled=false
        }
        const transform='translate3d('+walker.x.toFixed(1)+'px,'+clamp(walker.y,top,Math.max(top,bottom-24)).toFixed(1)+'px,0)'
        if(walker.el.style.transform!==transform)walker.el.style.transform=transform
        flag(walker.el,'data-working',working)
        flag(walker.el,'data-label-left',walker.x>w-145)
        flag(walker.el,'data-label-up',walker.y>bottom-55)
        if(working && walker.chip.textContent!==role.label)walker.chip.textContent=role.label
      }
      if(!settled)request()
      else last=0
    }
    function request(){if(!raf)raf=requestAnimationFrame(tick)}
    function wake(){dirty=true;request()}
    const observer=new ResizeObserver(wake)
    observer.observe(root)
    window.addEventListener('scroll',wake,{passive:true})
    window.addEventListener('resize',wake)
    document.addEventListener('visibilitychange',wake)
    root.addEventListener('portfolio-stage-ready',wake)
    media.addEventListener('change',wake)
    wake()
    return ()=>{
      cancelAnimationFrame(raf)
      observer.disconnect()
      root.removeEventListener('portfolio-stage-ready',wake)
      window.removeEventListener('scroll',wake)
      window.removeEventListener('resize',wake)
      document.removeEventListener('visibilitychange',wake)
      media.removeEventListener('change',wake)
    }
  },[deck])
  return <div ref={field} className={s.sharedCrew} data-original-crew aria-hidden="true">
    <svg className={s.guides} width="100%" height="100%">
      {jobs.map(([worker,,color])=><g key={worker} data-guide={worker} style={{'--color':color}}>
        <path data-outline="" pathLength="1" visibility="hidden"/>
        <path data-wire="" pathLength="1" visibility="hidden"/>
        <path data-caret="" pathLength="1" visibility="hidden"/>
      </g>)}
    </svg>
    {jobs.map(([worker,action,color])=><div key={worker} className={s.walker} data-original-agent={worker} style={{'--color':color}}>
      <svg width="23" height="24" viewBox="0 0 24 24"><path d={ARROW} fill="currentColor" stroke="#0b1217" strokeWidth="1.3"/></svg>
      <span>{action}</span>
    </div>)}
  </div>
}
