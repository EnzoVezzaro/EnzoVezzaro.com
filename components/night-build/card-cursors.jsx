// Agent cursors imported from AI Garage NYC (src/v2026/CardCursors.tsx):
// SVG arrows in a non-interactive overlay, eased toward a chosen element
// with requestAnimationFrame. The label chip is left out. One set of cursors
// serves every visible project preview; an arrow fades out over the dark
// ground between chapters.
import { useEffect, useRef, useState } from 'react'
import s from '../../styles/CardCursors.module.css'

const ARROW = 'M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z'
const COLORS = ['#3ddc84', '#5b8cff', '#f5c542']
const ZONES = '[data-project-viewport]'
const TARGETS = '[data-ev-part],[data-ev-work="built"]'
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const damp = (current, target, lambda, dt) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))
const canPlay = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.innerWidth >= 720

export default function CardCursors() {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const onResize = () => setEnabled(canPlay())
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return enabled ? <CursorStage /> : null
}

function CursorStage() {
  const stageRef = useRef(null)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const marks = Array.from(stage.querySelectorAll('[data-card-cursor]'))
    if (!marks.length) return

    const zonesAtStart = Array.from(document.querySelectorAll(ZONES))
    if (!zonesAtStart.length) return

    const zoneOf = target => {
      const frame = target?.ownerDocument?.defaultView?.frameElement
      return frame?.closest(ZONES) ?? null
    }
    const center = target => {
      const r = target.getBoundingClientRect()
      const frame = target.ownerDocument?.defaultView?.frameElement
      const f = frame?.getBoundingClientRect()
      return { x: (f?.left ?? 0) + r.left + r.width / 2, y: (f?.top ?? 0) + r.top + r.height / 2 }
    }
    // Work inside a container the visitor can see. When the next preview comes
    // into view the same cursors retarget there, crossing the dark gap on the way.
    const visibleZones = zones => zones.filter(zone => {
      const r = zone.getBoundingClientRect()
      return r.bottom > 60 && r.top < window.innerHeight - 60
    })
    const targetsIn = zones => {
      const pool = []
      for (const zone of zones) {
        const frame = zone.querySelector('iframe')
        const doc = frame?.contentDocument
        if (!doc) continue
        const fr = frame.getBoundingClientRect()
        for (const el of doc.querySelectorAll(TARGETS)) {
          const r = el.getBoundingClientRect()
          if (r.width < 2 || r.height < 2) continue
          if (r.bottom <= 0 || r.top >= fr.height || r.right <= 0 || r.left >= fr.width) continue
          pool.push(el)
        }
      }
      return pool
    }

    const walkers = marks.map((el, i) => {
      const home = zonesAtStart[i % zonesAtStart.length]
      const r = home.getBoundingClientRect()
      return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, opacity: 0, target: null, home, until: 0, phase: i * 1.7 }
    })

    let raf = 0
    let last = performance.now()
    const frame = now => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const currentZones = Array.from(document.querySelectorAll(ZONES))
      const onScreen = visibleZones(currentZones)
      const pool = onScreen.length ? targetsIn(onScreen) : []

      for (const walker of walkers) {
        // A target that has scrolled away gives way to one in the current zone.
        if (walker.target && !onScreen.includes(zoneOf(walker.target) ?? walker.home)) {
          walker.target = null
          walker.until = now
        }
        if (!walker.target && now >= walker.until && onScreen.length) {
          if (pool.length) {
            walker.target = pool[Math.floor(Math.random() * pool.length)]
            walker.home = zoneOf(walker.target) ?? walker.home
            walker.until = now + 1400 + Math.random() * 900
          } else if (!onScreen.includes(walker.home)) {
            walker.home = onScreen[Math.floor(Math.random() * onScreen.length)]
          }
        }

        let desiredX
        let desiredY
        if (walker.target) {
          const point = center(walker.target)
          desiredX = point.x
          desiredY = point.y
          if (now >= walker.until) {
            walker.target = null
            walker.until = now + 250 + Math.random() * 500
          }
        } else {
          const r = walker.home.getBoundingClientRect()
          desiredX = r.left + r.width * 0.5 + Math.sin(now / 900 + walker.phase) * Math.min(80, r.width * 0.18)
          desiredY = r.top + r.height * 0.6 + Math.cos(now / 1100 + walker.phase) * Math.min(60, r.height * 0.18)
        }

        const x = clamp(desiredX, 24, Math.max(24, window.innerWidth - 24))
        const y = clamp(desiredY, 24, Math.max(24, window.innerHeight - 24))
        const ease = Math.hypot(x - walker.x, y - walker.y) > 400 ? 0.18 : 0.08
        walker.x += (x - walker.x) * ease
        walker.y += (y - walker.y) * ease

        let inside = null
        for (const zone of currentZones) {
          const r = zone.getBoundingClientRect()
          if (walker.x >= r.left + 10 && walker.x <= r.right - 10 && walker.y >= r.top + 10 && walker.y <= r.bottom - 10) {
            inside = zone
            break
          }
        }
        walker.opacity = damp(walker.opacity, inside ? 1 : 0, 9, dt)

        walker.el.style.transform = `translate3d(${walker.x}px, ${walker.y}px, 0)`
        walker.el.style.opacity = walker.opacity.toFixed(3)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <div className={s.cursors} ref={stageRef} data-card-cursors="" aria-hidden="true">
    {COLORS.map(color =>
      <span key={color} className={s.cursor} data-card-cursor="" style={{ '--cursor-color': color }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ARROW} /></svg>
      </span>)}
  </div>
}
