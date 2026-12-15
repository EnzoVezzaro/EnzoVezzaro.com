import Link from 'next/link'
import StudioWork from './studio-work'
import StudioFooter from './studio-footer'
import { crew } from './crew'
import legacy from '../../styles/Portfolio2027.module.css'
import s from '../../styles/Studio27.module.css'

function Instrument() {
  return <svg className={s.instrument} viewBox="0 0 680 610" aria-hidden="true">
    <defs>
      <linearGradient id="plate-fill" x1="110" y1="85" x2="570" y2="550" gradientUnits="userSpaceOnUse">
        <stop stopColor="#273440"/><stop offset=".46" stopColor="#121b26"/><stop offset="1" stopColor="#080e15"/>
      </linearGradient>
      <linearGradient id="plate-edge" x1="140" y1="60" x2="520" y2="580" gradientUnits="userSpaceOnUse">
        <stop stopColor="#c1dcdd" stopOpacity=".58"/><stop offset=".42" stopColor="#3f585f"/><stop offset="1" stopColor="#7cc6ab" stopOpacity=".21"/>
      </linearGradient>
      <linearGradient id="ribbon-ink" x1="151" y1="164" x2="541" y2="433" gradientUnits="userSpaceOnUse">
        <stop stopColor="#94f6da"/><stop offset=".27" stopColor="#d9f7ed"/><stop offset=".51" stopColor="#657f95"/><stop offset=".72" stopColor="#bdeceb"/><stop offset="1" stopColor="#a9ffda"/>
      </linearGradient>
      <radialGradient id="plate-ambient"><stop stopColor="#7bd9c3" stopOpacity=".23"/><stop offset="1" stopColor="#385561" stopOpacity="0"/></radialGradient>
      <pattern id="instrument-grid" width="15" height="15" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="1" fill="#bad6da" opacity=".14"/>
      </pattern>
    </defs>
    <ellipse cx="340" cy="319" rx="315" ry="268" fill="url(#plate-ambient)"/>
    <g className={s.relief}>
      <path d="M151 127 405 69q15-3 26 5l145 108q10 8 8 22l-32 224q-2 16-15 20l-251 89q-14 5-27-4L109 420q-9-7-8-20l31-252q2-15 19-21Z" fill="#05090e" stroke="#283c42" transform="translate(3 15)"/>
      <path d="M151 127 405 69q15-3 26 5l145 108q10 8 8 22l-32 224q-2 16-15 20l-251 89q-14 5-27-4L109 420q-9-7-8-20l31-252q2-15 19-21Z" fill="url(#plate-fill)" stroke="url(#plate-edge)"/>
      <path d="M151 127 405 69q15-3 26 5l145 108q10 8 8 22l-32 224q-2 16-15 20l-251 89q-14 5-27-4L109 420q-9-7-8-20l31-252q2-15 19-21Z" fill="url(#instrument-grid)"/>
      <path d="m161 156 249-61 144 108-25 218-251 86-153-109Z" fill="none" stroke="#a8c9cf" strokeOpacity=".2"/>
      <g className={s.ribbon} fill="none" stroke="url(#ribbon-ink)" strokeLinecap="round">
        {Array.from({ length: 28 }, (_, i) => {
          const a = i * 3.5
          return <path key={i} pathLength="1" style={{'--order': i}} strokeWidth={i % 7 === 0 ? 1.65 : .95} opacity={.43 + i / 65}
            d={`M${155 + a * .50} ${306 - a * .32} C${225 + a * .8} ${236 - a * .8}, ${290 + a * .32} ${161 + a * .3}, ${342 + a * .14} ${180 + a * 1.5} S${405 - a * .48} ${323 + a * .93}, ${439 - a * .22} ${344 + a * .61} Q${503 + a * .10} ${380 + a * .23}, ${537 - a * .15} ${281 - a * .58}`}/>
        })}
      </g>
      <g fill="#a5ffdb"><circle cx="154" cy="157" r="2.3"/><circle cx="410" cy="95" r="2.3"/><circle cx="529" cy="420" r="2.3"/><circle cx="279" cy="506" r="2.3"/></g>
      <g fill="#b4d0d0" opacity=".74" fontSize="11" fontFamily="monospace" letterSpacing="1.4">
        <text x="160" y="383" transform="rotate(34 160 383)">EV / 027</text><text x="449" y="126" transform="rotate(35 449 126)">01 — FORM</text>
      </g>
    </g>
    <g stroke="#a5ffdb" fill="none" opacity=".43" strokeWidth="1">
      <path d="M108 104H62v55m510-55h46v55M62 471v50h43m513-50v50h-43"/>
      <path d="M62 305h18m520 0h18M340 75v15m0 446v17"/>
    </g>
  </svg>
}

