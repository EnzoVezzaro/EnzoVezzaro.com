import { useEffect, useState } from 'react'
import LinkArrow from '../blocks/link-arrow'
import s from '../../styles/Metaverse.module.css'

const projects = [
  ['Aletheia Data', 'Dominican open data', 'https://aletheia-data.gitbook.io/aletheia'],
  ['Aletheia SDK', 'JavaScript toolkit', 'https://aletheia-sdk.netlify.app/'],
]
const samples = ['Nómina de Empleados, 2022-2026', 'Santo Domingo', 'Malecón', 'Mangú', 'Bachata']

function useFingerprint(text) {
  const [result, setResult] = useState({ digest: null, changed: null })
  useEffect(() => {
    let current = true
    async function calculate() {
      try {
        const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
        if (!current) return
        const digest = new Uint8Array(hash)
        setResult(previous => {
          if (!previous.digest) return { digest, changed: null }
          let changed = 0
          digest.forEach((byte, i) => {
            for (let diff = byte ^ previous.digest[i]; diff; diff >>= 1) changed += diff & 1
          })
          return { digest, changed }
        })
      } catch {
        if (current) setResult({ digest: false, changed: null })
      }
    }
    calculate()
    return () => { current = false }
  }, [text])
  return result
}

// Read each byte from high bit to low bit, two bytes per row on the glass.
function fingerprintPath(bytes) {
  let path = ''
  bytes?.forEach((byte, i) => {
    for (let bit = 0; bit < 8; bit++) {
      if (byte & (128 >> bit)) path += `M${17 + (i % 2 * 8 + bit) * 12} ${17 + Math.floor(i / 2) * 12}h9v9h-9Z`
    }
  })
  return path
}

function DataBlock({ digest }) {
  const [joined, setJoined] = useState(false)
  const bits = fingerprintPath(digest || null)
  return <button type="button" className={s.block} aria-pressed={joined}
    aria-label={joined ? 'Separate layers' : 'Stack layers'} onClick={() => setJoined(!joined)}>
    <svg viewBox="0 0 600 492" aria-hidden="true">
      <defs>
        <linearGradient id="glass-edge">
          <stop stopColor="#b9fff1"/><stop offset=".03" stopColor="#34847b"/>
          <stop offset=".32" stopColor="#0c423f"/><stop offset=".49" stopColor="#41bda8"/>
          <stop offset=".5" stopColor="#d9fff6"/><stop offset=".52" stopColor="#18766c"/>
          <stop offset=".75" stopColor="#0c3434"/><stop offset=".97" stopColor="#11645b"/>
          <stop offset="1" stopColor="#93ffdb"/>
        </linearGradient>
        <linearGradient id="glass-face" x2="1" y2="1">
          <stop stopColor="#a9fff2" stopOpacity=".65"/><stop offset=".36" stopColor="#1c645a" stopOpacity=".65"/>
          <stop offset=".73" stopColor="#042226" stopOpacity=".92"/><stop offset="1" stopColor="#81ffe2" stopOpacity=".65"/>
        </linearGradient>
        <linearGradient id="glass-pixels" x2="1" y2="1">
          <stop stopColor="#fff"/><stop offset=".5" stopColor="#99ffe0"/><stop offset="1" stopColor="#23e4aa"/>
        </linearGradient>
        <pattern id="glass-grid" width="12" height="12" patternUnits="userSpaceOnUse" x="16" y="16">
          <rect width="11" height="11" stroke="#acfff1" strokeOpacity=".25" fill="#031e22" fillOpacity=".45"/>
        </pattern>
        <filter id="glass-light" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5"/>
        </filter>
      </defs>
      <g fill="none" stroke="#83ffe2" strokeOpacity=".36">
        <ellipse cx="300" cy="327" rx="288" ry="141" strokeDasharray="2 6"/>
        <ellipse cx="300" cy="327" rx="266" ry="130"/>
        <path d="M80 108v220m440-220v220M300 40v422" strokeDasharray="3 6"/>
      </g>
      {[2, 1, 0].map(level => <g key={level} className={s.slab}
        style={{ '--lift': (40 + level * 89) + 'px', '--stack': (128 + level * 26) + 'px' }}>
        <g>
          <path d="M80 110v19q0 5 8 9l202 101q10 5 20 0l202-101q8-4 8-9v-19" fill="url(#glass-edge)" stroke="#91ffe0" strokeWidth=".9"/>
          <path d="M80 121q0 5 8 9l202 101q10 5 20 0l202-101q8-4 8-9" stroke="#8bffdf" strokeOpacity=".6" fill="none"/>
          <g transform="matrix(1 .5 -1 .5 300 -4)">
            <rect width="228" height="228" rx="14" stroke="#bcfff5" strokeWidth="1.8" fill="url(#glass-face)"/>
            <rect x="7" y="7" width="214" height="214" rx="10" stroke="#aaffef" fill="none" opacity=".7"/>
            <rect x="16" y="16" width="192" height="192" fill="url(#glass-grid)"/>
          </g>
        </g>
        <g transform="matrix(1 .5 -1 .5 300 -4)">
          <path d={bits} fill="#30ffd0" filter="url(#glass-light)"/>
          <path d={bits} fill="url(#glass-pixels)" opacity={level ? .48 : 1}/>
        </g>
      </g>)}
    </svg>
    <span>{joined ? '＋ Separate layers' : '− Stack layers'}</span>
  </button>
}

