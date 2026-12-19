import LinkArrow from '../blocks/link-arrow'
import Link from 'next/link'
import hero from '../../content/index/hero-2027.json'
import { useEffect, useLayoutEffect, useRef } from 'react'
import HeroProjects from './hero-projects'
import Teaching from './teaching'
import Activism from './activism'
import GithubLab from './github-lab'
import Metaverse from './metaverse'
import Eras from './eras'
import OriginalProjects from './original-projects'
import LogoCompanion from './logo-companion'
import HstackFeature from './hstack-feature'
import { ClosingScene } from './project-reel'
import s from '../../styles/Portfolio2027.module.css'

export const motif = '/img/night-build/enzo-companion.webp'

// Enzo's original artwork is the brand. It starts here, in its socket; the 3D
// companion launches from this exact box and the location becomes the home link.
function Brand() {
  return <a id="brand-home" href="#hero" className={s.brand} aria-label="Enzo Vezzaro, back to top">
    <span className={s.socket} data-logo-origin="">
      {/* eslint-disable-next-line @next/next/no-img-element -- Preserve exact transparent artwork. */}
      <img src={motif} width="34" height="34" alt="" />
    </span>
    <small className={s.siteIdent}>New York City <span>/</span> 2027</small>
    <span className={s.homeText}>Home</span>
  </a>
}

function Index() {
  return <>
    <section id="notes" tabIndex={-1} className={s.notes}>
      <div className={s.notesSide}>
        <small>Why I build</small>
        <span className={s.notesDock} data-logo-dock="" aria-hidden="true" />
      </div>

      <div>
        <h2>
          Writing code was never the whole job<span>.</span>
        </h2>

        <p>
          I got into programming by helping my wife with her
          homework. I guess that’s one way to accidentally find your career.
        </p>
        <p>
          Today, I build software for a living, and I spend a lot of time working
          with AI agents. They can write code, put together prototypes, fix bugs,
          and sometimes get things done faster than I can finish my coffee.
        </p>

        <p>
          But here’s the thing: 
          <strong style={{ fontSize: 20, marginTop: 10 }}>
          Just because it runs doesn't mean it works. And just because it works doesn't mean it's any good 😅.
          </strong>     
        </p>
        <p>
          When an agent hands me a working
          prototype, I still have questions. Does it actually solve the problem?
          Are we collecting data we don’t really need? What happens when someone
          does something we never thought of? And, most importantly, would I
          actually want someone to use this?
        </p>

        <p>
          That’s the part I don’t want us to lose.
        </p>

        <p>
          I still remember spending entire afternoons fighting npm dependencies,
          wondering why something that worked yesterday had suddenly decided to
          ruin my day. A lot of what I know today came from developers who
          shared their code, explained their mistakes, answered questions, and
          made it a little easier for the next person.
        </p>

        <p>
          I benefited from that more times than I can count. So I want to give
          some of that back.
        </p>

        <p>
          I share the tools I build, the instructions I use, and the workflows
          I’m figuring out along the way. Not because I have everything figured
          out (far from it), but because someone else might find something useful,
          learn something new, or build something even better with it.
        </p>

        <p>
          And I especially want more people back home in the Dominican Republic
          to have access to these opportunities. You shouldn’t need another
          expensive subscription just to experiment, learn, or start building
          something of your own.
        </p>

        <p>
          There’s so much talent out there. Sometimes people just need access,
          a little guidance, and someone willing to share what they’ve learned.
        </p>

        <p>
          <strong style={{ fontSize: 20 }}>
            If something I build or share helps you get started, saves you a few
            hours of frustration, or gives you an idea worth exploring, then
            it’s already worth sharing.
          </strong>
        </p>

        <p>Let’s build more. And let’s help each other get as far as they can. 🇩🇴🇮🇹🇺🇸</p>

        <nav className={s.storyLinks} aria-label="More about Enzo’s work">
          <a
            href="https://github.com/EnzoVezzaro/EnzoVezzaro/blob/main/MANIFIESTO.md"
            target="_blank"
            rel="noreferrer"
          >
            Read my manifesto (in Spanish)<LinkArrow />
          </a>

          <a
            href="https://github.com/EnzoVezzaro"
            target="_blank"
            rel="noreferrer"
          >
            GitHub<LinkArrow />
          </a>

          <a href="#activism">My activism ↓</a>

          <Link href="/articles" prefetch={false}>
            <a>Articles<LinkArrow /></a>
          </Link>
        </nav>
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
      if (!/^#(?:hero|work|hstack|notes|activism|github|metaverse|eras|teaching|contact|project-[a-z]+)$/.test(link.hash)) return
      scope.querySelector(link.hash)?.focus({ preventScroll: true })
    }
    scope.addEventListener('click', click)
    return () => scope.removeEventListener('click', click)
  }, [root, ready])
}

