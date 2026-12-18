// AI Garage NYC's three plain SVG arrows share one viewport and one spring
// each, from editing the classic page to the last contact link.
import { useEffect, useRef, useState } from 'react'
import { chooseTarget } from './brain'
import { stages } from './stage-registry'
import { clamp, progress, smooth } from './build-script'
import { heroBuild } from './hero-build'
import { pageEdits } from './page-edits'
import s from '../../styles/CardCursors.module.css'

const ARROW = 'M4 2 L4 20 L9 15 L12.5 23 L15.5 21.5 L12 14 L19 14 Z'
const COLORS = ['#3ddc84', '#5b8cff', '#f5c542']

// Paint a continuous plume from the tip up. Each row samples an earlier
// phase of the same flow, so the curls travel upward without a loop seam.
function smokePlume(canvas, seed) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}
  const { width, height } = canvas
  const image = ctx.createImageData(width, height)
  const pixels = image.data
  let lean = 0
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 69
    pixels[i + 1] = 79
    pixels[i + 2] = 80
  }

  return (now, dt, vx) => {
    lean += (Math.tanh(vx / 160) * 16 - lean) * (1 - Math.exp(-dt * 5))
    const time = now * .001 + seed * 2.7
    for (let y = 0; y < height; y++) {
      const h = 1 - y / height
      const phase = time - h * 1.65
      const curl = Math.sin(phase * 4.3) + .36 * Math.sin(phase * 7.2 + seed)
      const center = width / 2 + h * (12 * curl - lean)
      const split = h * 20 * Math.sin(phase * 3.2 + 1.1)
      const spread = 2.5 + h * (13 + 4 * Math.cos(phase * 5))
      const opacity = 116 * (1 - h) ** 1.45
      let offset = y * width * 4 + 3
      for (let x = 0; x < width; x++, offset += 4) {
        const d = (x - center) / spread
        const edge = (x - center - split) / (spread * .78)
        pixels[offset] = opacity * (.68 / (1 + d * d) ** 2 + .32 / (1 + edge * edge) ** 2)
      }
    }
    ctx.putImageData(image, 0, 0)
  }
}

const spring = (pos, vel, target, omega, dt) => {
  const exp = Math.exp(-omega * dt)
  const dx = pos - target
  const temp = (vel + omega * dx) * dt
  return [target + (dx + temp) * exp, (vel - omega * temp) * exp]
}

export default function CardCursors({ active = true, intro = null }) {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setEnabled(!motion.matches)
    sync()
    motion.addEventListener('change', sync)
    return () => motion.removeEventListener('change', sync)
  }, [])
  return active && enabled ? <CursorStage intro={intro} /> : null
}

// Project poses are already computed by the scene's scroll script. The green
// arrow frames and places artwork, blue types, yellow connects links.
function readPreviews(pool, tasks) {
  for (const frame of document.querySelectorAll('[data-stage-ready] iframe')) {
    const r = frame.getBoundingClientRect()
    if (r.bottom < 20 || r.top > innerHeight - 20) continue
    const chapter = frame.closest('[data-original-project]')
    const scene = stages.get(chapter)
    const roles = scene?.pose?.roles ?? []
    roles.forEach((role, i) => {
      if (!role?.active) return
      const x = r.left + role.x, y = r.top + role.y
      if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return
      const { guide, caret } = role
      const box = caret ? { left: r.left + caret.x, top: r.top + caret.top, width: 2, height: caret.bottom - caret.top }
        : { left: r.left + guide.x, top: r.top + guide.y, width: guide.w, height: guide.h }
      const worker = [0, 1, 0, 2][i]
      if (!tasks[worker]) tasks[worker] = { task: 'preview', x, y, box }
    })
    for (const { node: el, slot } of scene?.targets ?? []) {
      if (el.dataset.evWork === 'queued' || el.hasAttribute('data-ev-active') || el.style.getPropertyValue('--ev-step') === '0') continue
      // During assembly the iframe stays at its origin. Reuse the untransformed
      // slots instead of forcing layout after every edit inside the iframe.
      const rect = scene.pose?.phase === 'done' ? el.getBoundingClientRect()
        : { left: slot.x, top: slot.y, bottom: slot.y + slot.h, width: slot.w }
      const top = r.top + Math.max(0, rect.top)
      const bottom = r.top + Math.min(r.height, rect.bottom)
      if (bottom <= 20 || top >= innerHeight - 24 || bottom - top < 8 || rect.width < 8) continue
      pool.push({ el, left: r.left + rect.left, top, width: rect.width, height: bottom - top })
    }
  }
}

