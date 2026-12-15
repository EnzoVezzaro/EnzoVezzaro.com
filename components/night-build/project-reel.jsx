import { useEffect, useRef, useState } from 'react'
import { crew } from './crew'
import s from '../../styles/ProjectReel.module.css'

const cases = [
  ['kitty', 'Kitty Game Composer', 'Creative tools', 'Make, test and play retro games in a local sandbox.', 'https://kitty-game-composer.vercel.app/', 'Kitty’s landing page for its local retro game sandbox.', '#f9a77c'],
  ['proagents', 'ProAgents', 'Open source', 'Give a coding agent a profession, not just a prompt.', 'https://proagents.reposell.dev/', 'ProAgents’ original landing page for coding agent profiles.', '#b9f794'],
  ['quisqueya', 'Quisqueya', 'Browser game', 'Walk through Dominican history and discover the pieces of its museum.', 'https://github.com/EnzoVezzaro/Quisqueya', 'The Quisqueya repository on GitHub, including its README.', '#ffd378'],
  ['body4ai', 'Body4AI', 'Hardware reviews', 'See what an AI device actually does before you buy it.', 'https://www.body4ai.com/', 'Body4AI’s original hardware discovery homepage.', '#ffaf91'],
  ['garage', 'AI Garage NYC', 'Local AI', 'Choose the hardware and get AI running on your own machine, together.', 'https://aigarage.nyc/', 'The “Your AI. Your Station.” homepage from AI Garage NYC.', '#b9aaff'],
]
const capture = {
  kitty: [10522, 12532],
  proagents: [6119, 8377],
  quisqueya: [3247, 3228],
  body4ai: [13490, 14145],
  garage: [8604, 9004],
}
const agents = [
  ['FRAME', 'Mount navigation', 0, '#87e8e6'],
  ['TYPE', 'Set the headline', 2, '#e2ff92'],
  ['FORM', 'Place the hero', 1, '#d3b8fa'],
  ['EDIT', 'Place the content', 3, '#ffaaac'],
  ['LINK', 'Wire the section', 4, '#96ccff'],
  ['BUILD', 'Finish assembly', 5, '#ffd3a3'],
]
const clamp = x => Math.min(1, Math.max(0, x))
const range = (p, start, end) => clamp((p - start) / (end - start))
const smooth = x => x * x * (3 - 2 * x)
const art = (name, suffix = '') => '/img/night-build/' + name + suffix + '.webp'

function BuilderCursor({ label, action, color, animate = {}, footer = false }) {
  return <div className={footer ? s.footerCursor : s.pointer} data-build-cursor={footer ? undefined : label} data-footer-agent={footer ? label : undefined} style={{ '--cursor': color, ...animate }}>
    <svg width="23" height="26" viewBox="0 0 19 22" aria-hidden="true"><path d="M2 2l14 10-7 1-2 6z" fill="currentColor" stroke="#0a1016" strokeWidth="1.4"/></svg>
    {label && <span>{label}{action && <b>{action}</b>}</span>}
  </div>
}

function useScrub(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const media = matchMedia('(prefers-reduced-motion: no-preference)')
    const scenes = [...root.querySelectorAll('[data-case]')].map(el => ({
      el, stage: el.firstElementChild, image: el.querySelector('[data-tour-image]'), tour: el.querySelector('[data-tour]'),
    }))
    let frame = 0
    function layout() {
      if (!media.matches) return
      const sizes = scenes.map(({ stage, image }) => {
        const h = stage.offsetHeight
        const walk = Math.max(0, (image?.offsetHeight || h) - h + Math.min(150, h * .19))
        return { h, build: 1.58 * h, walk, duration: Math.max(walk * 1.15, h), settle: .48 * h }
      })
      scenes.forEach((scene, i) => {
        scene.size = sizes[i]
        const { build, duration, settle } = scene.size
        scene.el.style.setProperty('--travel', build + duration + settle + 'px')
      })
      schedule()
    }
    function paint() {
      frame = 0
      if (!media.matches) return
      const offsets = scenes.map(({el}) => -el.getBoundingClientRect().top)
      scenes.forEach(({el, size, tour}, i) => {
        if (!size) return
        const { build, walk, duration, settle } = size
        const delta = Math.max(0, offsets[i])
        const p = clamp(delta / build)
        const reading = range(delta, build, build + duration)
        const cut = clamp(delta / (build + duration + settle))
        if (Number(el.style.getPropertyValue('--cut')) === cut && el.style.getPropertyValue('--cut')) return
        el.style.setProperty('--cut', cut)
        el.style.setProperty('--browsing', smooth(range(p, .91, 1)))
        tour.style.setProperty('--pan', -reading * walk + 'px')
        agents.forEach((_, j) => {
          const seek = range(p, .01 + j * .105, .29 + j * .113)
          const placed = smooth(range(seek, .29, .83))
          el.style.setProperty('--piece-' + j, placed)
          el.style.setProperty('--move-' + j, smooth(seek))
          el.style.setProperty('--show-' + j, range(seek, 0, .17) * (1 - range(seek, .81, 1)))
        })
        el.dataset.phase = p < 1 ? 'build' : reading < 1 ? 'tour' : 'complete'
      })
    }
    function schedule() { if (!frame && media.matches) frame = requestAnimationFrame(paint) }
    function sync() {
      root.toggleAttribute('data-scrub', media.matches)
      layout()
    }
    const observer = new ResizeObserver(layout)
    scenes.forEach(({ stage, image }) => { observer.observe(stage); if (image) observer.observe(image) })
    sync()
    window.addEventListener('scroll', schedule, { passive: true })
    media.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      media.removeEventListener('change', sync)
      root.removeAttribute('data-scrub')
    }
  }, [ref])
}

