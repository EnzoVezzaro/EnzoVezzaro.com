import LinkArrow from '../blocks/link-arrow'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import s from '../../styles/OriginalProjects.module.css'
import { stages } from './stage-registry'
import { attachStage } from './original-stage'

import { showcase as items } from '../../content/selected-work'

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
function previewReady(frame) {
  const doc = frame?.contentDocument
  return doc && doc.readyState !== 'loading' && doc.querySelector('main, #root, .w26')
}

function OriginalStage({ item, i }) {
  const { id, name: title, url }=item
  const ref=useRef(null)
  const [active,setActive]=useState(i===0)
  const [loaded,setLoaded]=useState(false)
  const [viewingPreview,setViewingPreview]=useState(false)
  const [attempt,setAttempt]=useState(0)
  const [unavailable,setUnavailable]=useState(false)

  function retry(){
    setUnavailable(false)
    setAttempt(n=>n+1)
  }

  useEffect(()=>{
    if(!active || loaded || unavailable) return
    // Sandboxed previews cannot run a script to signal DOMContentLoaded.
    // Start with the parsed page, even if an offscreen image delays load.
    const frame=ref.current.querySelector('iframe')
    const check=window.setInterval(()=>{
      if(previewReady(frame)) setLoaded(true)
    },100)
    const timeout=window.setTimeout(()=>setUnavailable(true),15000)
    return ()=>{
      window.clearInterval(check)
      window.clearTimeout(timeout)
    }
  },[active,loaded,unavailable,attempt])

  function frameLoaded(event){
    if(previewReady(event.currentTarget)){
      setLoaded(true)
      setUnavailable(false)
    }else if(attempt===0){
      retry()
    }else{
      setUnavailable(true)
    }
  }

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
    if(!frame?.contentWindow)return
    stages.get(root)?.finish()
    frame.contentWindow.scrollTo({top:viewingPreview?0:Number(root.dataset.previewDistance)||0,behavior:'instant'})
    setViewingPreview(!viewingPreview)
  }
  return <article ref={ref} tabIndex={-1} id={'project-'+id} data-original-project={id} className={s.chapter} aria-label={title}>
    <div className={s.screen}>
      <div className={s.viewport} data-project-viewport="">
        <div className={s.loading}>
          <p>{title}</p>
          {active && (unavailable
            ? <button type="button" onClick={retry}>Retry preview</button>
            : <span>Loading preview…</span>)}
        </div>
        {active && <iframe key={attempt} title={title + ' original page'} src={'/project-stage/'+id+'.html'}
          onLoad={frameLoaded}
          sandbox="allow-same-origin" tabIndex="-1" aria-hidden="true" />}
      </div>
      <div className={s.navigation} data-project-rail="">
        <span className={s.projectName}><b>0{i+1} / 05</b><span>{title}</span></span>
        <nav aria-label={title+' controls'}>
          <button className={s.previewJump} type="button" onClick={jumpPreview} disabled={!loaded}
            aria-label={viewingPreview?'Return to original hero':'Preview next section'}>{viewingPreview?'Top':'Preview'}</button>
          <a className={s.visit} href={url} target="_blank" rel="noreferrer">{id==='quisqueya'?'View on GitHub':'Visit site'} <LinkArrow /></a>
          <a className={s.next} href={i+1<items.length?'#project-'+items[i+1].id:'#github'}>Next <Arrow /></a>
        </nav>
        <span className={s.logoDock} data-project-logo-dock aria-hidden="true" />
        <i aria-hidden="true"/>
      </div>
    </div>
  </article>
}
function Arrow() {
  return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M8 3v10m-4-4 4 4 4-4" />
  </svg>
}
export default function OriginalProjects(){
  return <section id="work" tabIndex={-1} className={s.reel} aria-labelledby="work-title">
    <header className={s.intro}>
      <h2 id="work-title">Selected<br/>work<span>.</span></h2>
      <span className={s.introDock} data-logo-dock="" aria-hidden="true" />
      <p>A selection of projects I’ve built around the things I’m curious about: software development, games, hardware, and AI.</p>
      <a href="#project-kitty">Explore projects ↓</a>
      <Link href="/projects" prefetch={false}><a>Project archive <LinkArrow /></a></Link>
    </header>
    {items.map((item,i)=><OriginalStage key={item.id} item={item} i={i}/>)}
  </section>
}
