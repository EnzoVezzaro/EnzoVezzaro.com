import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import s from '../../styles/OriginalProjects.module.css'
import ProjectCursorCrew from './project-cursor-crew'
import { attachStage } from './original-stage'

const items = [
  ['kitty','Kitty Game Composer','https://kitty-game-composer.vercel.app/'],
  ['proagents','ProAgents','https://proagents.reposell.dev/'],
  ['quisqueya','Quisqueya','https://github.com/EnzoVezzaro/Quisqueya'],
  ['body4ai','Body4AI','https://www.body4ai.com/'],
  ['garage','AI Garage NYC','https://aigarage.nyc/#/2026'],
]
function useOriginalStage(id, ref, loaded) {
  useEffect(()=>{
    const total = ref.current
    const frame = total.querySelector('iframe')
    let doc
    try { doc = frame.contentDocument } catch { return }
    if (!loaded || !doc?.body || frame.getAttribute('src') !== '/project-stage/'+id+'.html') return
    return attachStage({ id, total, frame })
  },[id,loaded,ref])
}
function OriginalStage({ item, i }) {
  const [id,title,url]=item
  const ref=useRef(null)
  const [active,setActive]=useState(i===0)
  const [loaded,setLoaded]=useState(false)
  const [viewingPreview,setViewingPreview]=useState(false)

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
  function jumpPreview(){
    const root=ref.current
    const frame=root.querySelector('iframe')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches || !frame?.contentWindow)return
    frame.contentWindow.scrollTo({top:viewingPreview?0:Number(root.dataset.previewDistance)||0,behavior:'instant'})
    setViewingPreview(!viewingPreview)
  }
  return <article ref={ref} id={'project-'+id} data-original-project={id} className={s.chapter} aria-label={title}>
    <div className={s.screen}>
      {active && <iframe title={title + ' original page'} src={'/project-stage/'+id+'.html'} onLoad={()=>setLoaded(true)} sandbox="allow-same-origin" tabIndex="-1"/>}
      <div className={s.navigation}>
        <span><b>0{i+1} / 05</b><span>{title}</span></span>
        <nav aria-label={title+' controls'}>
          <button className={s.previewJump} type="button" onClick={jumpPreview} disabled={!loaded}
            aria-label={viewingPreview?'Return to original hero':'Preview next section'}>{viewingPreview?'Top ↑':'Section ↓'}</button>
          <a className={s.visit} href={url} target="_blank" rel="noreferrer">{id==='quisqueya'?'Visit GitHub ↗':'Visit site ↗'}</a>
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
      <h2 id="work-title">What I’ve<br/>been building<span>.</span></h2>
      <p>I’ve built tools for coding agents and helped people run AI on their own hardware. And I’ve been playing with weird ideas I’ve always wanted to build. Scroll to see the original work come together.</p>
      <a href="#project-kitty">Start with Kitty ↓</a>
      <Link href="/projects" prefetch={false}><a>Project archive ↗</a></Link>
    </header>
    {items.map((item,i)=><OriginalStage key={item[0]} item={item} i={i}/>)}
    <ProjectCursorCrew deck={deck}/>
  </section>
}
