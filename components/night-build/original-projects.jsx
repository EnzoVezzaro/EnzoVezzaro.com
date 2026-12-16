import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import s from '../../styles/OriginalProjects.module.css'
import CardCursors from './card-cursors'
import { attachStage } from './original-stage'

const items = [
  ['kitty','Kitty Game Composer','https://kitty-game-composer.vercel.app/'],
  ['proagents','ProAgents','https://proagents.reposell.dev/'],
  ['quisqueya','Quisqueya','https://github.com/EnzoVezzaro/Quisqueya'],
  ['body4ai','Body4AI','https://www.body4ai.com/'],
  ['garage','AI Garage NYC','https://aigarage.nyc/#/2026'],
]
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function useOriginalStage(id, ref, loaded) {
  useBrowserLayoutEffect(()=>{
    const total = ref.current
    const frame = total.querySelector('iframe')
    let doc
    try { doc = frame?.contentDocument } catch { return }
    if (!loaded || !doc?.body || frame.getAttribute('src') !== '/project-stage/'+id+'.html') return
    const detach = attachStage({ id, total, frame })
    total.setAttribute('data-stage-ready', '')
    total.dispatchEvent(new Event('portfolio-stage-ready', { bubbles: true }))
    return () => { total.removeAttribute('data-stage-ready'); detach() }
  },[id,loaded,ref])
}
function OriginalStage({ item, i }) {
  const [id,title,url]=item
  const ref=useRef(null)
  const [active,setActive]=useState(i===0)
  const [loaded,setLoaded]=useState(false)
  const [viewingPreview,setViewingPreview]=useState(false)
  const [unavailable,setUnavailable]=useState(false)

  useEffect(()=>{
    if(!active || loaded) return
    const timeout = window.setTimeout(()=>setUnavailable(true), 6500)
    return ()=>window.clearTimeout(timeout)
  },[active,loaded])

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
  return <article ref={ref} tabIndex={-1} id={'project-'+id} data-original-project={id} className={s.chapter} aria-label={title}>
    <div className={s.screen}>
      <div className={s.viewport} data-project-viewport="">
        <div className={s.loading}>
          <p>{title}</p>
          {active && <span>{unavailable ? 'Preview unavailable. Open the original below.' : 'Loading the original page…'}</span>}
        </div>
        {active && <iframe title={title + ' original page'} src={'/project-stage/'+id+'.html'}
          onLoad={e=>{if (e.currentTarget.contentDocument?.querySelector('main, #root, .w26')) setLoaded(true); else setUnavailable(true)}}
          sandbox="allow-same-origin" tabIndex="-1" aria-hidden="true" />}
      </div>
      <div className={s.navigation} data-project-rail="">
        <span className={s.projectName}><b>0{i+1} / 05</b><span>{title}</span></span>
        <nav aria-label={title+' controls'}>
          <button className={s.previewJump} type="button" onClick={jumpPreview} disabled={!loaded}
            aria-label={viewingPreview?'Return to original hero':'Preview next section'}>{viewingPreview?'Top':'Section'}</button>
          <a className={s.visit} href={url} target="_blank" rel="noreferrer">{id==='quisqueya'?'Visit GitHub':'Visit site'} <Arrow external /></a>
          <a className={s.next} href={i+1<items.length?'#project-'+items[i+1][0]:'#contact'}>Next <Arrow /></a>
        </nav>
        <span className={s.logoDock} data-project-logo-dock aria-hidden="true" />
        <i aria-hidden="true"/>
      </div>
    </div>
  </article>
}
function Arrow({ external = false }) {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d={external ? 'M4 12 12 4M6 4h6v6' : 'M8 3v10m-4-4 4 4 4-4'} />
  </svg>
}
export default function OriginalProjects(){
  return <section id="work" tabIndex={-1} className={s.reel} aria-labelledby="work-title">
    <header className={s.intro}>
      <h2 id="work-title">What I’ve<br/>been building<span>.</span></h2>
      <span className={s.introDock} data-logo-dock="" aria-hidden="true" />
      <p>I’ve built tools for coding agents and helped people run AI on their own hardware. And I’ve been playing with weird ideas I’ve always wanted to build. Scroll to watch the agents assemble each original page.</p>
      <a href="#project-kitty">Start with Kitty ↓</a>
      <Link href="/projects" prefetch={false}><a>Project archive ↗</a></Link>
    </header>
    {items.map((item,i)=><OriginalStage key={item[0]} item={item} i={i}/>)}
    <CardCursors />
  </section>
}