export default function Metaverse() {
  const [text, setText] = useState(samples[0])
  const { digest, changed } = useFingerprint(text)
  const hex = digest && Array.from(digest, b => b.toString(16).padStart(2, '0')).join('')
  return <section id="metaverse" tabIndex={-1} className={s.section} aria-labelledby="metaverse-title">
    <div className={s.inner}>
      <div className={s.story} data-logo-exclusion="">
        <div className={s.label}>05 &nbsp; / &nbsp; My Web3 chapter</div>
        <h2 id="metaverse-title">Who controls<br/>your data<span>?</span></h2>
        <p>Privacy drew me to Web3. I want to decide who gets a copy of my personal data. With public records, I worry about the opposite. If an agency takes last year’s payroll offline, who still has a copy?</p>
        <p>I helped build <strong>Aletheia Data</strong> so people could still check the original. With support from a <a href="https://github.com/filecoin-project/devgrants/issues/394#issuecomment-985375282" target="_blank" rel="noreferrer">Filecoin grant</a>, we ran the project for two years and used decentralized storage to preserve thousands of public records from the Dominican government.</p>
      </div>
      <div className={s.lab} data-logo-exclusion="">
        {digest === false ? <p>Open this page over HTTPS to try the fingerprint.</p> : <>
          <label htmlFor="hash-input">Change one letter to see a new fingerprint.</label>
          <div className={s.field}>
            <input id="hash-input" type="text" spellCheck="false" autoComplete="off" value={text}
              onChange={event => setText(event.target.value)} maxLength={128}/>
            <button type="button" onClick={() => setText(samples[(samples.indexOf(text) + 1) % samples.length])}>
              <span aria-hidden="true">↻</span> Try another
            </button>
          </div>
          <div className={s.hash}><b>SHA-256</b><code>{hex}</code></div>
          <output htmlFor="hash-input">{changed == null ? '256 bits. Each lit square is a 1.' : changed + ' of 256 bits changed since the last edit.'}</output>
        </>}
      </div>
      <DataBlock digest={digest}/>
      <div className={s.links}>
        {projects.map(([name, detail, href]) => <a key={name} href={href} target="_blank" rel="noreferrer">
          <div>{name}<span>{detail}</span></div><LinkArrow/>
        </a>)}
      </div>
    </div>
  </section>
}
