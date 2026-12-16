import { useEffect, useRef } from 'react'
import s from '../../styles/Portfolio2027.module.css'

// The first three edits aim at the real home route; later ones follow its replacement.
export const crew = [
  ['FRAME', 'Setting the stage', '#Navbar > ul', '#9af6e1', 8, 14],
  ['TYPE', 'Rewriting the opening line', 'main h2', '#ffd289', 26, 24],
  ['SCALE', 'Resizing the headline', 'main h1', '#c5abff', 12, 46],
  ['EDIT', 'Introducing the work', '#intro', '#fca9bd', 29, 69],
  ['LINK', 'Connecting the archive', '#links', '#90cfff', 4, 76],
  ['FORM', 'Placing my portrait', '#brand-home', '#b3fb87', 70, 37],
  ['DEPTH', 'Folding the Garage ribbon', '#plate', '#83efff', 81, 56],
  ['CURATE', 'Indexing five projects', '#index-link', '#ffb392', 55, 16],
  ['RELAY', 'Opening contact', '#navigation', '#ff9ae1', 80, 8],
  ['VERIFY', 'Finishing the build', '#edition-tools', '#ecf8a1', 66, 76],
]

function Pointer() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z" stroke="#0b0b0d" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
}

export function Launcher({ buttonRef, start }) {
  return <button className={s.launch} ref={buttonRef} onClick={start} aria-label="Run the 2027 rebuild">
    <span aria-hidden="true"><Pointer /><Pointer /><Pointer /></span>
    <strong>Run <em>the </em>2027<em> rebuild</em></strong> <b aria-hidden="true">↗</b>
  </button>
}

export function Cursors({ step, skip, finish, cancel }) {
  const layer = useRef(null)
  const [, action, selector, color] = crew[step]

  useEffect(() => {
    const node = layer.current
    const target = document.querySelector(selector)
    if (!target) { node.style.setProperty('--box', '0'); return }
    function measure() {
      const r = target.getBoundingClientRect()
      const left = Math.max(7, r.left - 5)
      const top = Math.max(8, Math.min(innerHeight - 136, r.top - 5))
      const width = Math.max(24, Math.min(innerWidth - left - 7, r.width + 10))
      const height = Math.max(22, Math.min(innerHeight - top - 97, r.height + 10))
      node.style.setProperty('--box', selector==='#plate' ? '0' : '1')
      node.style.setProperty('--left', left + 'px')
      node.style.setProperty('--top', top + 'px')
      node.style.setProperty('--width', width + 'px')
      node.style.setProperty('--height', height + 'px')
      node.style.setProperty('--active-x', Math.min(innerWidth - 83, left + width * (step % 2 ? .72 : .45)) + 'px')
      node.style.setProperty('--active-y', (top + height * .77) + 'px')
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(target)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [selector, step])

  return <>
    <div ref={layer} className={s.layer} style={{ '--active': color }} aria-hidden="true">
      <div className={s.selection} />
      {crew.map(([name, , target, ink, x, y], index) =>
        <div key={name} className={s.pointer} data-agent={name} data-target={target}
          data-active={index === step} data-applied={step > index}
          style={{ '--ink': ink, '--x': x + 'vw', '--y': y + 'svh', '--offset': -index * .31 + 's' }}>
          <Pointer /><span>{name}</span>
        </div>)}
    </div>
    <div className={s.dock}>
      <div><small>{String(step + 1).padStart(2, '0')} / 10 · SIMULATION</small>
        <strong>{action}</strong><i style={{ '--build-progress': (step + 1) / 10 }} /></div>
      <button ref={skip} onClick={finish}>Skip animation</button>
      <button aria-label="Cancel" title="Cancel" onClick={cancel}>×</button>
    </div>
  </>
}
