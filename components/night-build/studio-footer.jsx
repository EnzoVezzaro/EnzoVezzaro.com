import { useEffect, useRef, useState } from 'react'
import s from '../../styles/StudioFooter.module.css'

const roles = [
  { name: 'FRAME', ink: '#a5ffdb', from: [.93, .09], anchor: [.13, .07], to: [.32, .91], order: 0 },
  { name: 'TYPE', ink: '#e4f2f1', from: [.12, .14], anchor: [.71, .18], to: [.51, .08], order: 1 },
  { name: 'IMAGE', ink: '#a8d8ed', from: [.50, .80], anchor: [.67, .45], to: [.95, .19], order: 2 },
  { name: 'LINK', ink: '#ead6a9', from: [.23, .90], anchor: [.82, .66], to: [.11, .30], order: 3 },
]

function CursorCrew({ scope }) {
  const crew = useRef(null)

  useEffect(() => {
    const stage = scope.current
    const layer = crew.current
    const items = [...layer.children]
    const targets = roles.map(role => stage.querySelector('[data-studio-target="' + role.name + '"]'))
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)')
    let frame = 0

    const layout = () => {
      frame = 0
      const zone = stage.getBoundingClientRect()
      const bounds = targets.map(node => node.getBoundingClientRect())
      items.forEach((item, index) => {
        const { from, anchor, to } = roles[index]
        const rect = bounds[index]
        const l = rect.left - zone.left
        const t = rect.top - zone.top
        const x = Math.max(9, Math.min(zone.width - 72, l + rect.width * anchor[0]))
        const y = Math.max(10, Math.min(zone.height - 42, t + rect.height * anchor[1]))
        const position = (name, value) => item.style.setProperty('--' + name, value + 'px')
        position('from-x', zone.width * from[0])
        position('from-y', zone.height * from[1])
        position('x', x)
        position('y', y)
        position('to-x', zone.width * to[0])
        position('to-y', zone.height * to[1])
        const mx = Math.max(1, l - 6)
        const my = Math.max(1, t - 5)
        position('bound-x', mx)
        position('bound-y', my)
        position('bound-w', Math.min(zone.width - 1, l + rect.width + 6) - mx)
        position('bound-h', Math.min(zone.height - 1, t + rect.height + 5) - my)
      })
      layer.toggleAttribute('data-ready', true)
    }
    const queue = () => {
      if (motion.matches && !frame) frame = requestAnimationFrame(layout)
    }
    const sizing = new ResizeObserver(queue)
    sizing.observe(stage)
    targets.forEach(node => sizing.observe(node))
    const visibility = new IntersectionObserver(([entry]) => {
      stage.toggleAttribute('data-visible', entry.isIntersecting)
      if (entry.isIntersecting) queue()
    }, { threshold: .1 })
    visibility.observe(stage)
    motion.addEventListener('change', queue)
    queue()
    return () => {
      visibility.disconnect()
      sizing.disconnect()
      motion.removeEventListener('change', queue)
      cancelAnimationFrame(frame)
    }
  }, [scope])

  return <div ref={crew} className={s.crew} aria-hidden="true">
    {roles.map(({ name, ink, order }) =>
      <div key={name} className={s.route} style={{ '--ink': ink, '--delay': (order * 2.1) + 's' }}>
        <div className={s.selection} />
        <div className={s.cursor} data-studio-cursor={name}>
          <svg viewBox="0 0 20 23" width="19" height="22" fill="currentColor">
            <path d="M1.75 2.25 17 13l-7.1.75L7 20Z" stroke="#081218" strokeWidth="1.3" strokeLinejoin="round" />
          </svg>
          <span>{name}</span>
        </div>
      </div>)}
  </div>
}

