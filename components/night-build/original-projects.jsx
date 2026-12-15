import { useEffect, useRef, useState } from 'react'
import s from '../../styles/OriginalProjects.module.css'
import ProjectCursorCrew from './project-cursor-crew'

const items = [
  ['kitty','Kitty Game Composer','https://kitty-game-composer.vercel.app/'],
  ['proagents','ProAgents','https://proagents.reposell.dev/'],
  ['quisqueya','Quisqueya','https://github.com/EnzoVezzaro/Quisqueya'],
  ['body4ai','Body4AI','https://www.body4ai.com/'],
  ['garage','AI Garage NYC','https://aigarage.nyc/#/2026'],
]
const crew = [
  ['FRAME','Set navigation','#8fefdc',0,.25],
  ['TYPE','Set headline','#b9dfff',.12,.43],
  ['MEDIA','Place artwork','#ffcb9c',.27,.62],
  ['LINK','Connect layout','#e2f5a6',.43,.78],
]
const clamp = n => Math.min(1,Math.max(0,n))
const progress = (value, a, b) => clamp((value-a)/(b-a))
const smooth = n=>n*n*(3-2*n)
const childCSS = `
html { scroll-behavior:auto!important }
html[data-ev-motion] [data-ev-part] {
  --ev-progress:var(--ev-step,0);
  opacity:var(--ev-progress)!important;
  translate:0 calc((1 - var(--ev-progress)) * 14px);
}
html[data-ev-motion] [data-ev-part="image"] { translate:calc((1 - var(--ev-progress)) * 25px) 0; }
html[data-ev-motion] [data-ev-work] { transition:opacity .34s ease, translate .38s ease!important; }
html[data-ev-motion] [data-ev-work="placing"] {
  opacity:.48!important; translate:0 8px; outline:1px solid #3ddca36b; outline-offset:3px;
}
`
const targetSelectors = {
  kitty: ['header.nav','#hero-h','.hero__logo','.hero a.btn--primary, main a.btn--primary'],
  proagents: ['.pa-nav','#hero-title','.pa-hero__lede','.pa-hero__actions'],
  quisqueya: ['main header.GlobalNav','[data-testid="repo-name-wrapper"], .markdown-body h1','main table, .markdown-body','main button[data-testid*="code"], main a[href*="/branches"]'],
  body4ai: ['#top','#hero-title','.hero-visual','.hero-actions, .hero-primary'],
  garage: ['.w26-bar','#w26-title','.w26-static-logo--hero, .w26-hero__card','.w26-hero__foot .w26-pill, .w26-hero__card-open'],
}
const common = ['header, nav, [role=banner]','main h1, h1','main img, main picture, main [role=img]','main a[href], main button, main h1 + p']
function selectParts(doc, id) {
  const selector = targetSelectors[id] ?? common
  const labels = ['frame','title','image','link']
  const parts = []
  selector.forEach((entry,j)=>{
    const found=[...doc.querySelectorAll(entry)].filter(el=>{
      const r=el.getBoundingClientRect()
      const style=doc.defaultView.getComputedStyle(el)
      return r.width>10 && r.height>10 && r.top<doc.defaultView.innerHeight*1.15 &&
        r.bottom>0 && style.display!=='none' && style.visibility!=='hidden' &&
        !parts.some(part=>part.node===el || part.node.contains(el) || el.contains(part.node))
    })
    const node=j===2 ? found.find(el=>el.getBoundingClientRect().width>95) ?? found[0] : found[0]
    if (node) { node.setAttribute('data-ev-part',labels[j]); parts.push({node,index:j}) }
  })
  const heading=parts.find(p=>p.index===1)?.node
  if (heading) {
    const area = heading.closest('section') || heading.parentElement?.parentElement
    if(area){
      for (const el of [...area.querySelectorAll('p')].slice(0,3)) {
        if(!parts.some(p=>p.node.contains(el)||el.contains(p.node))){
          el.setAttribute('data-ev-part','caption')
          parts.push({node:el,index:3,quiet:true})
        }
      }
    }
  }
  return parts
}

