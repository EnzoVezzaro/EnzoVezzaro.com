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
  ['FRAME', '6%', '9%', '23%', '24%', '#87e8e6'],
  ['TYPE', '77%', '55%', '50%', '34%', '#e2ff92'],
  ['BUILD', '18%', '79%', '72%', '66%', '#ffd3a3'],
]
const clamp = x => Math.min(1, Math.max(0, x))
const range = (p, start, end) => clamp((p - start) / (end - start))
const smooth = x => x * x * (3 - 2 * x)

function useScrub(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const media = matchMedia('(prefers-reduced-motion: no-preference)')
    const desktop = matchMedia('(min-width: 900px) and (min-height: 680px)')
    const scenes = [...root.querySelectorAll('[data-case]')]
    let frame = 0
    function paint() {
      frame = 0
      if (!media.matches) return
      const values = scenes.map(el => {
        const r = el.getBoundingClientRect()
        if (!desktop.matches) return clamp((innerHeight * .80 - r.top) / (innerHeight * .53))
        const stage = el.firstElementChild
        const pin = parseFloat(getComputedStyle(stage).top) || 0
        return clamp((pin - r.top) / Math.max(1, r.height - stage.offsetHeight))
      })
      scenes.forEach((el, i) => {
        const p = values[i]
        if (Number(el.style.getPropertyValue('--cut')) === p && el.style.getPropertyValue('--cut')) return
        el.style.setProperty('--cut', p)
        const wipe = 100 - 100 * smooth(range(p, .055, .61))
        const half = wipe / 2
        const masks = [
          `0 ${wipe}% 0 0`,
          `0 ${half}% 0 ${half}%`,
          `${half}% ${half}% ${half}% ${half}%`,
          `0 0 0 ${wipe}%`,
          `${wipe}% 0 0 0`,
        ]
        el.style.setProperty('--site-wipe', masks[i])
        el.style.setProperty('--art-y', (1 - smooth(range(p, 0, .75))) * (desktop.matches ? 30 : 5) + 'px')
        el.style.setProperty('--art-scale', .94 + .06 * smooth(range(p, 0, .78)))
        agents.forEach((_, i) => {
          const seek = range(p, .02 + .05 * i, .50 + .07 * i)
          el.style.setProperty('--cursor-' + i, smooth(seek))
          el.style.setProperty('--show-' + i, range(seek, 0, .13) * (1 - range(seek, .78, 1)))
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
      <p>Scroll to watch the build crew assemble each scene. What they uncover is the real project site, captured as it looks today.</p>
    </header>
    {cases.map(([slug, name, kind, line, url, alt, tint], i) =>
      <article key={slug} id={'project-' + slug} data-case={slug} className={s.scene} style={{ '--tint': tint }}>
        <div className={s.stage}>
          <header className={s.meta}>
            <small>0{i + 1} / 05</small><small>{kind}</small>
          </header>
          <figure className={s.browser}>
            <div className={s.chrome} aria-hidden="true"><i/><i/><i/><span>{new URL(url).hostname}</span></div>
            <div className={s.view}>
              <div className={s.blueprint} aria-hidden="true"><i/><i/><i/><i/><i/><i/><b>Assembling scene / 0{i + 1}</b></div>
              <picture className={s.capture}>
                {slug !== 'quisqueya' && <source media="(max-width: 560px)" srcSet={'/img/night-build/' + slug + '-phone.webp'} width={540} height={675}/>}
                {/* eslint-disable-next-line @next/next/no-img-element -- Source captures are pre-compressed WebP. */}
                <img src={'/img/night-build/' + slug + '.webp'} alt={alt} width={1440} height={900} decoding="async"/>
              </picture>
              <div className={s.cursors} aria-hidden="true">
                {agents.map(([label, x, y, toX, toY, color], j) =>
                  <div key={label} className={s.pointer} data-build-cursor={label} style={{
                    '--x': x, '--y': y, '--to-x': toX, '--to-y': toY, '--cursor': color,
                    '--seek': 'var(--cursor-' + j + ',0)', '--show': 'var(--show-' + j + ',0)',
                  }}>
                    <svg width="19" height="22" viewBox="0 0 19 22"><path d="M2 2l14 10-7 1-2 6z" fill="currentColor" stroke="#0a1016" strokeWidth="1.5"/></svg>
                    <span>{label}</span>
                  </div>)}
              </div>
            </div>
          </figure>
          <div className={s.caption}>
            <div><h3>{name}</h3><p>{line}</p></div>
            <a href={url} aria-label={'Open ' + name}>Original site <span aria-hidden="true">↗</span></a>
          </div>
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
