// Agent cursors imported from AI Garage NYC (src/v2026/CardCursors.tsx):
// SVG arrows in a non-interactive overlay, eased toward a chosen element
// with requestAnimationFrame. The same cursors travel from the hero through
// the story, HSTACK, project previews, and into the footer.
import { useEffect, useRef, useState } from 'react'
import { stages } from './stage-registry'
import s from '../../styles/CardCursors.module.css'

const ARROW = 'M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z'
const COLORS = ['#3ddc84', '#5b8cff', '#f5c542']
const ZONES = '[data-project-viewport]'
const CHAPTERS = '#hero, #notes, #hstack, #work header, #contact'
const CHAPTER_TARGETS = {
  hero: '#intro, #links a, #hero aside nav a, #navigation nav a',
  notes: '#notes h2, #notes p, #notes nav a, #notes summary',
  hstack: '#hstack h2, #hstack [data-feature-console] button, #hstack [data-feature-console] pre, #hstack a',
  work: '#work-title, #work header p, #work header a',
  contact: '#contact small, #contact h2, #contact a, #contact button',
}
const TARGETS = '[data-ev-part],[data-ev-work="built"]'
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const damp = (current, target, lambda, dt) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt))
// Critically damped spring: smooth ease-in and ease-out, zero overshoot,
// frame-rate independent, and no speed discontinuity across distances.
const spring = (pos, vel, target, omega, dt) => {
  const exp = Math.exp(-omega * dt)
  const dx = pos - target
  const temp = (vel + omega * dx) * dt
  return [target + (dx + temp) * exp, (vel - omega * temp) * exp]
}
const canPlay = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.innerWidth >= 720

export default function CardCursors({ active = true, intro = null }) {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const onResize = () => setEnabled(canPlay())
    onResize()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return enabled ? <CursorStage active={active} intro={intro} /> : null
}

