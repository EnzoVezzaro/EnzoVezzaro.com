import Link from 'next/link'
import { useEffect, useRef } from 'react'
import OriginalProjects from './original-projects'
import LogoCompanion from './logo-companion'
import HstackFeature from './hstack-feature'
import { ClosingScene } from './project-reel'
import { crew } from './crew'
import s from '../../styles/Portfolio2027.module.css'

function Mark() {
  return <svg width="53" height="30" viewBox="0 0 53 30" aria-hidden="true" fill="currentColor">
    <path d="M0 3h21v5H0zm0 9h17v5H0zm0 9h21v5H0zM23 3h6l8 17L45 3h6L40 27h-6Z"/>
  </svg>
}

function Index() {
  return <>
    <section id="notes" className={s.notes}>
      <small>02 / Why I build</small>
      <div>
        <h2>Still building<span>.</span></h2>
        <p>I got into programming through my wife’s coursework. I didn’t expect it to become my job. I just liked that something I typed could turn into something another person could use.</p>
        <p>Now I build coding agents and tools that coordinate them. I use AI in my own work. It can write a patch in seconds, but someone still has to ask if it solves the right problem and take responsibility when it breaks.</p>
        <p>I’m Italian and Dominican. I want a developer back home in the Dominican Republic to be able to use these tools without a big company’s budget. That’s one reason I put my work out in the open.</p>
        <nav className={s.storyLinks} aria-label="More about Enzo’s work">
          <a href="https://github.com/EnzoVezzaro/EnzoVezzaro/blob/main/MANIFIESTO.md">Read my manifesto <span lang="es">(en español)</span> ↗</a>
          <a href="https://github.com/EnzoVezzaro">GitHub ↗</a>
          <a href="https://www.linkedin.com/feed/update/urn:li:activity:7538595719042043904/">My LinkedIn post ↗</a>
          <Link href="/articles" prefetch={false}><a>Articles ↗</a></Link>
        </nav>
        <details><summary>What the ten agents changed</summary>
          <p>This rebuild is a browser animation. No AI requests are sent.</p>
          <ol>{crew.map(([tag, action]) => <li key={tag}><strong>{tag}</strong> {action}</li>)}</ol>
        </details>
      </div>
    </section>
  </>
}

// Original project documents load near the viewport and expand their scroll
// chapters once measured. Keep a clicked anchor in place through those layout
// shifts, then give scroll back to the visitor on their next input.
function useEditionAnchors(root, ready) {
  useEffect(() => {
    if (!ready || !root.current) return
    const scope = root.current
    let target = null, frame = 0, timer = 0
    function stop() {
      target = null
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      frame = 0
    }
    function align() {
      frame = 0
      if (target && Math.abs(target.getBoundingClientRect().top) > 1) {
        target.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
    }
    function schedule() {
      if (target && !frame) frame = requestAnimationFrame(align)
    }
    function follow(hash) {
      if (!/^#(?:hero|work|hstack|notes|contact|project-[a-z]+)$/.test(hash)) return
      const next = scope.querySelector(hash)
      if (!next) return
      stop()
      target = next
      schedule()
      timer = window.setTimeout(stop, 4500)
    }
    function click(event) {
      const link = event.target.closest?.('a[href^="#"]')
      if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) follow(link.hash)
    }
    function key(event) {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Tab', ' '].includes(event.key)) stop()
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(scope)
    scope.addEventListener('click', click)
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })
    window.addEventListener('pointerdown', stop, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      stop()
      observer.disconnect()
      scope.removeEventListener('click', click)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
      window.removeEventListener('pointerdown', stop)
      window.removeEventListener('keydown', key)
    }
  }, [root, ready])
}

export default function Edition({ step, replay, reset }) {
  const root = useRef(null)
  useEditionAnchors(root, step === 10)
  return <div ref={root} className={s.night} inert={step < 10 ? '' : undefined}>
    <div className={s.wrap}>
      <header id="navigation" className={s.top}>
        <a href="#hero" aria-label="Enzo Vezzaro"><Mark /></a><small className={s.siteIdent}><i /> New York City <span>/</span> 2027</small>
        <nav aria-label="Portfolio">
          <a id="index-link" href="#work">Work{step >= 8 && <sup>05</sup>}</a>
          {step >= 8 && <a href="#hstack">HSTACK</a>}
          <a href="#notes">About</a>
          {step >= 9 && <a href="#contact">Contact ↗</a>}
        </nav>
      </header>
      <section id="hero" className={s.hero} aria-labelledby="hero-title">
        <div className={s.copy}>
          <aside className={s.heroSide} aria-label="About Enzo">
            <small className={s.subtitle}>Software engineer <span>/</span> New York</small>
            <div id="intro" className={s.signal}>
              <div className={s.signalHead}><small>On the record</small><small>NYC / 01</small></div>
              {step >= 4 && <p>I’ve been building software for over a decade. Apparently, I’m supposed to be obsolete by now. Instead, I’m building the AI tools that were supposed to replace me.</p>}
            </div>
            <div className={s.signalTrack} aria-hidden="true"><i /><i /><i /></div>
          </aside>
          <h1 id="hero-title" tabIndex="-1"><b>Enzo</b><br /><b>Vezzaro<span>.</span></b></h1>
          <div id="links" className={s.actions}>
            {step >= 5 && <><a href="#work">Explore work <span>↓</span></a><a href="#notes">Why I build <span>↘</span></a></>}
          </div>
        </div>
        <LogoCompanion step={step} />
        <div className={s.platform} aria-hidden="true"><span>01</span> <i /> <span>Portfolio / 2027</span></div>
      </section>
      <div id="edition-tools" className={s.rail}>
        <small>PORTFOLIO / 2027</small>
        {step === 10 && <><button onClick={replay}><span aria-hidden="true">↺</span> Replay the rebuild</button>
          <button onClick={reset}>Back to classic</button></>}
      </div>
    </div>
    {step >= 8 && <>
      <HstackFeature />
      <OriginalProjects />
      <div className={s.wrap + ' ' + s.storyWrap}><Index /></div>
      <ClosingScene />
    </>}
  </div>
}