function Cover({ slug, alt = '' }) {
  return <picture>
    <source media="(max-aspect-ratio: 1/1) and (max-width: 900px)" srcSet={art(slug, '-phone')} width={440} height={940}/>
    {/* eslint-disable-next-line @next/next/no-img-element -- Captures are local optimized WebPs. */}
    <img src={art(slug)} alt={alt} width={1440} height={900} decoding="async"/>
  </picture>
}

function Workbench({ slug, alt }) {
  const dims = capture[slug]
  const portrait = '(max-aspect-ratio: 1/1) and (max-width: 900px)'
  return <div className={s.view}>
    <div className={s.blueprint} aria-hidden="true">
      <b>WORKBENCH / <span>{slug.toUpperCase()}</span></b>
      {agents.map(([label,, tile]) => <i key={label} data-slot={tile} className={s.slot}>{label}</i>)}
    </div>
    <div className={s.still}><Cover slug={slug} alt={alt}/></div>
    <div className={s.assembly} aria-hidden="true">
      {agents.map(([label,, tile, color], j) => <div key={label} data-build-piece={label} data-slot={tile} className={s.piece}
        style={{ '--placed': 'var(--piece-' + j + ',0)', '--cursor': color }}>
        <Cover slug={slug}/><i/>
      </div>)}
      {agents.map(([label, action, tile, color], j) => <div key={label} data-slot={tile} className={s.cursorAnchor}>
        <BuilderCursor label={label} action={action} color={color} animate={{
          '--seek': 'var(--move-' + j + ',0)', '--show': 'var(--show-' + j + ',0)',
          '--in-x': tile % 2 ? '58px' : '-58px', '--in-y': tile < 2 ? '42px' : '-65px',
        }}/>
      </div>)}
    </div>
    <div className={s.walkthrough} data-tour aria-hidden="true">
      <picture>
        <source media={portrait} srcSet={art(slug, '-tour-phone')} width={440} height={dims[1]}/>
        {/* eslint-disable-next-line @next/next/no-img-element -- This is a full-document capture. */}
        <img src={art(slug, '-tour-desktop')} alt="" width={1440} height={dims[0]} data-tour-image decoding="async"/>
      </picture>
    </div>
  </div>
}

export default function ProjectReel() {
  const reel = useRef(null)
  useScrub(reel)
  return <section ref={reel} id="work" className={s.reel} aria-labelledby="work-title">
    <header className={s.intro}>
      <small>01 / Selected work · 2027</small>
      <h2 id="work-title">Five projects.<br />Five worlds<span>.</span></h2>
      <p>Watch the crew assemble each project. Keep scrolling to tour the page from top to bottom.</p>
      <a href="#project-kitty">Start with Kitty <span aria-hidden="true">↓</span></a>
    </header>
    {cases.map(([slug, name, kind, line, url, alt, tint], i) =>
      <article key={slug} id={'project-' + slug} data-case={slug} className={s.scene} style={{ '--tint': tint }}
        aria-labelledby={'title-' + slug}>
        <div className={s.stage}>
          <Workbench slug={slug} alt={alt}/>
          <div className={s.caption}>
            <div>
              <small>0{i + 1} / 05 <span aria-hidden="true">·</span> {kind}</small>
              <h3 id={'title-' + slug}>{name}</h3><p>{line}</p>
            </div>
            <nav aria-label={name + ' links'}>
              <a href={url} aria-label={'Open ' + name}>{slug === 'quisqueya' ? 'GitHub repo' : 'Original site'} <span aria-hidden="true">↗</span></a>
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
  const [paused, setPaused] = useState(false)
  const [active, setActive] = useState(false)
  const footer = useRef(null)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting))
    observer.observe(footer.current)
    return () => observer.disconnect()
  }, [])
  return <footer id="contact" ref={footer} data-crew-active={active && !paused} className={s.finale}>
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
    <div className={s.footerCrew} aria-hidden="true">
      {crew.map(([name,,,color], j) => {
        const right = j >= 5
        return <BuilderCursor key={name} footer label={name} color={color} animate={{
          '--sx': (right ? 75 + j % 3 * 6 : 5 + j % 3 * 7) + '%', '--sy': (12 + (j % 5) * 17) + '%',
          '--dx': (right ? -1 : 1) * (10 + (j % 3) * 2) + 'vw',
          '--dy': (j % 2 === 0 ? -1 : 1) * (5 + j % 3 * 3) + 'vh',
          '--period': (10 + j % 4 * 2) + 's', '--delay': -j * 1.4 + 's'
        }}/>
      })}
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
      {active && <button type="button" className={s.motionToggle} aria-pressed={paused} onClick={() => setPaused(p => !p)}>
        {paused ? 'Resume cursor motion' : 'Pause cursor motion'}
      </button>}
    </div>
  </footer>
}
