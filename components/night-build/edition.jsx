import Link from 'next/link'
import { useEffect, useRef } from 'react'
import OriginalProjects from './original-projects'
import LogoCompanion from './logo-companion'
import HstackFeature from './hstack-feature'
import { ClosingScene } from './project-reel'
import { crew } from './crew'
import s from '../../styles/Portfolio2027.module.css'

const motif = '/img/night-build/enzo-companion.png'

// Enzo's original artwork is the brand. It starts here, in its socket; the 3D
// companion launches from this exact box and the socket keeps only a station dot.
function Brand() {
  return <a id="brand-home" href="#hero" className={s.brand} aria-label="Enzo Vezzaro, back to top">
    <span className={s.socket} data-logo-origin="">
      {/* eslint-disable-next-line @next/next/no-img-element -- Preserve exact transparent artwork. */}
      <img src={motif} width="34" height="34" alt="" />
    </span>
  </a>
}

function Index() {
  return <>
    <section id="notes" tabIndex={-1} className={s.notes}>
      <div className={s.notesSide}><small>Why I build</small><span className={s.notesDock} data-logo-dock="" aria-hidden="true" /></div>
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

// Keep fragment navigation native: chapters reserve their track before loading.
function useEditionAnchors(root, ready) {
  useEffect(() => {
    if (!ready || !root.current) return
    const scope = root.current
    function click(event) {
      const link = event.target.closest?.('a[href^="#"]')
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      if (!/^#(?:hero|work|hstack|notes|contact|project-[a-z]+)$/.test(link.hash)) return
      scope.querySelector(link.hash)?.focus({ preventScroll: true })
    }
    scope.addEventListener('click', click)
    return () => scope.removeEventListener('click', click)
  }, [root, ready])
}

export default function Edition({ step, replay, reset }) {
  const root = useRef(null)
  useEditionAnchors(root, step === 10)
  return <div ref={root} className={s.night} inert={step < 10 ? '' : undefined}>
    <div className={s.wrap}>
      <header id="navigation" className={s.top}>
        <Brand /><small className={s.siteIdent}><i /> New York City <span>/</span> 2027</small>
        <nav aria-label="Portfolio">
          <a href="#notes">About</a>
          {step >= 8 && <a href="#hstack">HSTACK</a>}
          <a id="index-link" href="#work">Work</a>
          {step >= 9 && <a href="#contact">Contact ↗</a>}
        </nav>
      </header>
      <section id="hero" className={s.hero} tabIndex={-1} aria-labelledby="hero-title">
        <div className={s.copy}>
          <aside className={s.heroSide} aria-label="About Enzo">
            <small className={s.subtitle}>Software engineer <span>/</span> New York</small>
            <div className={s.sideBody}>
              <div id="intro" className={s.signal}>
                <div className={s.signalHead}>
                  <small>Signal / 01</small>
                  <small>Now</small>
                </div>
                {step >= 4 && <p>I’ve been building software for over a decade. Apparently, I’m supposed to be obsolete by now. Instead, I’m building the AI tools that were supposed to replace me.</p>}
              </div>
              <div className={s.signalTrack} aria-hidden="true"><i /><i /><i /></div>
            </div>
            <nav className={s.sideIndex} aria-label="Chapters">
              <a href="#notes"><b>01</b>Story<i aria-hidden="true">↘</i></a>
              <a href="#hstack"><b>02</b>HSTACK<i aria-hidden="true">↘</i></a>
              <a href="#work"><b>03</b>Selected work<i aria-hidden="true">↓</i></a>
              <a href="#contact"><b>04</b>Let’s build<i aria-hidden="true">↘</i></a>
            </nav>
          </aside>
          <h1 id="hero-title" tabIndex="-1"><b>Enzo</b><br /><b>Vezzaro<span>.</span></b></h1>
          <div id="links" className={s.actions}>
            {step >= 5 && <><a href="#work">Explore work <span>↓</span></a><a href="#notes">Why I build <span>↘</span></a></>}
          </div>
        </div>
        <LogoCompanion step={step} />
        <div className={s.platform} aria-hidden="true"><i /> <span>Portfolio / 2027</span></div>
      </section>
      <div id="edition-tools" className={s.rail}>
        <small aria-hidden="true" />
        {step === 10 && <><button onClick={replay}><span aria-hidden="true">↺</span> Replay the rebuild</button>
          <button onClick={reset}>Back to classic</button></>}
      </div>
    </div>
    {step >= 8 && <>
      <div className={s.wrap + ' ' + s.storyWrap}><Index /></div>
      <HstackFeature />
      <OriginalProjects />
      <ClosingScene />
    </>}
  </div>
}