export default function Edition({ step, restored, replay, reset }) {
  const root = useRef(null)
  // The classic avatar sits in a centered column. Measure it before first paint
  // so the cover and the new mark share an origin at every viewport width.
  useLayoutEffect(() => {
    const cover = root.current
    if (!cover.hasAttribute('data-revealing')) return
    const avatar = document.querySelector('#Navbar img')?.getBoundingClientRect()
    if (!avatar?.width || avatar.bottom <= 0) return
    const mark = cover.querySelector('[data-logo-origin]')
    const box = mark.getBoundingClientRect()
    const x = avatar.left + avatar.width / 2
    const y = avatar.top + avatar.height / 2
    const dx = x - box.left - box.width / 2
    const dy = y - box.top - box.height / 2
    cover.style.setProperty('--origin', `${x}px ${y}px`)
    cover.style.setProperty('--radius', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2}px`)
    const motion = mark.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${avatar.width / box.width})` },
      { transform: 'none' }
    ], { duration: 620, easing: 'cubic-bezier(.55,0,.25,1)' })
    return () => motion.cancel()
  }, [])
  useEditionAnchors(root, step === 10)
  return <div ref={root} data-edition-root="" className={s.night} data-revealing={step < 5 ? '' : undefined} inert={step < 10 ? '' : undefined}>
    <div className={s.wrap}>
      <header id="navigation" className={s.top}>
        <Brand />
        <nav data-assemble="nav" aria-label="Portfolio">
          <a href="#notes">About</a>
          <a href="#hstack">HSTACK</a>
          <a id="index-link" href="#work">Work</a>
          <a href="#contact">Contact<LinkArrow /></a>
        </nav>
      </header>
      <section id="hero" className={s.hero} tabIndex={-1} aria-labelledby="hero-title">
        <div className={s.copy}>
          <aside className={s.heroSide} aria-label="About Enzo">
            <small data-assemble="role" className={s.subtitle}>Software engineer <span>/</span> NYC</small>
            <p id="intro" data-assemble="profile" className={s.signal}>{hero.paragraph} <strong>{hero.punchline}</strong></p>
            <HeroProjects />
            <nav data-assemble="chapters" className={s.sideIndex} aria-label="Chapters">
              <a href="#notes"><b>01</b>Story<i aria-hidden="true">↘</i></a>
              <a href="#hstack"><b>02</b>HSTACK<i aria-hidden="true">↘</i></a>
              <a href="#work"><b>03</b>Selected work<i aria-hidden="true">↓</i></a>
              <a href="#github"><b>04</b>GitHub<i aria-hidden="true">↓</i></a>
              <a href="#metaverse"><b>05</b>Web3<i aria-hidden="true">↓</i></a>
              <a href="#eras"><b>06</b>The eras<i aria-hidden="true">↓</i></a>
              <a href="#activism"><b>07</b>Activism<i aria-hidden="true">↓</i></a>
              <a href="#teaching"><b>08</b>Teaching<i aria-hidden="true">↓</i></a>
              <a href="#contact"><b>09</b>Contact<i aria-hidden="true">↘</i></a>
            </nav>
          </aside>
          <div className={s.identity}>
            <h1 id="hero-title" tabIndex="-1"><b data-assemble="first">Enzo</b><br /><b data-assemble="last">Vezzaro<span>.</span></b></h1>
            <p className={s.tagline} data-assemble="tagline">{hero.tagline}</p>
          </div>
          <div data-assemble="explore" id="links" className={s.actions}>
            <a href="#work">See my work <span>↓</span></a><a href="#notes">Why I build <span>↘</span></a>
          </div>
        </div>
        <LogoCompanion step={step} restored={restored} />
        <div data-assemble="edition" className={s.platform} aria-hidden="true"><i /> <span>Portfolio / 2027</span></div>
      </section>
      <div id="edition-tools" className={s.rail}>
        <small aria-hidden="true" />
        {step === 10 && <><button onClick={replay}><span aria-hidden="true">↺</span> Replay intro</button>
          <button onClick={reset}>Classic portfolio</button></>}
      </div>
    </div>
    <div className={s.wrap + ' ' + s.storyWrap}><Index /></div>
    <HstackFeature />
    <OriginalProjects />
    <GithubLab />
    <Metaverse />
    <Eras />
    <Activism />
    <Teaching />
    <ClosingScene />
  </div>
}