function useOriginalStage(id, ref, loaded) {
  useEffect(()=>{
    const total = ref.current
    const frame = total.querySelector('iframe')
    let doc
    try { doc = frame.contentDocument } catch { return }
    if (!loaded || !doc?.body || frame.getAttribute('src') !== '/project-stage/'+id+'.html') return
    const scene = frame.parentElement
    const media = matchMedia('(prefers-reduced-motion: no-preference)')
    const sheet = doc.createElement('style')
    sheet.textContent=childCSS
    doc.head.append(sheet)
    let parts=selectParts(doc,id)
    total.dataset.originalParts=parts.filter(p=>!p.quiet).length
    let raf=0, metrics, previous=-1
    function layout() {
      if (previous < 1) {
        for (const {node} of parts) node.removeAttribute('data-ev-part')
        parts=selectParts(doc,id)
        total.dataset.originalParts=parts.filter(p=>!p.quiet).length
      }
      const h=scene.clientHeight
      const documentHeight=Math.max(doc.body.scrollHeight,doc.documentElement.scrollHeight)
      const travel=Math.max(0,documentHeight-h)
      metrics={travel, build:h*1.48, tour:Math.max(h*.78,travel*1.02)+h*.27, hold:h*.34}
      if(!media.matches) return
      total.style.setProperty('--scene-distance', (metrics.build+metrics.tour+metrics.hold)+'px')
      schedule()
    }
    function draw() {
      raf=0
      if(!metrics||!media.matches)return
      const rect=total.getBoundingClientRect()
      const offset=Math.max(0,-rect.top)
      const {build,tour,travel,hold}=metrics
      const p=clamp(offset/build)
      const browse=clamp((offset-build)/tour)
      const amount=Math.round(progress(offset,build+scene.clientHeight*.27,build+tour)*travel)
      total.dataset.phase=p<1?'build':browse<1?'walk':'done'
      if(amount!==previous){
        frame.contentWindow.scrollTo({top:amount,behavior:'instant'})
        previous=amount
      }
      total.style.setProperty('--scene-progress',clamp(offset/(build+tour+hold)))
      parts.forEach(({node,index,quiet})=>{
        const [, , , start,end]=crew[index]
        const portion=progress(p,quiet?start+.06:start,end)
        node.style.setProperty('--ev-step',smooth(progress(portion,.2,.83)))
      })

    }
    function schedule(){if(!raf&&media.matches)raf=requestAnimationFrame(draw)}
    function sync(){
      previous=-1
      total.toggleAttribute('data-original-motion',media.matches)
      doc.documentElement.toggleAttribute('data-ev-motion',media.matches)
      if(!media.matches)frame.contentWindow.scrollTo(0,0)
      layout()
    }
    const ro=new ResizeObserver(layout)
    ro.observe(scene)
    ro.observe(doc.body)
    sync()
    window.addEventListener('scroll',schedule,{passive:true})
    media.addEventListener('change',sync)
    return ()=>{
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('scroll',schedule)
      media.removeEventListener('change',sync)
      sheet.remove()
      doc.documentElement.removeAttribute('data-ev-motion')
      parts.forEach(({node})=>node.removeAttribute('data-ev-part'))
      total.removeAttribute('data-original-motion')
    }
  },[id,loaded,ref])
}
function OriginalStage({ item, i }) {
  const [id,title,url]=item
  const ref=useRef(null)
  const [active,setActive]=useState(i===0)
  const [loaded,setLoaded]=useState(false)

  useEffect(()=>{
    const current=ref.current
    const watch=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){setActive(true);watch.disconnect()}
    },{rootMargin:'2200px 0px'})
    watch.observe(current)
    // Visiting via a hash or using Next must initialise a far-off scene immediately.
    function followHash(){ if(window.location.hash==='#project-'+id)setActive(true) }
    window.addEventListener('hashchange',followHash)
    followHash()
    return ()=>{watch.disconnect();window.removeEventListener('hashchange',followHash)}
  },[id])
  useOriginalStage(id,ref,loaded)
  return <article ref={ref} id={'project-'+id} data-original-project={id} className={s.chapter} aria-label={title}>
    <div className={s.screen}>
      {active && <iframe title={title + ' original page'} src={'/project-stage/'+id+'.html'} onLoad={()=>setLoaded(true)} sandbox="allow-same-origin" tabIndex="-1"/>}
      <div className={s.navigation}>
        <span><b>0{i+1} / 05</b><span>{title}</span></span>
        <nav aria-label={title+' controls'}>
          <a href={url} target="_blank" rel="noreferrer">{id==='quisqueya'?'GitHub ↗':'Open original ↗'}</a>
          <a href={i+1<items.length?'#project-'+items[i+1][0]:'#notes'}>Next ↓</a>
        </nav>
        <i aria-hidden="true"/>
      </div>
    </div>
  </article>
}
export default function OriginalProjects(){
  const deck=useRef(null)
  return <section ref={deck} id="work" className={s.reel} aria-labelledby="work-title">
    <header className={s.intro}>
      <small>01 / SELECTED WORK</small>
      <h2 id="work-title">The original<br/>sites<span>.</span></h2>
      <p>Scroll to assemble each project’s own page, then keep going to explore it.</p>
      <a href="#project-kitty">Start with Kitty ↓</a>
    </header>
    {items.map((item,i)=><OriginalStage key={item[0]} item={item} i={i}/>)}
    <ProjectCursorCrew deck={deck}/>
  </section>
}
