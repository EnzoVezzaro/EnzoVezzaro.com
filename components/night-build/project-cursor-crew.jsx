import { useEffect, useRef } from 'react'
import s from '../../styles/OriginalProjects.module.css'
import { stages } from './stage-registry'

const ARROW = 'M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z'
const jobs = [
  ['FRAME','Structure','#3ddc84'],
  ['TYPE','Typography','#5b8cff'],
  ['MEDIA','Artwork','#f5c542'],
  ['LINK','Controls','#f6a6d8'],
]
// From AI Garage NYC's CardCursors: one fixed crew, live DOM targets and
// frame-rate-independent easing. Unlike the reference the crew never fades:
// it reads the pose the stage computed for the same scroll position, so each
// arrow sits on the edit it is making (outline, caret, held block).
const damp = (current,target,lambda,dt)=>current+(target-current)*(1-Math.exp(-lambda*dt))
const clamp = (n,min,max)=>Math.max(min,Math.min(n,max))

function park(i,w,h) {
  return [w * (i%2===0?.12:.8), h * (i<2?.24:.62)]
}
const rectPath = (x,y,w,h)=>`M${x} ${y}H${x+w}V${y+h}H${x}Z`
function stroke(el, d, draw) {
  if (!d || !(draw > 0.001)) { el.setAttribute('visibility','hidden'); return }
  el.setAttribute('visibility','visible')
  el.setAttribute('d', d)
  el.setAttribute('stroke-dasharray', Math.min(1,draw).toFixed(4)+' 1')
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
      return {el,chip:el.querySelector('b'),x,y,phase:i*1.7,
        outline:g.querySelector('[data-outline]'),wire:g.querySelector('[data-wire]'),caret:g.querySelector('[data-caret]')}
    })
    let raf=0,last=0
    function tick(now) {
      raf=0
      const w=innerWidth,h=innerHeight
      const bounds=chapters.map(node=>({node,r:node.getBoundingClientRect()}))
      const active=bounds.length && bounds[0].r.top<h-40 && bounds[bounds.length-1].r.bottom>30
      layer.toggleAttribute('data-crew-visible',Boolean(active))
      // A single field stays mounted during all handoffs, including document loading.
      if(!active||document.hidden){last=0;return}
      const dt=last ? Math.min(.054,(now-last)/1000) : .016
      last=now
      const selected=bounds.find(({r})=>r.top<=h*.47 && r.bottom>h*.47) ??
        bounds.find(({r})=>r.top<h && r.bottom>0)
      const reduced=media.matches
      const api=!reduced&&selected?stages.get(selected.node):null
      api?.sync()
      const pose=api?.pose
      const iframe=selected?.node.querySelector('iframe')
      const frame=pose&&iframe?iframe.getBoundingClientRect():null
      if(frame){
        const top=Math.max(0,frame.top), bottom=Math.max(0,h-frame.bottom)
        svg.style.clipPath=`inset(${top}px 0px ${bottom}px 0px)`
      }
      layer.dataset.crewChapter=selected?.node.dataset.originalProject??''
      let settled=true
      for(const [i,walker] of walkers.entries()){
        let [dx,dy]=park(i,w,h)
        const role=frame?pose.roles[i]:null
        const label=role?.label??'Ready'
        // The arrow's tip is 4px/2px inside its box.
        if(role){ dx=frame.left+role.x-4; dy=frame.top+role.y-2 }
        const ox=frame?.left??0, oy=frame?.top??0
        const g=role?.guide
        stroke(walker.outline,g&&rectPath(ox+g.x,oy+g.y,g.w,g.h),g?.draw)
        const wire=role?.wire
        stroke(walker.wire,wire&&`M${ox+wire.x1} ${oy+wire.y1}C${ox+wire.x1} ${oy+(wire.y1+wire.y2)/2} ${ox+wire.x2-40} ${oy+wire.y2} ${ox+wire.x2} ${oy+wire.y2}`,wire?.draw)
        const c=role?.caret
        stroke(walker.caret,c&&`M${ox+c.x} ${oy+c.top}V${oy+c.bottom}`,c?1:0)
        const x=clamp(dx,6,Math.max(6,w-(w<600?40:60)))
        const y=clamp(dy,8,Math.max(8,h-70))
        if(!reduced&&!role?.active){
          // Working arrows are anchored to the same geometry moving the DOM.
          const lambda=12
          const wave=2.5
          walker.x=damp(walker.x,x+Math.sin(now/640+walker.phase)*wave,lambda,dt)
          walker.y=damp(walker.y,y+Math.cos(now/850+walker.phase)*wave,lambda,dt)
          if(Math.hypot(walker.x-x,walker.y-y)>1.5)settled=false
        }else{
          walker.x=x;walker.y=y
        }
        walker.el.style.transform='translate3d('+Math.round(walker.x)+'px,'+Math.round(walker.y)+'px,0)'
        walker.el.toggleAttribute('data-working',Boolean(role?.active))
        if(walker.chip.textContent!==label)walker.chip.textContent=label
      }
      if(!reduced)wake()
      else if(!settled)wake()
    }
    function wake(){if(!raf)raf=requestAnimationFrame(tick)}
    window.addEventListener('scroll',wake,{passive:true})
    window.addEventListener('resize',wake)
    document.addEventListener('visibilitychange',wake)
    media.addEventListener('change',wake)
    wake()
    return ()=>{
      cancelAnimationFrame(raf)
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
      <span>{worker}<b>{action}</b></span>
    </div>)}
  </div>
}
