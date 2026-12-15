import { useEffect, useRef } from 'react'
import s from '../../styles/OriginalProjects.module.css'

const ARROW = 'M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z'
const jobs = [
  ['FRAME','Structure','#3ddc84'],
  ['TYPE','Typography','#5b8cff'],
  ['MEDIA','Artwork','#f5c542'],
  ['LINK','Controls','#f6a6d8'],
]
// From AI Garage NYC's CardCursors: one fixed crew, visible DOM targets,
// and frame-rate-independent easing. Do not fade between sections here.
const damp = (current,target,lambda,dt)=>current+(target-current)*(1-Math.exp(-lambda*dt))
const clamp = (n,min,max)=>Math.max(min,Math.min(n,max))
const targetQuery = '[data-cursor-target],main h2,main h3,.markdown-body h2,.markdown-body h3,main figure,main img,main section > p,main article > p,main section > header,main ul > li > a, main nav a'

function park(i,w,h) {
  return [w * (i%2===0?.16:.77), h * (i<2?.29:.65)]
}
function aim(node, frame, i) {
  const r=node.getBoundingClientRect()
  const x=frame.left+r.left+r.width*(i%2===0?.22:.57)
  const y=frame.top+r.top+Math.min(72,r.height*.51)
  return {r,x,y}
}

export default function ProjectCursorCrew({ deck }) {
  const field=useRef(null)
  useEffect(()=>{
    const root=deck.current, layer=field.current
    if (!root||!layer) return
    const chapters=[...root.querySelectorAll('[data-original-project]')]
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const walkers=[...layer.querySelectorAll('[data-original-agent]')].map((el,i)=>{
      const [x,y]=park(i,innerWidth,innerHeight)
      return {el,chip:el.querySelector('b'),x,y,node:null,until:0,phase:i*1.7}
    })
    let raf=0,last=0,current=null,mode='',targets=[],nextScan=0,ordinal=0
    const touched=new Set()
    function finish(node) {
      if(node?.getAttribute('data-ev-work')==='placing') node.setAttribute('data-ev-work','placed')
    }
    function retarget() {
      walkers.forEach(w=>{finish(w.node);w.node=null;w.until=0})
      targets=[];nextScan=0;ordinal=0
    }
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
      const phase=selected?.node.dataset.phase??'build'
      const iframe=selected?.node.querySelector('iframe')
      let doc
      try { doc=iframe?.contentDocument }catch{}
      const actual=doc&&doc.querySelector('h1')&&iframe
      if(current!==selected?.node||mode!==phase){
        retarget()
        current=selected?.node;mode=phase
      }
      const frame=actual?iframe.getBoundingClientRect():null
      const reduced=media.matches
      if(frame && phase!=='build' && now>=nextScan && !reduced){
        // Re-scan the visible part of the current original page, not the portfolio chrome.
        targets=[...doc.querySelectorAll(targetQuery)]
          .map(el=>({el,r:el.getBoundingClientRect()}))
          .filter(({el,r})=>r.width>25&&r.height>14&&r.top+frame.top<h-108&&r.bottom+frame.top>62&&!el.closest('[hidden],[aria-hidden=true]'))
          .sort((a,b)=>a.r.top-b.r.top || a.r.left-b.r.left)
          .slice(0,28).map(v=>v.el)
        nextScan=now+150
      }
      for(const [i,walker] of walkers.entries()){
        let [dx,dy]=park(i,w,h)
        let action='Ready'
        if(frame && !reduced && phase==='build'){
          const role=['frame','title','image','link'][i]
          const node=doc.querySelector('[data-ev-part="'+role+'"]')
          const a=node&&aim(node,frame,i)
          if(a?.r.width){
            dx=a.x;dy=a.y
            action=['Set navigation','Set headline','Place artwork','Connect links'][i]
          }
          if(walker.node){finish(walker.node);walker.node=null}
        } else if(frame&&!reduced) {
          const visible=(node)=>{
            if(!node||node.ownerDocument!==doc||!node.isConnected)return false
            const r=node.getBoundingClientRect()
            return r.top+frame.top<h-104&&r.bottom+frame.top>56&&r.width>12
          }
          if(!visible(walker.node)||now>walker.until){
            finish(walker.node)
            const held=new Set(walkers.map(x=>x.node))
            const eligible=targets.filter(el=>!held.has(el)||el===walker.node)
            const fresh=eligible.filter(el=>!el.hasAttribute('data-ev-work'))
            const pool=fresh.length?fresh:eligible
            walker.node=pool.length?pool[(ordinal+i*2)%pool.length]:null
            ordinal++
            walker.until=now+1080+i*190
            if(walker.node&&!walker.node.hasAttribute('data-ev-work')){
              walker.node.setAttribute('data-ev-work','placing')
              touched.add(walker.node)
            }
          }
          if(walker.node){
            const a=aim(walker.node,frame,i)
            dx=a.x;dy=a.y
            action=walker.node.getAttribute('data-ev-work')==='placing'?'Assemble section':'Inspect section'
            if(Math.hypot(walker.x-dx,walker.y-dy)<48)finish(walker.node)
          }
        }
        const x=clamp(dx,13,Math.max(13,w-(w<600?66:137)))
        const y=clamp(dy,23,Math.max(23,h-91))
        if(!reduced){
          const wave=walker.node?1.5:3
          walker.x=damp(walker.x,x+Math.sin(now/640+walker.phase)*wave,10,dt)
          walker.y=damp(walker.y,y+Math.cos(now/850+walker.phase)*wave,10,dt)
        }else{
          walker.x=x;walker.y=y
        }
        walker.el.style.transform='translate3d('+Math.round(walker.x)+'px,'+Math.round(walker.y)+'px,0)'
        if(walker.chip.textContent!==action)walker.chip.textContent=action
      }
      if(!reduced)wake()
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
      touched.forEach(node=>node.removeAttribute('data-ev-work'))
    }
  },[deck])
  return <div ref={field} className={s.sharedCrew} data-original-crew aria-hidden="true">
    {jobs.map(([worker,action,color])=><div key={worker} className={s.walker} data-original-agent={worker} style={{'--color':color}}>
      <svg width="23" height="24" viewBox="0 0 24 24"><path d={ARROW} fill="currentColor" stroke="#0b1217" strokeWidth="1.3"/></svg>
      <span>{worker}<b>{action}</b></span>
    </div>)}
  </div>
}
