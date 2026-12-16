import { useState } from 'react'
import s from '../../styles/HstackFeature.module.css'

const repository = 'https://github.com/EnzoVezzaro/hstack'
const fix = 'https://github.com/EnzoVezzaro/EnzoVezzaro.com/commit/02ea8fe6f60566ea2503c924cc89579509a6533b'
const chunk = 'GET /_next/static/chunks/pages/index-2caba82a….js'

// A real defect from this site's own preview, retold as the loop HSTACK asks for.
// Every line below was observed on the two Netlify deploys; nothing is simulated.
const stations = [
  ['Reproduce', 'See it fail before touching code.', 'The preview deployed green, but “Run the 2027 rebuild” did nothing.',
    ['deploy 6b216c58      ready', 'click  “Run the 2027 rebuild”', '       → nothing happens', 'error  Unexpected token \'<\''],
    'A green build was not the same as a working page.'],
  ['Isolate', 'Find the one thing that is wrong.', 'The page’s JavaScript came back as the homepage’s HTML.',
    [chunk, '200  content-type: text/html', '<!DOCTYPE html><html lang="en">…'],
    'A catch-all rewrite answered every path, script files included, with the homepage.'],
  ['Repair', 'Change the smallest thing.', 'Remove the rewrite: one file, nothing else.',
    ['netlify.toml', '- [[redirects]]', '-   from = "/*"', '-   to = "/"', '-   status = 200', '+ # Let the Next.js runtime route pages,', '+ # API endpoints and framework assets.'],
    'Commit 02ea8fe. The rest of the site was left alone.'],
  ['Verify', 'Show it working where it failed.', 'Same file, same click, on the new deploy.',
    ['deploy 6b216d16      ready', chunk, '200  content-type: application/javascript', 'click  “Run the 2027 rebuild”', '       → the rebuild starts'],
    'Checked in a browser on the hosted preview, not only in the build log.'],
]

const stepColors = ['#7cc4fa', '#a7f396', '#ffc44a', '#6ee7b7']

export default function HstackFeature() {
  const [active, setActive] = useState(0)
  const [label, title, , evidence, note] = stations[active]
  const accent = stepColors[active]
  return <section id="hstack" tabIndex={-1} className={s.feature} aria-labelledby="hstack-title">
    <header className={s.rail}>
      <span><i aria-hidden="true" /> Featured project</span>
      <span>How I work with agents</span>
    </header>
    <div className={s.grid}>
      <div className={s.copy} data-feature-copy="">
        <h2 id="hstack-title">HSTACK<span>.</span></h2>
        <p>I got tired of babysitting terminals. So I wrote down how I want my coding agents to work: reproduce the real problem, change the smallest thing, and show me evidence before anything ships.</p>
        <p>Nothing gets merged, deployed, or deleted until I say yes.</p>
        <p className={s.meta}>65 Agent Skills <span>/</span> MIT license <span>/</span> v6</p>
        <a className={s.repo} href={repository} target="_blank" rel="noreferrer">See HSTACK on GitHub <span aria-hidden="true">↗</span></a>
        <span className={s.dock} data-logo-dock="" aria-hidden="true" />
      </div>
      <figure className={s.case} data-feature-console="" aria-labelledby="hstack-case-title" style={{ '--hstack-accent': accent }}>
        <div className={s.bannerWrap}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Preserve exact HSTACK README banner artwork. */}
          <img src="/img/night-build/h-stack-banner.png" width="1500" height="500" alt="HSTACK camo block H with code, notes, brain, and game panels connected by gold nodes" />
        </div>
        <header><span>Illustrative walkthrough</span><span>A real fix from this site</span></header>
        <h3 id="hstack-case-title">The button that did nothing</h3>
        <p className={s.request}>This portfolio’s own preview had this bug. Here is its fix, retold as the loop HSTACK is written to ask for.</p>
        <div className={s.walk}>
          <ol className={s.stations} aria-label="Walkthrough steps">
            {stations.map(([name, , summary], i) => <li key={name} data-current={active === i} style={{ '--step-color': stepColors[i] }}>
              <button type="button" aria-pressed={active === i} onClick={() => setActive(i)}>
                <b aria-hidden="true">0{i + 1}</b> {name}
              </button>
              <p>{summary}</p>
            </li>)}
          </ol>
          <div className={s.evidence} aria-live="polite" aria-atomic="true">
            <small><span className={s.sr}>{label}: </span>Evidence</small>
            <strong>{title}</strong>
            <pre><code>{evidence.join('\n')}</code></pre>
            <p>{note}</p>
          </div>
        </div>
        <figcaption>
          Illustrative: this retells <a href={fix} target="_blank" rel="noreferrer">commit 02ea8fe</a> as an example of the loop. It is not a recorded HSTACK run, and nothing on this page calls an AI model.
        </figcaption>
      </figure>
    </div>
    <a className={s.onward} href="#work">Next: what I’ve been building <span aria-hidden="true">↓</span></a>
  </section>
}
