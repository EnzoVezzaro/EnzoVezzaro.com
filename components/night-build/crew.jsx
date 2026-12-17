import LinkArrow from '../blocks/link-arrow'
import { useEffect, useRef } from 'react'
import s from '../../styles/Portfolio2027.module.css'

// The first two edits aim at the real home route; later ones follow its replacement.
export const crew = [
  ['#Navbar > ul', '#9af6e1'],
  ['main h2', '#ffd289'],
  ['#brand-home', '#c5abff'],
  ['#intro', '#fca9bd'],
  ['#links', '#90cfff'],
  ['#brand-home', '#b3fb87'],
  ['#plate', '#83efff'],
  ['#index-link', '#ffb392'],
  ['#navigation', '#ff9ae1'],
  ['#edition-tools', '#ecf8a1'],
]

function Pointer() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z" stroke="#0b0b0d" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
}

export function Launcher({ buttonRef, start }) {
  return <button className={s.launch} ref={buttonRef} onClick={start} aria-label="View 2027 edition">
    <span aria-hidden="true"><Pointer /><Pointer /><Pointer /></span>
    <strong>View 2027 edition</strong> <b aria-hidden="true"><LinkArrow /></b>
  </button>
}

export function Cursors({ step, skip, finish, cancel }) {
  const layer = useRef(null)
  const [selector, color] = crew[step]

  useEffect(() => {
    const node = layer.current
    if (step >= 2) return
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

  // The persistent agent cursors (card-cursors) perform the edits; this layer
  // only frames the classic layout until the new hero takes over.
  return <>
    <div ref={layer} className={s.layer} style={{ '--active': color }} aria-hidden="true">
      {step < 2 && <div className={s.selection} />}
    </div>
    <div className={s.dock}>
      <div aria-hidden="true"><i style={{ '--build-progress': (step + 1) / 10 }} /></div>
      <button ref={skip} onClick={finish}>Skip animation</button>
      <button aria-label="Cancel" title="Cancel" onClick={cancel}>×</button>
    </div>
  </>
}
