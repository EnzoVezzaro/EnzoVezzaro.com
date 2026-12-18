import { useId, useRef, useState } from 'react'
import s from '../../styles/BotanicalLeaf.module.css'

// Each leaflet starts at the same joint. Angles are clockwise from vertical.
const blades = [
  { angle: -55, length: 84, width: 14, bend: -9 },
  { angle: 134, length: 78, width: 13, bend: 7 },
  { angle: -10, length: 128, width: 21, bend: -10 },
  { angle: 105, length: 133, width: 22, bend: 9 },
  { angle: 25, length: 166, width: 25, bend: -6 },
  { angle: 80, length: 191, width: 26, bend: 8 },
  { angle: 53, length: 216, width: 29, bend: 5 },
]
const seasons = [
  { name: 'forest green', perch: 6, spread: 0 },
  { name: 'golden', perch: 2, spread: 6 },
  { name: 'burgundy', perch: 5, spread: -5 },
]

function drawBlade({ length, width, bend }) {
  const count = Math.round(length / 11)
  const mid = t => bend * 4 * t * (1 - t)
  const edge = t => width * Math.sin(Math.PI * t ** .81) ** .84 * (1 - .17 * t)
  const point = (t, dx = 0) => (mid(t) + dx).toFixed(2) + ' ' + (-length * t).toFixed(2)
  let veins = ''
  const halves = [-1, 1].map(side => {
    let outline = 'M0 0'
    for (let i = 1; i < count; i++) {
      const t = i / count
      const tooth = point(t, side * edge(t))
      const notch = point(t - .18 / count, side * edge(t) * .79)
      outline += ' L' + tooth + ' ' + notch
      veins += 'M' + point(t * .79) + ' Q' + point(t * .88, side * edge(t) * .65) + ' ' + tooth
    }
    return outline + ' L0 -' + length + ' Q' + (2 * bend) + ' ' + (-length / 2) + ' 0 0Z'
  })
  return { halves, veins, spine: 'M0 0 Q' + (2 * bend) + ' ' + (-length / 2) + ' 0 -' + length }
}

const shapes = blades.map(drawBlade)
const angleFor = (blade, spread) => blade.angle + (blade.angle - 53) * spread / 100
const clamp = n => Math.max(-1, Math.min(1, n))

function Ladybug({ season }) {
  const { perch, spread } = seasons[season]
  const leaf = blades[perch]
  const angle = angleFor(leaf, spread) * Math.PI / 180
  const x = leaf.length * .63 * Math.sin(angle) + leaf.bend * Math.cos(angle)
  const y = -leaf.length * .63 * Math.cos(angle) + leaf.bend * Math.sin(angle)
  return <g className={s.perch} style={{ transform: 'translate(' + x + 'px,' + y + 'px)' }}>
    <g key={season} className={s.hop}>
      <g transform={'rotate(' + (leaf.angle - 24) + ')'} className={s.bug}>
        <ellipse cy="5" rx="15" ry="17" fill="#0e180e" opacity=".3"/>
        <path d="M-9 -6l-6 -5m6 11h-8m8 6l-6 5M9 -6l6 -5M9 0h8M9 6l6 5M-3 -12l-4 -8M3 -12l4 -8" stroke="#221c13" strokeWidth="2" strokeLinecap="round"/>
        <ellipse cy="-11" rx="8" ry="7" fill="#171713"/>
        <ellipse rx="13" ry="15" fill="#171713"/>
        {[-1, 1].map(side => <g key={side} transform={'scale(' + side + ' 1)'}>
          <g className={s.wing}>
            <path d="M.6 -11C18 -14 19 14 .6 15Z" fill="#ff4926" stroke="#361910" strokeWidth=".9"/>
            <path d="M2 -10Q12 -10 12 2Q9 -4 2 -5Z" fill="#ff9c56"/>
            <circle cx="5" cy="-6" r="2.4"/><circle cx="9" cy="1" r="2.6"/><circle cx="4.6" cy="8" r="2.2"/>
            <ellipse cx="4" cy="-9" rx="2" ry="1" fill="#fff6d9"/>
          </g>
        </g>)}
      </g>
    </g>
  </g>
}

export default function BotanicalLeaf() {
  const id = useId().replace(/:/g, '')
  const [turn, setTurn] = useState(0)
  const season = turn % seasons.length
  const drag = useRef(null)
  const { name, spread } = seasons[season]

  function bend(event) {
    if (!event.isPrimary || (event.pointerType === 'touch' && !drag.current)) return
    const node = event.currentTarget
    const box = node.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - .5
    const y = (event.clientY - box.top) / box.height - .5
    node.style.setProperty('--tilt', clamp(x + y) * (drag.current ? 12 : 8) + 'deg')
    node.style.setProperty('--stretch', 1 - clamp(y * 2) * .09)
    node.style.setProperty('--fan', clamp(x - y) * 5 + 'deg')
    if (drag.current && Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y) > 7) {
      drag.current.moved = true
    }
  }

  function release(event) {
    if (!event.isPrimary) return
    if (event.type === 'pointercancel') drag.current = null
    event.currentTarget.style.removeProperty('--tilt')
    event.currentTarget.style.removeProperty('--stretch')
    event.currentTarget.style.removeProperty('--fan')
  }

  return <button type="button" className={s.plant} data-season={season} data-unframed=""
    data-played={turn > 0 || undefined}
    aria-label={'Change leaf color and move the ladybug. Current color: ' + name}
    title="Move the leaf or tap to change its color"
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0) return
      drag.current = { x: event.clientX, y: event.clientY }
      event.currentTarget.setPointerCapture(event.pointerId)
      bend(event)
    }}
    onPointerMove={bend} onPointerLeave={release} onPointerCancel={release}
    onPointerUp={release}
    onClick={event => {
      if (!event.detail || !drag.current?.moved) setTurn(value => value + 1)
      drag.current = null
    }}>
    <svg viewBox="0 0 360 240" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop className={s.base} offset="0"/><stop className={s.middle} offset=".53"/><stop className={s.tip} offset="1"/>
        </linearGradient>
      </defs>
      <g className={s.stem}>
        <path d="M43 239Q80 188 133 162" fill="none" stroke="#71412e" strokeWidth="6"/>
        <path d="M42 238Q78 188 133 162" fill="none" stroke="#bec264" strokeWidth="2"/>
        <g transform="translate(133 162)">
          {blades.map((blade, i) => <g key={blade.angle} className={s.blade}
            style={{ transform: 'rotate(' + angleFor(blade, spread) + 'deg)' }}>
            <g key={season} className={s.open} style={{ '--flex': (blade.angle - 53) / 100, animationDelay: i * 23 + 'ms' }}>
              <path d={shapes[i].halves.join('')} fill={'url(#' + id + ')'}/>
              <path d={shapes[i].halves[1]} fill="#0c2019" opacity=".26"/>
              <path d={shapes[i].veins} fill="none" stroke="#fff3ae" strokeWidth=".85" opacity=".43"/>
              <path d={shapes[i].spine} fill="none" stroke="#eee8a6" strokeWidth="1.6" opacity=".76"/>
            </g>
          </g>)}
          <Ladybug season={season}/>
        </g>
      </g>
    </svg>
  </button>
}