function Portal() {
  return <svg className={s.portal} viewBox="0 0 620 526" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="studio-door-plane" x1="134" y1="99" x2="486" y2="467" gradientUnits="userSpaceOnUse">
        <stop stopColor="#193335" /><stop offset=".48" stopColor="#0c1b24" /><stop offset="1" stopColor="#142128" />
      </linearGradient>
      <linearGradient id="studio-door-metal" x1="357" y1="59" x2="197" y2="437" gradientUnits="userSpaceOnUse">
        <stop stopColor="#bdcfca" /><stop offset=".48" stopColor="#638082" /><stop offset="1" stopColor="#233640" />
      </linearGradient>
      <linearGradient id="studio-door-mint" x1="230" y1="474" x2="362" y2="85" gradientUnits="userSpaceOnUse">
        <stop stopColor="#426b64" /><stop offset=".6" stopColor="#a5ffdb" stopOpacity=".76" /><stop offset="1" stopColor="#e0fff4" />
      </linearGradient>
      <radialGradient id="studio-door-air" cx="0" cy="0" r="1" gradientTransform="matrix(227 0 0 199 346 285)" gradientUnits="userSpaceOnUse">
        <stop stopColor="#69e8ba" stopOpacity=".26" /><stop offset="1" stopColor="#65e5c2" stopOpacity="0" />
      </radialGradient>
      <pattern id="studio-door-grid" width="28" height="28" patternUnits="userSpaceOnUse">
        <path d="M28 0H0v28" stroke="#e2fff8" strokeOpacity=".06" />
      </pattern>
      <clipPath id="studio-door-opening"><path d="M199 162 412 104v292l-213 54Z" /></clipPath>
    </defs>
    <path d="M49 29h522v470H49Z" fill="url(#studio-door-grid)" />
    <path d="M49 79V29h45m432 0h45v50m0 375v45h-45m-432 0H49v-45" stroke="#586d74" />
    <path d="M49 262h522M310 29v470" stroke="#4c696f" strokeOpacity=".48" strokeDasharray="2 8" />
    <g className={s.glow}><ellipse cx="348" cy="285" rx="253" ry="220" fill="url(#studio-door-air)" /></g>
    <g stroke="#465e65" strokeOpacity=".61">
      <path d="M65 438 422 343 563 393 207 493ZM93 447l358-95m-329 106 358-95m-326 106 355-95m-325 107 355-95M114 425l142 53m-92-67 143 54m-92-67 142 53m-91-67 142 53m-91-67 142 54m-89-67 140 52" />
      <path d="M177 136 434 67 506 92v303l-72-9-257 69Z" strokeDasharray="3 5" />
      <path d="M108 425V152l69-18m257 252 76 24v-313" />
    </g>
    <path d="M181 147 424 81l61 21-241 66Z" fill="#15262c" stroke="url(#studio-door-metal)" />
    <path d="M424 81l61 21v303l-61-19Z" fill="#0e1b24" stroke="url(#studio-door-metal)" />
    <path d="M181 147 424 81v305l-243 65Z" fill="url(#studio-door-plane)" stroke="url(#studio-door-metal)" />
    <path d="M195 160 412 101v295l-217 57Z" fill="#09131b" stroke="url(#studio-door-metal)" />
    <g clipPath="url(#studio-door-opening)" className={s.depth}>
      <path d="M193 321 351 279l126 49v93l-263 66Z" fill="#122730" />
      <path d="M199 360l213-58m-213 93 213-56m-213 91 213-55m-179 42 125-143m-87 142 110-126m-57 108 81-88" stroke="#456c6b" strokeOpacity=".58"/>
      <path d="M199 162l61 19 211-58m-211 58v246m-61 23 61-23 211-57" stroke="#4c7575" />
      <path d="M252 183 410 140v228l-158 43Z" fill="#153137" fillOpacity=".39" stroke="#698b87" />
      <path d="M278 205 403 171v176l-125 33ZM300 223l94-25v132l-94 25Zm20 12 62-17v100l-62 17Z" stroke="#84baa9" strokeOpacity=".66" />
      <path d="M327 243 376 230v76l-49 14Z" fill="#84baa9" fillOpacity=".17" stroke="#a5ffdb" />
      <path d="M342 262 364 256v31l-22 6Z" fill="#a5ffdb" fillOpacity=".2" />
    </g>
    <path data-studio-target="IMAGE" className={s.trace} d="M199 450V162l213-58v292l-213 54Zm0 0 53-39m160-15 73 9" stroke="url(#studio-door-mint)" strokeWidth="1.8" />
    <path d="M163 146h34m-17-17v34m226-74h36m-18-18v36m-233 344h16m-8-8v16m279-55h16m-8-8v16" stroke="#b8d4c8" strokeOpacity=".62" />
    <path d="M78 114h54l48 32M465 244h43l33-35m-353 242-49 13H79" stroke="#789391" strokeOpacity=".7" />
    <g fill="#acc4bd" fontFamily="monospace" fontSize="10" letterSpacing="1.2">
      <text x="77" y="105">01 / FRAME</text><text x="466" y="198">DOOR AXIS</text>
      <text x="77" y="481">FLOOR / 00</text><text x="429" y="480">N / 40.71°</text>
    </g>
  </svg>
}

export default function StudioFooter() {
  const scope = useRef(null)
  const [light, setLight] = useState(false)
  const [paused, setPaused] = useState(false)

  return <footer id="contact" className={s.footer} aria-labelledby="studio-contact-title">
    <div className={s.shell}>
      <div className={s.registration}>
        <p><span aria-hidden="true">✳</span> VEZZARO / STUDIO 27</p>
        <p>NEW YORK CITY</p>
      </div>
      <div className={s.stage} ref={scope} data-paused={paused} data-lit={light}>
        <div className={s.copy}>
          <p className={s.kicker}>03 / CONTACT</p>
          <h2 id="studio-contact-title" data-studio-target="TYPE"><b>Let’s make</b><br />it real<span>.</span></h2>
          <p className={s.line}>I’m in New York. Tell me what you’re building.</p>
          <a className={s.email} data-studio-target="LINK" href="mailto:enzo-vezzaro@live.it">Email Enzo <span aria-hidden="true">↗</span></a>
        </div>
        <div className={s.art} data-studio-target="FRAME">
          <div className={s.figure}><Portal /></div>
          <div className={s.instrument}>
            <p aria-hidden="true"><span>27.03 / THE WORKSHOP</span><span>PERSPECTIVE STUDY</span></p>
            <button type="button" className={s.light} onClick={() => setLight(value => !value)} aria-pressed={light}>
              <span className={s.indicator} aria-hidden="true" /> Studio light
            </button>
          </div>
        </div>
        <CursorCrew scope={scope} />
      </div>
      <div className={s.rail}>
        <nav aria-label="Contact links">
          <a href="https://github.com/EnzoVezzaro">GitHub <span aria-hidden="true">↗</span></a>
          <a href="https://www.linkedin.com/in/enzo-vezzaro/">LinkedIn <span aria-hidden="true">↗</span></a>
          <a href="/llms.txt">Agent notes <span aria-hidden="true">↗</span></a>
        </nav>
        <button className={s.pause} type="button" onClick={() => setPaused(value => !value)}>
          <span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span> {paused ? 'Resume cursor animation' : 'Pause cursor animation'}
        </button>
      </div>
    </div>
  </footer>
}
