import Link from 'next/link'
import Sculpture from './sculpture'
import OriginalProjects from './original-projects'
import LogoCompanion from './logo-companion'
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
      <small>02 / About</small>
      <div>
        <h2>I like tools people can take apart<span>.</span></h2>
        <p>For more than a decade I’ve built software for the web and mobile. I worked on publishing data with Ocean Protocol. These days, I’m just as likely to be testing a wearable in New York as designing a game about Dominican history.</p>
        <Link href="/articles" prefetch={false}><a>Read my articles ↗</a></Link>
        <details><summary>What the ten agents changed</summary>
          <p>This rebuild is a browser animation. No AI requests are sent.</p>
          <ol>{crew.map(([tag, action]) => <li key={tag}><strong>{tag}</strong> {action}</li>)}</ol>
        </details>
      </div>
    </section>
  </>
}

export default function Edition({ step, replay, reset }) {
  return <div className={s.night} inert={step < 10 ? '' : undefined}>
    <div className={s.wrap}>
      <header id="navigation" className={s.top}>
        <a href="#hero" aria-label="Enzo Vezzaro"><Mark /></a><small>2027</small>
        <nav aria-label="Portfolio">
          <a id="index-link" href="#work">Work{step >= 8 && <sup>05</sup>}</a>
          <a href="#notes">About</a>
          {step >= 9 && <a href="#contact">Contact ↗</a>}
        </nav>
      </header>
      <section id="hero" className={s.hero} aria-labelledby="hero-title">
        <div className={s.copy}>
          <small className={s.subtitle}>Software engineer &nbsp;/&nbsp; New York</small>
          <h1 id="hero-title" tabIndex="-1">Enzo<br />Vezzaro<span>.</span></h1>
          <div id="intro">{step >= 4 && <p>I build open-source tools, bring AI to people’s own hardware and turn Dominican history into a game.</p>}</div>
          <div id="links">
            {step >= 5 && <><a href="#work">Explore work <span>↓</span></a><Link href="/projects" prefetch={false}><a>Project archive ↗</a></Link></>}
          </div>
        </div>
        <Sculpture step={step} />
      </section>
      <div id="edition-tools" className={s.rail}>
        <small>Enzo.build(2027)</small>
        {step === 10 && <><button onClick={replay}><span aria-hidden="true">↺</span> Replay the rebuild</button>
          <button onClick={reset}>Back to classic</button></>}
      </div>
    </div>
    {step >= 8 && <>
      <OriginalProjects />
      <div className={s.wrap}><Index /></div>
      <ClosingScene />
      {step === 10 && <LogoCompanion />}
    </>}
  </div>
}
