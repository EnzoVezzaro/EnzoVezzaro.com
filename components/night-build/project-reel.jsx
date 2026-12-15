import { useEffect, useRef } from 'react'
import s from '../../styles/ProjectReel.module.css'

const cases = [
  ['kitty', 'Kitty Game Composer', 'Creative tools', 'Make, test and play retro games in a local sandbox.', 'https://kitty-game-composer.vercel.app/', 'Kitty’s landing page for its local retro game sandbox.', '#f9a77c'],
  ['proagents', 'ProAgents', 'Open source', 'Give a coding agent a profession, not just a prompt.', 'https://proagents.reposell.dev/', 'ProAgents’ original landing page for coding agent profiles.', '#b9f794'],
  ['quisqueya', 'Quisqueya', 'Browser game', 'Walk through Dominican history and discover the pieces of its museum.', 'https://enzovezzaro.github.io/Quisqueya/', 'The illustrated title screen of Quisqueya.', '#ffd378'],
  ['body4ai', 'Body4AI', 'Hardware reviews', 'See what an AI device actually does before you buy it.', 'https://www.body4ai.com/', 'Body4AI’s original hardware discovery homepage.', '#ffaf91'],
  ['garage', 'AI Garage NYC', 'Local AI', 'Choose the hardware and get AI running on your own machine, together.', 'https://aigarage.nyc/', 'The “Your AI. Your Station.” homepage from AI Garage NYC.', '#b9aaff'],
]
const agents = [
  { label: 'FRAME', action: 'Set the layout', y: 18, fromRight: false, color: '#87e8e6', start: .015, end: .30 },
  { label: 'TYPE', action: 'Place the type', y: 48, fromRight: true, color: '#e2ff92', start: .13, end: .46 },
  { label: 'BUILD', action: 'Render the details', y: 77, fromRight: false, color: '#ffd3a3', start: .27, end: .59 },
]
const clamp = x => Math.min(1, Math.max(0, x))
const range = (p, start, end) => clamp((p - start) / (end - start))
const smooth = x => x * x * (3 - 2 * x)

function useScrub(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const media = matchMedia('(prefers-reduced-motion: no-preference)')
    const scenes = [...root.querySelectorAll('[data-case]')]
    let frame = 0
    function paint() {
      frame = 0
      if (!media.matches) return
      const values = scenes.map(el => {
        const r = el.getBoundingClientRect()
        return clamp(-r.top / Math.max(1, r.height - el.firstElementChild.offsetHeight))
      })
      scenes.forEach((el, i) => {
        const p = values[i]
        if (Number(el.style.getPropertyValue('--cut')) === p && el.style.getPropertyValue('--cut')) return
        el.style.setProperty('--cut', p)
        el.style.setProperty('--camera', smooth(range(p, .62, 1)))
        agents.forEach(({ start, end, fromRight }, j) => {
          const local = range(p, start, end)
          const build = smooth(local)
          const x = fromRight ? 100 - build * 100 : build * 100
          el.style.setProperty('--build-' + j, build * 100 + '%')
          el.style.setProperty('--cursor-' + j, Math.max(4, Math.min(82, x)) + '%')
          el.style.setProperty('--show-' + j, range(local, 0, .17) * (1 - range(local, .79, 1)))
        })
      })
    }
    function schedule() { if (!frame && media.matches) frame = requestAnimationFrame(paint) }
    function sync() {
      root.toggleAttribute('data-scrub', media.matches)
      schedule()
    }
    sync()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', sync)
      root.removeAttribute('data-scrub')
    }
  }, [ref])
}