function Word({ children, second }) {
  return <span className={s.nameLine} data-word={second ? 'last' : 'first'}>
    <span className={s.wordText}>{children}</span>
  </span>
}

export default function Edition({ step, replay, reset }) {
  const finished = step >= 10
  return <div className={legacy.night + ' ' + s.studio} data-studio-step={step} inert={!finished ? '' : undefined}>
    <div className={s.shell}>
      <header id="navigation" className={s.bar} data-hero-piece="navigation" data-mounted={step >= 4}>
        <a className={s.wordmark} href="#hero"><b>EV<span>.</span></b><small>VEZZARO<br/>STUDIO 27</small></a>
        <nav aria-label="Portfolio">
          <a id="index-link" href="#work">Work <sup>05</sup></a>
          <a href="#notes">About</a>
          <a href="#contact">Contact ↗</a>
        </nav>
        <div className={s.station}><i/> NEW YORK, NY</div>
      </header>
      <section id="hero" className={s.hero} aria-labelledby="hero-title">
        <div className={s.heroRail}><span>01 / INTRO</span><span>40°43′ N &nbsp; 73°59′ W</span></div>
        <div className={s.titleBlock}>
          <p id="studio-role" className={s.eyebrow} data-hero-piece="role" data-mounted={step >= 5}>INDEPENDENT SOFTWARE ENGINEER</p>
          <h1 id="hero-title" tabIndex="-1" data-hero-piece="type" data-mounted={step >= 6}>
            <Word>Enzo</Word><Word second>Vezzaro<span>.</span></Word>
          </h1>
          <div className={s.heroCopy}>
            <p id="intro" data-hero-piece="copy" data-mounted={step >= 8}>I build open-source tools, put AI on people’s own hardware, and make games about Dominican history.</p>
            <div id="links" data-hero-piece="link" data-mounted={step >= 9}><a className={s.primary} href="#work">Explore the work <span aria-hidden="true">↓</span></a></div>
          </div>
        </div>
        <figure id="plate" className={s.art} data-hero-piece="art" data-mounted={step >= 7}>
          <Instrument />
          <figcaption><span>FIG. 01 / SIGNAL PLATE</span><span>STUDIO 27</span></figcaption>
        </figure>
      </section>
      <div className={s.controls} id="edition-tools">
        <div><i/> <span>PORTFOLIO / 2027 EDITION</span></div>
        {finished && <nav aria-label="Edition controls"><button onClick={replay}>Replay build ↺</button><button onClick={reset}>Back to classic</button></nav>}
      </div>
    </div>
    {finished && <>
      <StudioWork />
      <section id="notes" className={s.notes} aria-labelledby="notes-title">
        <small className={s.eyebrow}>03 / ABOUT</small>
        <div>
          <h2 id="notes-title">I like tools people<br/>can take apart<span>.</span></h2>
          <p>For more than a decade I’ve built software for the web and mobile. I worked on publishing data with Ocean Protocol. These days I’m just as likely to be testing a wearable in New York as designing a game about Dominican history.</p>
          <Link href="/articles" prefetch={false}><a className={s.textLink}>Read my articles ↗</a></Link>
          <details><summary>How the page builds</summary><p>The cursors assemble the actual layout in your browser. It’s a choreographed animation, not a live AI request.</p>
            <ol>{crew.map(([tag, action]) => <li key={tag}><strong>{tag}</strong> {action}</li>)}</ol>
          </details>
        </div>
      </section>
      <StudioFooter />
    </>}
  </div>
}