function openingTasks(selector) {
  const target = document.querySelector(selector) ?? document.querySelector('#hero') ?? document.body
  const r = target.getBoundingClientRect()
  const top = clamp(r.top - 5, 8, innerHeight - 136)
  const bottom = Math.min(innerHeight - 97, top + r.height + 10)
  const left = Math.max(7, r.left - 5), right = Math.min(innerWidth - 7, r.right + 5)
  return [
    { x: left, y: top }, { x: right, y: bottom }, { x: left + (right - left) * .67, y: top },
  ].map(point => ({ ...point, task: 'intro' }))
}

// Between edits, move over real items without marking them.
function inspect(walker, i, pool, used, now) {
  let target = pool.find(t => t.el === walker.target && !used.has(t.el))
  if (!target || now >= walker.until) {
    target = chooseTarget(walker, i, pool, used)
    walker.target = target?.el
    walker.start = now
    walker.until = now + 1550 + i * 265
  }
  if (!target) return {
    task: 'inspect',
    x: innerWidth * (.22 + .28 * i + Math.sin(now / 730 + i) * .1),
    y: innerHeight * (.35 + .12 * i + Math.cos(now / 850 + i) * .09),
  }
  used.add(target.el)
  const { left, top, width, height } = target
  const age = now - walker.start
  const sweep = smooth(progress(age, 330, 1150 + i * 150))
  const x = left + width * (.08 + sweep * .84)
  const y = top + height + 2
  return { task: 'inspect', x, y }
}

function paintTool(tool, box) {
  if (!box) {
    if (!tool.hidden) tool.hidden = true
    return
  }
  const { left, top, width, height } = box
  if (tool.hidden) tool.hidden = false
  tool.style.transform = 'translate3d(' + left + 'px, ' + top + 'px, 0)'
  tool.style.width = width + 'px'
  tool.style.height = height + 'px'
  const kind = width <= 2 || height <= 2 ? s.rule : s.selection
  if (tool.className !== kind) tool.className = kind
}

