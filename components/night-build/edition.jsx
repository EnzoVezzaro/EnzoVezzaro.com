import Link from 'next/link'
import Sculpture from './sculpture'
import { crew } from './crew'
import s from '../../styles/Portfolio2027.module.css'

const work = [
  ['Kitty Game Composer', 'Creative tools', 'Make, test and play games in the same workspace.', 'https://github.com/EnzoVezzaro/game-composer'],
  ['ProAgents', 'Open source', 'Give an AI agent a job description it can put to work.', 'https://github.com/EnzoVezzaro/proagents'],
  ['Quisqueya', 'Browser game', 'Explore Dominican history on foot, then visit the museum you unlock along the way.', 'https://enzovezzaro.github.io/Quisqueya/'],
  ['Body4AI', 'Hardware reviews', 'See what an AI device actually does before you buy it.', 'https://www.body4ai.com/'],
  ['AI Garage NYC', 'Local AI', 'Choose hardware and get AI running on your own machine, together.', 'https://aigarage.nyc/'],
]

function Mark() {
  return <svg width="53" height="30" viewBox="0 0 53 30" aria-hidden="true" fill="currentColor">
    <path d="M0 3h21v5H0zm0 9h17v5H0zm0 9h21v5H0zM23 3h6l8 17L45 3h6L40 27h-6Z"/>
  </svg>
}

function Index() {
  return <>
    <section id="work" className={s.work} aria-labelledby="work-title">
      <div className={s.spine}>
        <small>01 / Projects</small>
        <h2 id="work-title">Selected<br />work<span>.</span></h2>
      </div>
      <div>{work.map(([name, kind, line, url], i) =>
        <a className={s.project} key={name} href={url}>
          <small>0{i + 1} &nbsp; {kind}</small>
          <h3>{name}</h3>
          <p>{line}</p>
          <span aria-hidden="true">↗</span>
        </a>)}
      </div>
    </section>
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
    <footer id="contact" className={s.contact}>
      <small>03 / Contact</small>
      <a href="mailto:enzo-vezzaro@live.it">Get in touch <span>↗</span></a>
      <div><span>Enzo Vezzaro © 2027</span><a href="https://github.com/EnzoVezzaro">GitHub ↗</a>
        <a href="https://www.linkedin.com/in/enzo-vezzaro/">LinkedIn ↗</a>
        <a href="/llms.txt">Agent notes ↗</a></div>
    </footer>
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
      {step >= 8 && <Index />}
    </div>
  </div>
}