export default function ProjectReel() {
  const reel = useRef(null)
  useScrub(reel)
  return <section ref={reel} id="work" className={s.reel} aria-labelledby="work-title">
    <header className={s.intro}>
      <small>01 / Selected work · 2027</small>
      <h2 id="work-title">Five projects.<br />Five worlds<span>.</span></h2>
      <p>Scroll to build each scene. The cursors make way for the original site.</p>
      <a href="#project-kitty">Start with Kitty <span aria-hidden="true">↓</span></a>
    </header>
    {cases.map(([slug, name, kind, line, url, alt, tint], i) =>
      <article key={slug} id={'project-' + slug} data-case={slug} className={s.scene} style={{ '--tint': tint }}
        aria-labelledby={'title-' + slug}>
        <div className={s.stage}>
          <div className={s.view}>
            <div className={s.blueprint} aria-hidden="true">
              <i/><i/><i/><i/><i/><i/><b>Assembling / 0{i + 1}</b>
            </div>
            <picture className={s.capture}>
              {slug !== 'quisqueya' && <source media="(max-aspect-ratio: 1/1) and (max-width: 900px)" srcSet={'/img/night-build/' + slug + '-phone.webp'} width={440} height={940}/>}
              {/* eslint-disable-next-line @next/next/no-img-element -- Source captures are pre-compressed WebP. */}
              <img src={'/img/night-build/' + slug + '.webp'} alt={alt} width={1440} height={900} decoding="async"/>
            </picture>
            <div className={s.cursors} aria-hidden="true">
              {agents.map(({ label, action, y, color }, j) =>
                <div key={label} className={s.pointer} data-build-cursor={label} style={{
                  '--y': y + '%', '--cursor': color, '--x': 'var(--cursor-' + j + ',4%)',
                  '--show': 'var(--show-' + j + ',0)',
                }}>
                  <svg width="22" height="24" viewBox="0 0 19 22"><path d="M2 2l14 10-7 1-2 6z" fill="currentColor" stroke="#0a1016" strokeWidth="1.5"/></svg>
                  <span>{label}<b>{action}</b></span>
                </div>)}
            </div>
          </div>
          <div className={s.caption}>
            <div>
              <small>0{i + 1} / 05 <span aria-hidden="true">·</span> {kind}</small>
              <h3 id={'title-' + slug}>{name}</h3><p>{line}</p>
            </div>
            <nav aria-label={name + ' links'}>
              <a href={url} aria-label={'Open ' + name}>Original site <span aria-hidden="true">↗</span></a>
              <a href={i + 1 < cases.length ? '#project-' + cases[i + 1][0] : '#notes'}
                aria-label={i + 1 < cases.length ? 'Next project: ' + cases[i + 1][1] : 'Continue to About'}
                className={s.nextProject}>↓</a>
            </nav>
          </div>
          <div className={s.track} aria-hidden="true"><i/></div>
        </div>
      </article>)}
  </section>
}

export function ClosingScene() {
  return <footer id="contact" className={s.finale}>
    <div className={s.horizon} aria-hidden="true">
      <svg viewBox="0 0 1000 560" fill="none" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="finale-light" x1="200" y1="480" x2="793" y2="50" gradientUnits="userSpaceOnUse">
            <stop stopColor="#48d6e9"/><stop offset="1" stopColor="#a594ff"/>
          </linearGradient>
        </defs>
        {Array.from({length: 11}, (_, i) =>
          <path key={i} d="M80 516 342 112c69-108 248-115 311-18l267 422" vectorEffect="non-scaling-stroke"
            stroke="url(#finale-light)" strokeOpacity={.66 - i * .044}
            transform={'translate(' + (i * 13 - 64) + ' ' + (i * 15 - 29) + ')'}/>)}
      </svg>
    </div>
    <div className={s.endContent}>
      <small>03 / Contact · New York City</small>
      <h2>Build it<br />together<span>.</span></h2>
      <a className={s.email} href="mailto:enzo-vezzaro@live.it">Get in touch <span>↗</span></a>
      <nav aria-label="Contact links">
        <a href="https://github.com/EnzoVezzaro">GitHub ↗</a>
        <a href="https://www.linkedin.com/in/enzo-vezzaro/">LinkedIn ↗</a>
        <a href="/llms.txt">Agent notes ↗</a>
      </nav>
    </div>
  </footer>
}