function CursorStage({ intro }) {
  const stageRef = useRef(null)
  const introRef = useRef(intro)
  introRef.current = intro

  useEffect(() => {
    const stage = stageRef.current
    const walkers = Array.from(stage.querySelectorAll('[data-card-cursor]'), (el, i) => ({
      el, tool: el.previousElementSibling, visits: new WeakMap(),
      x: innerWidth * (.3 + i * .2), y: innerHeight * .62, vx: 0, vy: 0,
    }))
    let assemble, edits, raf, pointer, cannabis, mosaic, tasks = [], pool = []
    let previewDirty = false, pagePool = [], pageTasks = []
    let dirty = true, last = performance.now(), lastScroll = last
    const invalidate = () => { dirty = true }
    const updatePreview = () => { previewDirty = true }
    const scroll = () => {
      lastScroll = performance.now()
      // Tabbing can scroll the focused link into view after focusin fires.
      if (!pointer?.keyboard || pointer.control !== document.activeElement) pointer = null
      invalidate()
    }
    function point(event) {
      if (introRef.current) return
      const control = event.target.closest?.('a,button:not([data-unframed]),summary')
      if (event.type === 'focusin' && !control) return
      pointer = { control, keyboard: event.type === 'focusin', x: event.clientX, y: event.clientY, until: performance.now() + 1150 }
    }
    function spar(event) {
      if (event.target !== mosaic?.board) return
      const { id, direction, x, y } = event.detail
      const w = walkers[id]
      if (!w) return // The visitor's real mouse is never moved.
      if (event.type === 'mona-windup') {
        w.brace = { direction, until:performance.now() + 600 }
        return
      }
      w.brace = null
      const { bounds } = mosaic
      const distance = Math.min(175, bounds.width * .32)
      const away = x + direction * distance
      w.recoil = {
        until: performance.now() + 1050,
        x: bounds.left + clamp(away, 15, bounds.width - 24),
        y: bounds.top + (y > bounds.height / 2 ? 22 : bounds.height - 26),
      }
      w.vx = direction * distance * 4
      w.vy = -360
      w.el.querySelector('svg').animate([
        { transform: 'rotate(0)' }, { transform: 'rotate(' + direction * 360 + 'deg)' },
      ], { duration: 550, easing: 'ease-out' })
    }
    const resize = new ResizeObserver(invalidate)
    resize.observe(document.body)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('resize', scroll)
    window.addEventListener('pointermove', point, { passive: true })
    window.addEventListener('pointerdown', point, { passive: true })
    window.addEventListener('focusin', point)
    document.addEventListener('portfolio-stage-ready', invalidate)
    document.addEventListener('portfolio-stage-frame', updatePreview)
    document.addEventListener('click', invalidate)
    document.addEventListener('toggle', invalidate, true)
    document.addEventListener('mona-windup', spar)
    document.addEventListener('mona-swat', spar)

    function frame(now) {
      raf = requestAnimationFrame(frame)
      const dt = clamp((now - last) / 1000, .001, .05)
      last = now
      const opening = introRef.current
      if (opening) {
        cannabis = null
        if (edits) {
          edits.reset()
          edits = null
          pointer = null
          pool = []
        }
        if (opening.step < 3) {
          tasks = openingTasks(opening.selector)
        } else {
          if (!assemble) assemble = heroBuild(now)
          tasks = assemble(now)
        }
      } else {
        assemble = null
        if (!edits) {
          edits = pageEdits()
          dirty = true
        }
        // An iframe sends poses while it builds, even at a standstill.
        // Only remeasure the surrounding portfolio when its geometry changes.
        if (dirty || previewDirty) {
          tasks = []
          pool = []
          readPreviews(pool, tasks)
          if (dirty) {
            cannabis = document.getElementById('activism')?.getBoundingClientRect()
            const board = document.querySelector('[data-mona-board]')
            const bounds = board?.getBoundingClientRect()
            mosaic = bounds && bounds.top >= 0 && bounds.bottom <= innerHeight ?
              { board, bounds, canvas:board.querySelector('canvas'), start:mosaic?.start ?? now } : null
            pagePool = []
            pageTasks = []
            edits.read(pagePool, pageTasks)
          }
          pool.push(...pagePool)
          pageTasks.forEach((task,i) => { if (!tasks[i]) tasks[i] = task })
          dirty = previewDirty = false
        }
      }

      // Keep even an instant hash jump legible on a slow frame. Nearby edits
      // still use the full spring response to track the writing edge.
      const width = innerWidth, height = innerHeight
      const maxTravel = Math.hypot(width, height) * Math.min(.13, dt * 6)
      const used = new Set()
      let follow
      if (pointer && now < pointer.until && !opening) {
        const control = pointer.control
        if (control?.isConnected) {
          const box = control.getBoundingClientRect()
          if (box.bottom > 0 && box.top < innerHeight) {
            used.add(control)
            follow = { task: 'follow', x: box.right, y: box.bottom, box }
          }
        } else if (Number.isFinite(pointer.x)) {
          follow = { task: 'follow', x: pointer.x + 32, y: pointer.y + 22 }
        }
      }
      // A timed preview keeps its workers even when the visitor stops scrolling.
      const working = i => opening || tasks[i]?.task === 'preview' || now - lastScroll < 650 + i * 180
      const follower = follow && [2, 0, 1].find(i => !working(i) || !tasks[i])
      const mona = mosaic?.canvas.parentElement.hasAttribute('data-rendered') && mosaic.canvas.getBoundingClientRect()
      const turn = mona ? (now - mosaic.start) / 1000 : 0
      walkers.forEach((w, i) => {
        // Take turns getting curious. Only actual tip contact counts as a poke.
        const visit = mona && !working(i) && !follow && i === Math.floor(turn / 11) % walkers.length
        let job
        if (mona && w.brace?.until > now && !working(i)) {
          job = { task:'brace', x:mona.left + mona.width * (.5 + w.brace.direction * .31), y:mona.top + mona.height * .47 }
        } else if (mona && w.recoil?.until > now && !working(i)) {
          job = { task:'recoil', ...w.recoil }
        } else if (visit) {
          const { bounds } = mosaic
          const phase = turn % 11
          if (phase >= 4 && phase < 8.5) {
            const cx = mona.left + mona.width * .5
            if (!w.teasing) w.side = cx < bounds.left + bounds.width / 2 ? 1 : -1
            w.teasing = true
            const reach = .52 + .43 * Math.cos((phase - 4) * Math.PI * 2 / 1.5)
            job = { task:'mona', x:cx + w.side * mona.width * reach, y:mona.top + mona.height * .38 }
          } else {
            w.teasing = false
            job = {
              task:'mona',
              x: bounds.left + bounds.width * (.5 + .26 * Math.sin(turn / 2.4)),
              y: bounds.top + bounds.height * (.5 + .22 * Math.cos(turn / 1.35)),
            }
          }
        } else {
          w.teasing = false
          job = (working(i) ? tasks[i] : null) ?? (i === follower ? follow : inspect(w, i, pool, used, now))
        }
        const editing = job.task === 'build' || job.task === 'preview'
        const inCannabis = w.smoking
        const omegaBase = job.task === 'assemble' ? 58 : editing ? 34 : job.task === 'inspect' ? 10 : 16
        const omega = inCannabis ? omegaBase * 0.18 : omegaBase
        // Let the springs carry the wobble in and out. Keep editing tips precise.
        const wander = inCannabis && job.task === 'inspect'
        const beat = now / (340 + 47 * i) + i * 2.1
        const x = clamp(job.x - 4 + (wander ? 14 * Math.sin(beat) : 0), 3, width - 23)
        const y = clamp(job.y - 2 + (wander ? 8 * Math.sin(2 * beat) - 3 : 0), 3, height - 23)
        const [nextX, vx] = spring(w.x, w.vx, x, omega, dt)
        const [nextY, vy] = spring(w.y, w.vy, y, omega, dt)
        const dx = nextX - w.x, dy = nextY - w.y
        const travelCap = inCannabis ? maxTravel * 0.18 : maxTravel
        const scale = Math.min(1, travelCap / Math.max(1, Math.hypot(dx, dy)))
        w.x = clamp(w.x + dx * scale, 3, width - 23)
        w.y = clamp(w.y + dy * scale, 3, height - 23)
        w.vx = vx * scale
        w.vy = vy * scale
        // The full-width section can share the screen with Garage or Contact.
        const smoking = !!cannabis && w.y + 2 >= cannabis.top && w.y + 2 < cannabis.bottom
        if (smoking !== w.smoking) {
          w.smoking = smoking
          w.el.toggleAttribute('data-smoking', smoking)
        }
        if (smoking) {
          w.plume ??= smokePlume(w.el.querySelector('canvas'), i)
          w.plume(now, dt, w.vx)
        }
        if (job.task !== w.el.dataset.cursorTask) w.el.dataset.cursorTask = job.task
        w.el.style.transform = 'translate3d(' + w.x.toFixed(2) + 'px, ' + w.y.toFixed(2) + 'px, 0)'
        if (mona && !working(i) && job.task !== 'recoil') {
          const x = w.x + 4 - mosaic.bounds.left
          const y = w.y + 2 - mosaic.bounds.top
          const inside = x >= 0 && x <= mosaic.bounds.width && y >= 0 && y <= mosaic.bounds.height
          if (inside || w.inMosaic) {
            mosaic.board.dispatchEvent(new CustomEvent('mona-visit', { detail: { id:i, x, y, color: COLORS[i], lead:visit && !w.teasing } }))
          }
          w.inMosaic = inside
        }
        paintTool(w.tool, job.box)
      })
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      edits?.reset()
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', scroll)
      window.removeEventListener('pointermove', point)
      window.removeEventListener('pointerdown', point)
      window.removeEventListener('focusin', point)
      document.removeEventListener('portfolio-stage-ready', invalidate)
      document.removeEventListener('portfolio-stage-frame', updatePreview)
      document.removeEventListener('click', invalidate)
      document.removeEventListener('toggle', invalidate, true)
      document.removeEventListener('mona-windup', spar)
      document.removeEventListener('mona-swat', spar)
    }
  }, [])

  return <div className={s.cursors} ref={stageRef} data-card-cursors="" aria-hidden="true">
    {COLORS.map(color =>
      <div key={color} style={{ '--cursor-color': color }}>
        <i hidden />
        <span className={s.cursor} data-card-cursor="">
          <canvas className={s.smoke} width="96" height="128" />
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ARROW} /></svg>
        </span>
      </div>)}
  </div>
}
