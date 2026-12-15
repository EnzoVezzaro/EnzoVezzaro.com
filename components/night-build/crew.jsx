import { useEffect, useRef } from 'react'
import s from '../../styles/Portfolio2027.module.css'

// The first three edits aim at the real home route; later ones follow its replacement.
export const crew = [
  ['FRAME', 'Measure the original navigation', '#Navbar > ul', '#9af6e1', 8, 14],
  ['TYPE', 'Select the original introduction', 'main h2', '#ffd289', 26, 24],
  ['SCALE', 'Measure the original name', 'main h1', '#c5abff', 12, 46],
  ['EDIT', 'Set the new navigation', '#navigation', '#fca9bd', 29, 69],
  ['LINK', 'Place the role label', '#studio-role', '#90cfff', 4, 76],
  ['FORM', 'Typeset the headline', '#hero-title', '#b3fb87', 70, 37],
  ['DEPTH', 'Assemble the signal plate', '#plate', '#83efff', 81, 56],
  ['CURATE', 'Place the introduction', '#intro', '#ffb392', 55, 16],
  ['RELAY', 'Wire the project link', '#links', '#ff9ae1', 80, 8],
  ['VERIFY', 'Hand over the new edition', '#edition-tools', '#ecf8a1', 66, 76],
]

function Pointer() {
  return <svg aria-hidden="true" viewBox="0 0 22 25" fill="currentColor">
    <path d="m2 2 18 13-9 .9L7 23Z" stroke="#04090c" strokeWidth="1.5" strokeLinejoin="round" />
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
    if (!target) return
    function measure() {
      const r = target.getBoundingClientRect()
      const left = Math.max(7, r.left - 5)
      const top = Math.max(8, Math.min(innerHeight - 136, r.top - 5))
      const width = Math.max(24, Math.min(innerWidth - left - 7, r.width + 10))
      const height = Math.max(22, Math.min(innerHeight - top - 97, r.height + 10))
      node.style.setProperty('--box', '1')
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
          style={{ '--ink': ink, '--x': x + '%', '--y': y + '%', '--offset': -index * .31 + 's' }}>
          <Pointer /><span>{name}</span>
        </div>)}
    </div>
    <div className={s.dock}>
      <div><small>{String(step + 1).padStart(2, '0')} / 10 · SIMULATION</small>
        <strong>{action}</strong><i style={{ width: (step + 1) * 10 + '%' }} /></div>
      <button ref={skip} onClick={finish}>Skip animation</button>
      <button aria-label="Cancel" title="Cancel" onClick={cancel}>×</button>
    </div>
  </>
}