function CursorStage({ active, intro }) {
  const stageRef = useRef(null)
  // The intro advances every half second; read it from the loop without
  // restarting the animation on each step.
  const activeRef = useRef(active)
  activeRef.current = active
  const introRef = useRef(intro)
  introRef.current = intro

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const marks = Array.from(stage.querySelectorAll('[data-card-cursor]'))
    if (!marks.length) return

    const zoneOf = target => {
      const frame = target?.ownerDocument?.defaultView?.frameElement
      return frame?.closest(ZONES) ?? target?.closest?.(CHAPTERS) ?? null
    }
    const center = target => {
      const r = target.getBoundingClientRect()
      const frame = target.ownerDocument?.defaultView?.frameElement
      const f = frame?.getBoundingClientRect()
      return { x: (f?.left ?? 0) + r.left + r.width / 2, y: (f?.top ?? 0) + r.top + r.height / 2 }
    }
    const targetVisible = (el, onScreen, outerChapters) => {
      if (!el?.isConnected) return false
      const frame = el.ownerDocument?.defaultView?.frameElement
      if (frame) {
        const zone = frame.closest(ZONES)
        if (!zone || !onScreen.includes(zone)) return false
        const fr = frame.getBoundingClientRect()
        const r = el.getBoundingClientRect()
        if (r.width < 2 || r.height < 2) return false
        if (r.bottom <= 8 || r.top >= fr.height - 8 || r.right <= 8 || r.left >= fr.width - 8) return false
        const cx = fr.left + r.left + r.width / 2
        const cy = fr.top + r.top + r.height / 2
        return cx > 24 && cx < window.innerWidth - 24 && cy > 24 && cy < window.innerHeight - 24
      }
      const chapter = el.closest(CHAPTERS)
      if (!chapter || !outerChapters.includes(chapter)) return false
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) return false
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      return cx > 24 && cx < window.innerWidth - 24 && cy > 24 && cy < window.innerHeight - 24
    }
    // Work inside a container the visitor can see. When a project preview is in
    // view, focus there; otherwise roam across the visible page chapter.
    const visibleZones = zones => zones.filter(zone => {
      const r = zone.getBoundingClientRect()
      return r.bottom > 60 && r.top < window.innerHeight - 60
    })
    const visibleChapters = () => Array.from(document.querySelectorAll(CHAPTERS)).filter(el => {
      const r = el.getBoundingClientRect()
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
          if (r.bottom <= 8 || r.top >= fr.height - 8 || r.right <= 8 || r.left >= fr.width - 8) continue
          const cx = fr.left + r.left + r.width / 2
          const cy = fr.top + r.top + r.height / 2
          if (cx > 24 && cx < window.innerWidth - 24 && cy > 24 && cy < window.innerHeight - 24) {
            pool.push(el)
          }
        }
      }
      return pool
    }
    const chapterTargetsIn = chapters => {
      const pool = []
      for (const ch of chapters) {
        const key = ch.id || (ch.closest('#work') ? 'work' : '')
        const sel = CHAPTER_TARGETS[key]
        if (!sel) continue
        for (const el of ch.querySelectorAll(sel)) {
          const r = el.getBoundingClientRect()
          if (r.width < 2 || r.height < 2) continue
          const cx = r.left + r.width / 2
          const cy = r.top + r.height / 2
          if (cx > 24 && cx < window.innerWidth - 24 && cy > 24 && cy < window.innerHeight - 24) {
            pool.push(el)
          }
        }
      }
      return pool
    }
    const pickTarget = (pool, current, used) => {
      const fresh = pool.filter(el => el !== current && !used.has(el))
      const candidates = fresh.length ? fresh : pool.filter(el => el !== current)
      const list = candidates.length ? candidates : pool
      return list[Math.floor(Math.random() * list.length)] ?? null
    }

    const activePoses = zones => {
      const out = []
      for (const zone of zones) {
        const chapter = zone.closest('[data-original-project]')
        const frame = zone.querySelector('iframe')
        const pose = chapter ? stages.get(chapter)?.pose : null
        if (!pose?.roles || !frame) continue
        const fr = frame.getBoundingClientRect()
        for (const role of pose.roles) {
          if (!role?.active) continue
          const x = fr.left + role.x
          const y = fr.top + role.y
          if (x > 24 && x < window.innerWidth - 24 && y > 24 && y < window.innerHeight - 24) {
            out.push({ x, y, zone, fr })
          }
        }
      }
      return out
    }

    // No project or chapter needs to be in view yet: the intro can start from
    // the classic page before the 2027 edition mounts.
    const walkers = marks.map((el, i) => ({
      el,
      x: clamp(window.innerWidth * (0.3 + i * 0.2), 40, window.innerWidth - 40),
      y: clamp(window.innerHeight * 0.62, 40, window.innerHeight - 40),
      vx: 0,
      vy: 0,
      opacity: 0,
      target: null,
      home: null,
      homeTop: 0,
      homeLeft: 0,
      until: 0,
      phase: i * 1.7,
    }))

    let raf = 0
    let last = performance.now()
    const frame = now => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now

      const introNow = introRef.current
      const introActive = !!introNow && activeRef.current
      const introTarget = introActive ? document.querySelector(introNow.selector) : null

      const currentZones = Array.from(document.querySelectorAll(ZONES))
      const onScreen = visibleZones(currentZones)
      const outerChapters = visibleChapters()
      const projectPool = onScreen.length ? targetsIn(onScreen) : []
      const pool = projectPool.length ? projectPool : chapterTargetsIn(outerChapters)
      const poses = onScreen.length ? activePoses(onScreen) : []
      const used = new Set(walkers.map(w => w.target).filter(Boolean))
      const activeContainers = onScreen.length ? onScreen : outerChapters
      const footerPaused = document.querySelector('#contact[data-crew-active="false"]') && outerChapters.some(c => c.id === 'contact') && !onScreen.length

      walkers.forEach((walker, idx) => {
        if (walker.home?.isConnected) {
          const hr = walker.home.getBoundingClientRect()
          if (walker.opacity > 0.02) {
            walker.x += hr.left - walker.homeLeft
            walker.y += hr.top - walker.homeTop
          }
          walker.homeLeft = hr.left
          walker.homeTop = hr.top
        }

        if (footerPaused && !introActive) return

        const activePose = introActive ? null : poses[idx] ?? null
        let desiredX
        let desiredY
        if (introActive) {
          // One continuous set: the same arrows that roam the finished page
          // work the intro, gathered around whatever the step is changing.
          walker.target = null
          walker.until = 0
          const anchor = introTarget ?? document.querySelector('#hero') ?? document.body
          const r = anchor.getBoundingClientRect()
          const angle = now / 2400 + (idx * Math.PI * 2) / walkers.length
          desiredX = r.left + r.width / 2 + Math.cos(angle) * 20
          desiredY = r.top + r.height / 2 + Math.sin(angle) * 16
          if (introTarget) {
            walker.home = introTarget
            walker.homeLeft = r.left
            walker.homeTop = r.top
          }
        } else if (activePose) {
          walker.home = activePose.zone
          const hr = walker.home.getBoundingClientRect()
          walker.homeLeft = hr.left
          walker.homeTop = hr.top
          desiredX = activePose.x
          desiredY = activePose.y
        } else {
          if (walker.target && (!targetVisible(walker.target, onScreen, outerChapters) || (projectPool.length && !walker.target.ownerDocument?.defaultView?.frameElement))) {
            used.delete(walker.target)
            walker.target = null
            walker.until = 0
          }
          if (activeContainers.length && (!walker.target || now >= walker.until)) {
            if (pool.length) {
              const next = pickTarget(pool, walker.target, used)
              if (next) {
                used.delete(walker.target)
                used.add(next)
                walker.target = next
                walker.home = zoneOf(next) ?? walker.home
                const hr = walker.home.getBoundingClientRect()
                walker.homeLeft = hr.left
                walker.homeTop = hr.top
                walker.until = now + 1800 + Math.random() * 1400
              }
            } else if (activeContainers.length && !activeContainers.includes(walker.home)) {
              walker.home = activeContainers[Math.floor(Math.random() * activeContainers.length)]
              const hr = walker.home.getBoundingClientRect()
              walker.homeLeft = hr.left
              walker.homeTop = hr.top
            }
          }

          if (walker.target) {
            const point = center(walker.target)
            desiredX = point.x + Math.sin(now / 1100 + walker.phase) * 5
            desiredY = point.y + Math.cos(now / 1300 + walker.phase) * 4
          } else {
            const home = walker.home?.isConnected ? walker.home : activeContainers[0]
            const r = home?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
            desiredX = r.left + r.width * 0.5 + Math.sin(now / 900 + walker.phase) * Math.min(80, r.width * 0.18)
            desiredY = r.top + r.height * 0.6 + Math.cos(now / 1100 + walker.phase) * Math.min(60, r.height * 0.18)
          }
        }

        const x = clamp(desiredX, 24, Math.max(24, window.innerWidth - 24))
        const y = clamp(desiredY, 24, Math.max(24, window.innerHeight - 24))

        if (walker.opacity < 0.02 && !introActive && activeContainers.length) {
          walker.x = x
          walker.y = y
          walker.vx = 0
          walker.vy = 0
        } else {
          const omega = introActive ? 7.5 : activePose ? 9.5 : 4.6
          ;[walker.x, walker.vx] = spring(walker.x, walker.vx, x, omega, dt)
          ;[walker.y, walker.vy] = spring(walker.y, walker.vy, y, omega, dt)
        }

        const visibleOnPage = activeRef.current && (introActive || activeContainers.length > 0)
        walker.opacity = damp(walker.opacity, visibleOnPage ? 1 : 0, 9, dt)

        walker.el.style.transform = `translate3d(${walker.x.toFixed(2)}px, ${walker.y.toFixed(2)}px, 0)`
        walker.el.style.opacity = walker.opacity.toFixed(3)
      })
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
