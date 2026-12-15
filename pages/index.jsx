import Head from 'next/head'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import featured from '../content/projects/featured.json'
import styles from '../styles/Portfolio2027.module.css'

const crew = [
  ['INK', 'Prints the palette', '#f6dd63', 'hero', 15, 33],
  ['SIGN', 'Re-marks the masthead', '#ff9ab0', 'navigation', 20, 12],
  ['TYPE', 'Sets the headline', '#f7e6cd', 'hero', 36, 45],
  ['EDIT', 'Rewrites the introduction', '#9adcea', 'hero', 28, 68],
  ['MAP', 'Makes a new index', '#b5e7a3', 'navigation', 67, 13],
  ['CURATE', 'Selects the work', '#ffc39a', 'work', 12, 82],
  ['GRID', 'Rebuilds the composition', '#ddbdff', 'hero', 64, 47],
  ['DEPTH', 'Registers the scroll layers', '#9aceff', 'plate', 83, 55],
  ['RELAY', 'Opens the contact channel', '#ffc9dd', 'contact', 76, 84],
  ['VERIFY', 'Hands over the finished edition', '#e9efa7', 'controls', 47, 74],
]
const work = [
  { id: '01', name: 'Kitty Game Composer', kind: 'Creative tools', detail: 'A workspace for building, testing and playing games.', link: 'https://github.com/EnzoVezzaro/game-composer', mark: '⌘' },
  { id: '02', name: 'ProAgents', kind: 'Agent workflows', detail: 'Reusable professional roles for AI agents, shipped in the open.', link: 'https://github.com/EnzoVezzaro/proagents', mark: '⤨' },
  { id: '03', name: 'Quisqueya', kind: 'Playable history', detail: 'A browser game that tells Dominican history through exploration and an in-game museum.', link: 'https://enzovezzaro.github.io/Quisqueya/', mark: '◇' },
  { id: '04', name: 'Body4AI', kind: 'Independent publishing', detail: 'Hands-on reviews and a catalog of AI hardware, from wearables to robotics.', link: 'https://www.body4ai.com/', mark: '⊹' },
  { id: '05', name: 'AI Garage NYC', kind: 'Local AI', detail: 'Hands-on help choosing hardware and setting up local AI with the people who will use it.', link: 'https://aigarage.nyc/', mark: '✳' },
]

function EditionPlate({ registered, plateRef }) {
  return (
    <div id="plate" ref={plateRef} data-registered={registered} className={styles.plate} aria-hidden="true">
      <span className={styles.calibration}>EV—27 &nbsp; / &nbsp; REGISTRATION STUDY</span>
      <div className={styles.plateField} />
      <svg className={styles.plateBack} viewBox="0 0 460 440" fill="none">
        <path d="M230 38 408 140v157L230 400 52 297V140L230 38Z" stroke="currentColor" strokeWidth="1" />
        <path d="M52 140 230 243l178-103M230 243v157M230 38v205" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
        <path d="M0 220h460M230 0v440" stroke="currentColor" strokeWidth="1" opacity=".35" />
      </svg>
      <svg className={styles.plateCore} viewBox="0 0 460 440" fill="none">
        <path d="M230 70 365 147l-135 78-135-78 135-77Z" fill="var(--sheet-a)" stroke="currentColor" strokeWidth="2" />
        <path d="M95 174l135 78 135-78v31l-135 78-135-78v-31Z" fill="var(--sheet-b)" stroke="currentColor" strokeWidth="2" />
        <path d="M95 236l135 78 135-78v31l-135 78-135-78v-31Z" fill="var(--sheet-c)" stroke="currentColor" strokeWidth="2" />
        <path d="m95 174 135 78 135-78M230 252v31m0 31v31M195 147l35-20 35 20-35 20-35-20Z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M95 147v27m270-27v27M95 205v31m270-31v31" stroke="currentColor" strokeDasharray="3 5" />
      </svg>
      <svg className={styles.plateFront} viewBox="0 0 460 440" fill="none">
        <circle cx="230" cy="221" r="207" stroke="currentColor" strokeDasharray="1 5" opacity=".7" />
        <circle cx="230" cy="221" r="4" fill="var(--accent)" />
        <path d="M65 105v24m-12-12h24m313 194v24m-12-12h24M354 80v12m-6-6h12M105 346v12m-6-6h12" stroke="currentColor" />
        <path d="M325 111h82m-82 217h82" stroke="currentColor" strokeDasharray="3 4" />
      </svg>
      <span className={styles.plateLabel}>FIG. 01 &nbsp; / &nbsp; LAYERS IN REGISTER</span>
    </div>
  )
}

