import { useEffect, useRef, useState } from 'react'
import s from '../../styles/Portfolio2027.module.css'

const tau = Math.PI * 2
const { sin, cos } = Math
const studies = ['Trefoil', 'Figure eight', 'Cinquefoil']

// Slice a parametric knot perpendicular to its tangent. Drawing the discs
// back to front lets the wire edges occlude each other without a WebGL context.
function surface(kind) {
  const turns = [3, 4, 5][kind]
  function point(t) {
    const radius = 1.52 + .66 * cos(turns * t)
    const x = radius * cos(2 * t)
    const y = radius * sin(2 * t)
    const z = .96 * sin((kind === 1 ? 3 : turns) * t)
    const a = .56 + kind * .35
    const tilt = y * cos(a) + z * sin(a)
    return [x * .86 + tilt * .51, tilt * .86 - x * .51, z * cos(a) - y * sin(a)]
  }

  const slices = []
  const count = 520 + kind * 80
  for (let i = 0; i < count; i++) {
    const t = i / count * tau
    const [x, y, z] = point(t)
    const [dx, dy, dz] = point(t + .001)
    const angle = Math.atan2(dy - y, dx - x)
    const slope = (dz - z) / Math.hypot(dx - x, dy - y, dz - z)
    const radius = .45 + .18 * cos(turns * t + 1.7)
    slices.push({ x, y, z, angle, slope, radius, t })
  }
  return slices.sort((a, b) => a.z - b.z)
}

function draw(canvas, kind) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const size = canvas.width
  ctx.clearRect(0, 0, size, size)
  ctx.save()
  ctx.translate(size / 2, size / 2)
  ctx.scale(size / 5.9, size / 5.9)
  for (const { x, y, z, angle, slope, radius, t } of surface(kind)) {
    const light = Math.min(1, Math.max(.1, .59 + z * .26 + .23 * sin(4 * t)))
    const gradient = ctx.createLinearGradient(x - radius * .7, y - radius * .7, x + radius * .7, y + radius * .7)
    gradient.addColorStop(0, '#ddffff')
    gradient.addColorStop(.35, '#63eaff')
    gradient.addColorStop(.64, '#118ba9')
    gradient.addColorStop(1, '#93ffff')
    ctx.beginPath()
    ctx.ellipse(x, y, radius * Math.max(.018, Math.abs(slope)), radius, angle, 0, tau)
    ctx.globalAlpha = .72
    ctx.fillStyle = '#041419'
    ctx.fill()
    ctx.lineWidth = .012
    ctx.globalAlpha = light
    ctx.strokeStyle = gradient
    ctx.stroke()
  }
  ctx.restore()
}

export default function Sculpture({ step }) {
  const root = useRef(null)
  const canvas = useRef(null)
  const [kind, setKind] = useState(0)
  const built = step >= 6
  const depth = step >= 7

  useEffect(() => {
    if (built) draw(canvas.current, kind)
  }, [built, kind])

  useEffect(() => {
    if (!depth) return
    const node = root.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let visible = false
    function update() {
      frame = 0
      const distance = reduced.matches ? 0 : Math.min(window.scrollY, window.innerHeight)
      node.style.setProperty('--back-shift', distance * .23 + 'px')
      node.style.setProperty('--core-shift', distance * .1 + 'px')
      node.style.setProperty('--turn', distance * .038 + 'deg')
      node.style.setProperty('--front-shift', distance * -.09 + 'px')
    }
    function queue() {
      if (!frame && visible) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      queue()
    })
    observer.observe(node)
    window.addEventListener('scroll', queue, { passive: true })
    reduced.addEventListener('change', update)
    update()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', queue)
      reduced.removeEventListener('change', update)
      cancelAnimationFrame(frame)
    }
  }, [depth])

  return <div id="plate" className={s.study} ref={root}>
    {depth && <svg className={s.orbit} viewBox="0 0 600 600" fill="none" aria-hidden="true">
      <circle cx="300" cy="300" r="260" stroke="currentColor" strokeDasharray="1 6" />
      <circle cx="300" cy="300" r="275" stroke="currentColor" strokeWidth=".55" />
      {Array.from({ length: 60 }, (_, i) =>
        <path key={i} d={i % 5 ? 'M300 27v4' : 'M300 25v12'} transform={'rotate(' + i * 6 + ' 300 300)'} stroke="currentColor" />)}
    </svg>}
    {built && <canvas key={kind} ref={canvas} width="1400" height="1400" aria-hidden="true" />}
    {depth && <svg className={s.arc} viewBox="0 0 600 600" fill="none" aria-hidden="true">
      <path d="M36 418Q7 462 60 467C170 488 505 270 568 171Q601 111 505 138" stroke="currentColor" opacity=".46" strokeWidth=".85" />
      <circle cx="129" cy="460" r="5" fill="currentColor" />
      <circle cx="129" cy="460" r="10" stroke="currentColor" opacity=".55" />
      <path d="M529 123v17m-8.5-8.5h17" stroke="currentColor" strokeWidth="2" />
    </svg>}
    {depth && <button className={s.next} onClick={() => setKind(i => (i + 1) % studies.length)}
      aria-label={'Change sculpture. Currently ' + studies[kind]}>
      <span aria-live="polite">0{kind + 1} / {studies[kind]}</span> <b aria-hidden="true">↻</b>
    </button>}
  </div>
}
