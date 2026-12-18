import { useCallback, useEffect, useRef, useState } from 'react'
import { archive } from '../../content/portfolio-archive'
import LinkArrow from '../blocks/link-arrow'
import s from '../../styles/Eras.module.css'

const eras = [...new Set(archive.map(item => item.era))]
const repoName = item => item.repo.split('/')[1]
const name = item => item.title || repoName(item)

function EraIcon({ era, open }) {
  if (era === 'Web3') return <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true" stroke="currentColor" strokeWidth="1.5" fill="none">
    <path d="m12 1 10 5v10l-10 5-10-5V6Zm0 20V11L2 6m10 5 10-5"/>
  </svg>
  if (era === 'AI') return <svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
    <path d="m3 3 7 7-7 7m9-1h10"/>
  </svg>
  return <svg viewBox="0 0 24 20" width="24" height="20" aria-hidden="true" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 18V2h8l3 3h8v13Z" fill={open ? '#ffb125' : 'none'}/>
    {open && <path d="M2 18 5 8h18l-3 10Z" fill="#ffe386"/>}
  </svg>
}

function WindowHandle({ frame }) {
  const drag = useRef(null)
  const offset = useRef({ x: 0, y: 0 })
  const [moved, setMoved] = useState(false)

  const reset = useCallback(() => {
    drag.current = null
    offset.current = { x: 0, y: 0 }
    frame.current.style.removeProperty('transform')
    setMoved(false)
  }, [frame])

  useEffect(() => {
    window.addEventListener('resize', reset)
    return () => window.removeEventListener('resize', reset)
  }, [reset])

  function move(dx, dy) {
    const box = frame.current.getBoundingClientRect()
    const bounds = frame.current.closest('section').getBoundingClientRect()
    const x = offset.current.x + Math.max(bounds.left + 8 - box.left, Math.min(dx, bounds.right - 8 - box.right))
    const y = offset.current.y + Math.max(bounds.top + 8 - box.top, Math.min(dy, bounds.bottom - 8 - box.bottom))
    offset.current = { x, y }
    frame.current.style.transform = `translate(${x}px,${y}px)`
    setMoved(true)
  }

  return <button type="button" className={s.handle}
    aria-label="Move preview window with arrow keys. Press Enter to reset."
    title="Drag to move the window. Click to reset."
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
    }}
    onPointerMove={event => {
      const start = drag.current
      if (start?.id !== event.pointerId || !event.currentTarget.hasPointerCapture(event.pointerId)) return
      const dx = event.clientX - start.x
      const dy = event.clientY - start.y
      if (!start.moved && Math.hypot(dx, dy) < 4) return
      move(dx, dy)
      Object.assign(start, { x: event.clientX, y: event.clientY, moved: true })
    }}
    onPointerCancel={() => { drag.current = null }}
    onClick={event => {
      if (!event.detail || !drag.current?.moved) reset()
      drag.current = null
    }}
    onKeyDown={event => {
      const step = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key]
      if (step) {
        event.preventDefault()
        move(...step)
      }
      if (event.key === 'Escape') reset()
    }}>
    {moved && <span>Reset</span>}
  </button>
}

function Screen({ item }) {
  const frame = useRef(null)
  const href = 'https://github.com/' + item.repo
  const image = item.logo || item.image || '/img/night-build/archive/' + repoName(item) + '.webp'
  return <div ref={frame} className={s.window} data-archive-screen="" data-logo-exclusion="">
    <div className={s.bar}>
      {item.era === 'Web2' && <WindowHandle frame={frame} />}
      <div aria-hidden="true" className={s.grip}/>
      <div className={s.modes} role="group" aria-label="Project view">
        <span>Preview</span>
        <a href={href} target="_blank" rel="noopener noreferrer" title="Open repository on GitHub in a new tab">Source <LinkArrow/></a>
      </div>
      <div aria-hidden="true" className={s.grip}/>
    </div>
    <div key={item.repo} className={s.screen}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Local preview captures, sized by the display. */}
      <img loading="lazy" className={item.logo ? s.wordmark : undefined} src={image} alt={item.alt}/>
    </div>
    <a className={s.file} href={href} target="_blank" rel="noreferrer">
      <span>{item.repo.split('/')[0]}/<wbr/>{repoName(item)}</span>
      <b>GitHub <LinkArrow/></b>
    </a>
  </div>
}

export default function Eras() {
  const [item, select] = useState(archive[0])
  const files = archive.filter(file => file.era === item.era).slice(0, 4)

  return <section id="eras" tabIndex={-1} className={s.section} data-era={item.era} aria-labelledby="eras-title">
    <div className={s.inner}>
      <div className={s.label}>06 &nbsp; / &nbsp; The project archive <time>{item.year}</time></div>
      <h2 id="eras-title" data-logo-exclusion="">Same curiosity. <em>Different era.</em></h2>
      <div className={s.desk}>
        <div className={s.browser}>
          <div className={s.folders} role="group" aria-label="Choose an era">
            {eras.map(era => <button type="button" aria-pressed={item.era === era} key={era}
              onClick={() => { if (item.era !== era) select(archive.find(file => file.era === era)) }}>
              <EraIcon era={era} open={item.era === era}/>{era}
            </button>)}
          </div>
          <div className={s.list} role="group" aria-label={item.era + ' repositories'}
            onKeyDown={event => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
              event.preventDefault()
              const delta = event.key === 'ArrowDown' ? 1 : -1
              const buttons = [...event.currentTarget.children]
              const index = (buttons.indexOf(event.target) + delta + files.length) % files.length
              buttons[index].focus()
              select(files[index])
            }}>
            {files.map(file => <button type="button" key={file.repo} aria-pressed={item === file}
              onClick={() => select(file)}>
              <span aria-hidden="true">{item.era === 'AI' ? '~/' : file === item ? '▶' : ' '}</span>
              {name(file)}<time>{file.year}</time>
            </button>)}
          </div>
          <a className={s.showAll} href="https://github.com/EnzoVezzaro?tab=repositories" target="_blank" rel="noreferrer">
            Show all on GitHub <LinkArrow/>
          </a>
        </div>
        <p data-logo-exclusion="" className={s.note} aria-live="polite">{item.note}</p>
        <Screen key={item.repo} item={item}/>
      </div>
    </div>
  </section>
}