export default function Portfolio2027() {
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(false)
  const plateRef = useRef(null)
  const control = useRef(null)
  const overlay = useRef(null)
  const working = useRef(false)
  const focusAfter = useRef(false)
  const done = step === crew.length
  const registered = step >= 8

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setStep(value => Math.min(crew.length, value + 1))
    }, 440)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (done && running) {
      working.current = false
      setRunning(false)
    }
    if (!running && focusAfter.current) {
      focusAfter.current = false
      control.current?.focus({ preventScroll: true })
    }
  }, [done, running])

  useEffect(() => {
    if (!registered || !plateRef.current) return
    const node = plateRef.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let watching = false
    function update() {
      frame = 0
      const rect = node.getBoundingClientRect()
      const amount = reduced.matches ? 0 : Math.max(-1, Math.min(1, (window.innerHeight / 2 - rect.top - rect.height / 2) / Math.max(1, window.innerHeight / 2)))
      node.style.setProperty('--back-shift', amount * -22 + 'px')
      node.style.setProperty('--core-shift', amount * 15 + 'px')
      node.style.setProperty('--front-shift', amount * 39 + 'px')
    }
    function queue() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !watching) {
        watching = true
        window.addEventListener('scroll', queue, { passive: true })
        queue()
      } else if (!entry.isIntersecting && watching) {
        watching = false
        window.removeEventListener('scroll', queue)
      }
    })
    observer.observe(node)
    window.addEventListener('resize', queue)
    reduced.addEventListener('change', queue)
    queue()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      reduced.removeEventListener('change', queue)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [registered])

  useEffect(() => {
    if (!running || !overlay.current || !crew[step]) return
    const [tag, , , id] = crew[step]
    const pointer = overlay.current.querySelector(`[data-agent="${tag}"]`)
    const target = document.getElementById(id)
    if (!pointer || !target) return
    const box = target.getBoundingClientRect()
    if (box.bottom < 0 || box.top > window.innerHeight - 72) return
    const x = Math.min(window.innerWidth - 65, box.left + Math.min(box.width * .62, 410))
    const y = Math.min(window.innerHeight - 85, Math.max(28, box.top + Math.min(box.height * .28, 165)))
    pointer.style.setProperty('--active-x', x + 'px')
    pointer.style.setProperty('--active-y', y + 'px')
    return () => {
      pointer.style.removeProperty('--active-x')
      pointer.style.removeProperty('--active-y')
    }
  }, [running, step])

  function finish() {
    working.current = false
    focusAfter.current = true
    setStep(crew.length)
    setRunning(false)
  }

  function start() {
    if (working.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }
    working.current = true
    focusAfter.current = true
    setStep(0)
    setRunning(true)
  }

  function reset() {
    working.current = false
    focusAfter.current = true
    setRunning(false)
    setStep(0)
    control.current?.focus({ preventScroll: true })
  }

  return (
    <div className={styles.site} data-step={step} data-ink={step >= 1} data-typography={step >= 3} data-grid={step >= 7}>
      <Head>
        <title>Enzo Vezzaro · Portfolio / 2027</title>
        <meta name="description" content="Enzo Vezzaro, software engineer in New York. Open-source tools, local AI, and playable history." />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="Portfolio notes for assistants" />
      </Head>
      <a className={styles.skipLink} href="#main-content">Skip to content</a>
      <header id="navigation" className={styles.header}>
        <Link href="/" prefetch={false}><a className={styles.brand}>
          {step >= 2 ? <><span className={styles.brandMark}>EV</span><span>VEZZARO <small>ED. 27</small></span></> : <span>Enzo Vezzaro<span className={styles.dot}>.</span></span>}
        </a></Link>
        <nav aria-label="Main navigation">
          {step >= 5 ? <><a href="#work">Work</a><a href="#notes">Field notes</a><a href="#contact">Contact <span aria-hidden="true">↗</span></a></> : <><Link href="/projects" prefetch={false}><a>Projects</a></Link><Link href="/articles" prefetch={false}><a>Articles</a></Link><a href="#contact">Contact</a></>}
        </nav>
      </header>

      <main id="main-content">
        <section id="hero" className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroCopy}>
            <div className={styles.eyebrow}><span /> {step >= 2 ? 'INDEPENDENT ENGINEER / NEW YORK' : 'SOFTWARE ENGINEER / NEW YORK'}</div>
            <h1 id="hero-title">{step >= 3 ? <>Enzo<br/><em>Vezzaro<span>.</span></em></> : <>Enzo Vezzaro<span>.</span></>}</h1>
            <p>{step >= 4 ? 'I build open-source tools, set up AI on people’s own hardware, and make games about things that matter to me.' : 'Software engineer building for the web, open source and applied AI.'}</p>
            <div id="controls" className={styles.controls}>
              <div className={styles.buttons}>
                {!running && !done && <button ref={control} className={styles.cta} onClick={start}><span aria-hidden="true">✳</span> Run the 2027 rebuild <span aria-hidden="true">↗</span></button>}
                {running && <button className={styles.cta} onClick={finish} autoFocus>Skip animation <span aria-hidden="true">↗</span></button>}
                {done && <button ref={control} className={styles.cta} onClick={start}><span aria-hidden="true">↺</span> Replay the rebuild</button>}
                {(running || done) && <button className={styles.textButton} onClick={reset}>{running ? 'Cancel' : 'Back to classic'}</button>}
              </div>
              <p className={styles.microcopy}>Interactive demo · 10 simulated agents · no AI calls</p>
              <p className={styles.status} aria-live="polite" aria-atomic="true">
                {done ? '2027 edition assembled.' : running ? 'The crew is rebuilding the page.' : 'Classic edition.'}
              </p>
            </div>
          </div>
          {step >= 7 ? <EditionPlate registered={registered} plateRef={plateRef} /> : <aside className={styles.spec} aria-label="Portfolio edition"><span>PERSONAL SITE</span><strong>EV.</strong><span>CLASSIC / ARCHIVE</span></aside>}
          <div className={styles.heroRail} aria-hidden="true"><span>{step >= 7 ? 'FIG. 01 — THE REBUILD' : 'PROFILE — CLASSIC'}</span><span>{done ? '2027 / RELEASE' : 'NEW YORK, NY'}</span></div>
        </section>

        {step >= 6 ? (
          <section id="work" className={styles.work} aria-labelledby="work-title">
            <div className={styles.workIntro}>
              <span className={styles.label}>01 / INDEX</span>
              <h2 id="work-title">Out in<br/>the world<span>.</span></h2>
              <p>Five things you can open, run or read.</p>
            </div>
            <div className={styles.workList}>
              {work.map(project => <a key={project.id} href={project.link} className={styles.project}>
                <span className={styles.projectId}>{project.id} /</span>
                <div><span className={styles.label}>{project.kind}</span><h3>{project.name}</h3><p>{project.detail}</p></div>
                <span className={styles.projectMark} aria-hidden="true">{project.mark}</span>
                <span className={styles.arrow} aria-hidden="true">↗</span>
              </a>)}
            </div>
          </section>
        ) : (
          <section id="work" className={styles.classicWork} aria-labelledby="work-title">
            <h2 id="work-title">Featured projects</h2>
            <div className={styles.classicCards}>{featured.slice(0, 3).map(project => <a key={project.project} href={project.url}><h3>{project.project}</h3><p>{project.description}</p><span aria-hidden="true">↗</span></a>)}</div>
            <Link href="/projects" prefetch={false}><a>Browse all projects <span aria-hidden="true">↗</span></a></Link>
          </section>
        )}
        <section id="notes" className={styles.notes}>
          <span className={styles.label}>{step >= 8 ? '02 / FIELD NOTES' : 'ABOUT'}</span>
          <h2>{step >= 8 ? 'Good tools let people do more on their own terms.' : 'About me'}</h2>
          <div><p>I’m a software engineer with over a decade of experience. I’ve worked on data publishing with Ocean Protocol and built web and mobile software at expert.ai and Eleva.</p><Link href="/articles" prefetch={false}><a>Read the articles <span aria-hidden="true">↗</span></a></Link>{done && <details className={styles.logDetails}><summary>What the ten agents changed</summary><ol>{crew.map(([tag, action]) => <li key={tag}><strong>{tag}</strong> {action}</li>)}</ol></details>}</div>
        </section>
        <footer id="contact" className={styles.footer}>
          <span className={styles.label}>{step >= 9 ? '03 / OPEN CHANNEL' : 'CONTACT'}</span>
          <h2>{step >= 9 ? 'Let’s make something worth using.' : 'Get in touch'}</h2>
          <a className={styles.contact} href="mailto:enzo-vezzaro@live.it">Send an email <span aria-hidden="true">↗</span></a>
          <div className={styles.footerRail}><span>ENZO VEZZARO / {step >= 9 ? 'EDITION 2027' : 'NEW YORK'}</span><a href="https://github.com/EnzoVezzaro">GitHub ↗</a><a href="https://www.linkedin.com/in/enzo-vezzaro/">LinkedIn ↗</a>{step >= 9 && <a href="/llms.txt">Agent notes ↗</a>}</div>
        </footer>
      </main>

      {running && <div ref={overlay} className={styles.choreography} aria-hidden="true">
        <div className={styles.runLog}><strong>REBUILD / {String(step).padStart(2, '0')} OF 10</strong><span>{crew[Math.min(step, crew.length - 1)][1]}</span><div className={styles.meter}><i style={{ width: (step / crew.length * 100) + '%' }} /></div></div>
        {crew.map(([tag, action, color, target, x, y], index) => (
          <div key={tag} className={styles.cursor} title={action} data-agent={tag} data-target={target} data-active={step === index} data-applied={step > index} style={{ '--cursor-ink': color, '--x': x + '%', '--y': y + '%', '--index': index }}>
            <svg viewBox="0 0 18 21"><path d="M2 2l14 10-7 1-3 6L2 2z" /></svg><span>{tag}</span>
          </div>
        ))}
      </div>}
    </div>
  )
}

Portfolio2027.portfolioFrame = true
