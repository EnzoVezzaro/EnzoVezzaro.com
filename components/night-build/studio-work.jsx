import { useEffect, useRef, useState } from 'react'
import s from '../../styles/Studio27.module.css'

const projects = [
  { id: 'kitty', name: 'Kitty', end: 'Game Composer', kind: 'Creative tools', line: 'Make retro games on your own machine.', body: 'Describe a game session in YAML, run it in a local sandbox, and play it in the same workspace.', live: 'https://kitty-game-composer.vercel.app/', hue: '#d6ee80', dimensions: [10522,12532], image: 'Artwork of a cat carrying a portable game studio.' },
  { id: 'proagents', name: 'ProAgents', kind: 'Open source', line: 'Give a coding agent a profession.', body: 'Turn a job description into a usable agent profile, with a scope, tools and a way to check its work.', live: 'https://proagents.reposell.dev/', hue: '#96d7ff', dimensions: [6119,8377] },
  { id: 'quisqueya', name: 'Quisqueya', kind: 'Playable history', line: 'Walk through Dominican history.', body: 'A bilingual platform game with a museum that fills as you play. The code and the game are both open to explore.', live: 'https://enzovezzaro.github.io/Quisqueya/', repo: 'https://github.com/EnzoVezzaro/Quisqueya', hue: '#ffc67b', dimensions: [3247,3228], image: 'Quisqueya’s illustrated opening scene.' },
  { id: 'body4ai', name: 'Body4AI', kind: 'Hardware reviews', line: 'Find out what AI hardware actually does.', body: 'Hands-on reviews and a catalog for wearables, smart glasses and devices that bring AI out of the chat window.', live: 'https://www.body4ai.com/', hue: '#ffc5ac', dimensions: [13490,14145], image: 'Body4AI’s hardware discovery interface.' },
  { id: 'garage', name: 'AI Garage', end: 'NYC', kind: 'Local AI', line: 'Your AI, running on your own hardware.', body: 'Choose a machine and set it up together. Leave knowing where your models and data live and how to keep them running.', live: 'https://aigarage.nyc/', hue: '#b3caff', dimensions: [8604,9004], image: 'Hardware photography from AI Garage NYC.' },
]
const roles = [
  ['FRAME', 'Draw grid', '#a5ffdb', '.09', '.29'],
  ['TYPE', 'Set type', '#c6c9ff', '.17', '.42'],
  ['IMAGE', 'Place art', '#ffc79d', '.28', '.56'],
  ['LINK', 'Connect', '#a5e6ff', '.43', '.69'],
]
const clamp = n => Math.max(0, Math.min(n, 1))
const span = (p, a, b) => clamp((p - a) / (b - a))
const ease = n => n * n * (3 - 2 * n)

function useChoreography(ref) {
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const query = matchMedia('(prefers-reduced-motion: no-preference)')
    const scenes = Array.from(node.querySelectorAll('[data-studio-scene]')).map(el => ({
      el, stage: el.firstElementChild,
      parts: ['frame','type','image','link'].map(part => el.querySelector('[data-studio-part=' + part + ']')),
    }))
    let frame = 0
    function measure() {
      const data = scenes.map(({stage,parts}) => {
        const base = stage.getBoundingClientRect()
        return parts.map((part, i) => {
          const r = part.getBoundingClientRect()
          return [Math.max(14, Math.min(base.width - 86, r.left - base.left + r.width * (i === 2 ? .66 : .36))), Math.max(30, Math.min(base.height - 48, r.top - base.top + Math.min(120,r.height * .54)))]
        })
      })
      scenes.forEach(({el}, j) => data[j].forEach(([x,y],i) => {
        el.style.setProperty('--hit-x-' + i, x + 'px')
        el.style.setProperty('--hit-y-' + i, y + 'px')
      }))
      schedule()
    }
    function draw() {
      frame = 0
      if (!query.matches) return
      const y = innerHeight
      const reads = scenes.map(({el,stage}) => {
        const r = el.getBoundingClientRect()
        const extent = r.height - stage.offsetHeight
        const progress = extent > 35 ? clamp((y * .12 - r.top) / (extent + y * .15)) : clamp((y * .89 - r.top) / (y * .49))
        return [r.bottom > 0 && r.top < y, progress]
      })
      scenes.forEach(({el},j) => {
        const [inFrame,p]=reads[j]
        if (!inFrame && p < 1 && el.dataset.mounted !== 'true') return
        el.dataset.mounted = p > .72 ? 'true' : 'false'
        el.style.setProperty('--work-progress', p)
        roles.forEach(([, , , a, b],i) => {
          const m = span(p,Number(a),Number(b))
          el.style.setProperty('--part-' + i, ease(span(m,.29,.84)))
          el.style.setProperty('--agent-' + i, span(m,0,.16) * (1-span(m,.78,1)))
          el.style.setProperty('--travel-' + i, ease(m))
        })
      })
    }
    function schedule() { if (query.matches && !frame) frame = requestAnimationFrame(draw) }
    function sync() {
      node.toggleAttribute('data-studio-motion', query.matches)
      measure()
    }
    const ro = new ResizeObserver(measure)
    ro.observe(node)
    scenes.forEach(({stage}) => ro.observe(stage))
    window.addEventListener('scroll', schedule, {passive:true})
    query.addEventListener('change', sync)
    sync()
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener('scroll',schedule)
      query.removeEventListener('change',sync)
      node.removeAttribute('data-studio-motion')
    }
  }, [ref])
}

function ProjectArt({item}) {
  return <figure className={s.projectArt} data-art={item.id} aria-label={item.image ?? 'Illustrated ProAgents terminal'}>
    {item.id === 'proagents' ? <div className={s.terminal} aria-hidden="true">
      <div><i/><i/><i/><span>PROAGENTS / WORKSPACE</span></div>
      <code><em>ROLE</em><strong>Frontend Engineer</strong><em>SCOPE</em><b>Design → implementation → verification</b><em>TOOLS</em><b>Repository · Browser · Tests</b><span>↳ Ready for review</span></code><div className={s.terminalFoot}><span>PROFILE / 01</span><span>REVIEW REQUIRED</span></div>
    </div> :
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={'/img/studio-27/' + item.id + '.webp'} alt="" decoding="async" loading="lazy"/>}
    <figcaption><span>PROJECT OBJECT / {item.id.toUpperCase()}</span><span>EV.27</span></figcaption>
  </figure>
}

function Agent({index,label,action,color}) {
  return <div className={s.workCursor} data-work-agent={label} style={{
    '--cx': 'var(--hit-x-' + index + ')', '--cy': 'var(--hit-y-' + index + ')',
    '--show': 'var(--agent-' + index + ',0)', '--travel': 'var(--travel-' + index + ',0)',
    '--ink': color, '--dx': (index % 2 === 0 ? -72 : 68) + 'px', '--dy': (index < 2 ? -50 : 53) + 'px',
  }}>
    <svg width="20" height="22" viewBox="0 0 20 22"><path d="M2 2l15 11-7 1-2 6Z" fill="currentColor" stroke="#0b1016" strokeWidth="1.4"/></svg>
    <span>{label}<i>{action}</i></span>
  </div>
}

function FullPage({project, close, dialogRef}) {
  return <dialog ref={dialogRef} className={s.dialog} onClose={close} aria-labelledby="project-preview-title">
    {project && <>
      <header>
        <div><small>ORIGINAL {project.repo ? 'REPOSITORY' : 'LANDING PAGE'} / CAPTURE</small><h3 id="project-preview-title">{project.name} {project.end}</h3></div>
        <a href={project.repo ?? project.live} target="_blank" rel="noreferrer">Open original ↗</a>
        <form method="dialog"><button aria-label="Close project preview">Close <span aria-hidden="true">×</span></button></form>
      </header>
      <div className={s.dialogBody} tabIndex="0" aria-label="Scroll the full page capture">
        <picture>
          <source media="(max-width: 680px)" srcSet={'/img/night-build/' + project.id + '-tour-phone.webp'} width="440" height={project.dimensions[1]}/>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={'/img/night-build/' + project.id + '-tour-desktop.webp'} width="1440" height={project.dimensions[0]} alt={'Full visual capture of ' + project.name + ' from top to bottom. The original link opens the interactive page.'}/>
        </picture>
      </div>
    </>}
  </dialog>
}

export default function StudioWork() {
  const root = useRef(null)
  const dialog = useRef(null)
  const [selected,setSelected] = useState(null)
  useChoreography(root)
  useEffect(() => {
    if (!selected || dialog.current?.open) return
    dialog.current?.showModal()
    dialog.current?.querySelector('[aria-label="Close project preview"]')?.focus()
  },[selected])

  return <section id="work" ref={root} className={s.work} aria-labelledby="work-title">
    <header className={s.workIntro}>
      <small className={s.eyebrow}>02 / SELECTED WORK</small>
      <h2 id="work-title">Built in<br/>the open<span>.</span></h2>
      <div><p>Five projects, from a local game studio to AI on your own hardware.</p>
        <a className={s.textLink} href="#project-kitty">Start with Kitty ↓</a></div>
    </header>
    {projects.map((item,i) => <article key={item.id} id={'project-' + item.id} data-studio-scene={item.id}
      aria-labelledby={'title-' + item.id} className={s.chapter} style={{ '--project-ink':item.hue }}>
      <div className={s.projectStage}>
        <div className={s.projectMeta} data-studio-part="frame">
          <span>WORK / 0{i+1}—05</span><span>{item.kind}</span>
        </div>
        <div className={s.projectGrid}>
          <div className={s.projectCopy}>
            <div className={s.projectType} data-studio-part="type">
              <h3 id={'title-' + item.id}>{item.name}{item.end && <span className={s.projectExtension}>{item.end}</span>}</h3>
              <p>{item.line}</p>
            </div>
            <div className={s.projectActions} data-studio-part="link">
              <p>{item.body}</p>
              <a className={s.projectLive} href={item.live} target="_blank" rel="noreferrer">{item.id === 'quisqueya' ? 'Play the game' : 'Visit project'} <span aria-hidden="true">↗</span></a>
              <button onClick={() => setSelected(item)} aria-label={'Preview full page for ' + item.name}>{item.repo ? 'Full repository' : 'Full landing page'} <span aria-hidden="true">↗</span></button>
            </div>
          </div>
          <div className={s.artCell} data-studio-part="image"><ProjectArt item={item}/></div>
        </div>
        <div className={s.projectTail}>
          <span>SELECTED WORK / 2027</span>
          <a href={i === projects.length - 1 ? '#notes' : '#project-' + projects[i+1].id}
            aria-label={i === projects.length - 1 ? 'Continue to About' : 'Next project: ' + projects[i+1].name}>Next ↓</a>
        </div>
        <div className={s.cursorField} aria-hidden="true">{roles.map(([label,action,color],j) => <Agent key={label} index={j} label={label} action={action} color={color}/>)}</div>
      </div>
    </article>)}
    <FullPage project={selected} dialogRef={dialog} close={() => setSelected(null)}/>
  </section>
}
