import { useState } from 'react'
import s from '../../styles/HstackFeature.module.css'

const repository = 'https://github.com/EnzoVezzaro/hstack'
const example = [
  ['Reproduce', 'Find the failure first.', 'Open the signup page at 390px. Tap the button and capture what actually happens before changing any code.'],
  ['Repair', 'Change the smallest thing that fixes it.', 'Work in the named project. Fix the signup path, then check that desktop still behaves the same way.'],
  ['Verify', 'Show the fix working in a browser.', 'Repeat the original tap on mobile. Keep the failure, the fix, and the evidence together for review. No automatic merge.'],
]

export default function HstackFeature() {
  const [active, setActive] = useState(0)
  const [, title, description] = example[active]
  return <section id="hstack" className={s.feature} aria-labelledby="hstack-title">
    <header className={s.rail}>
      <span><i aria-hidden="true" /> Featured project</span>
      <span>Open source / v6</span>
    </header>
    <div className={s.grid}>
      <div className={s.copy} data-feature-copy="">
        <h2 id="hstack-title">HSTACK<span>.</span></h2>
        <p>I got tired of babysitting terminals. So I wrote down how I want my coding agents to work: find the right project, fix the real problem, and show me the result before anything ships.</p>
        <p className={s.meta}>65 reusable Agent Skills <span>/</span> MIT license</p>
        <a className={s.repo} href={repository} target="_blank" rel="noreferrer">See HSTACK on GitHub <span aria-hidden="true">↗</span></a>
      </div>
      <div className={s.example} data-feature-console="">
        <header><span>Example workflow</span><span>Mobile signup</span></header>
        <p className={s.command}><span aria-hidden="true">›</span> <code>/hstack my-app</code></p>
        <p className={s.request}>“The signup button does nothing on mobile. Fix it and show me it works.”</p>
        <div className={s.steps} role="group" aria-label="Example workflow steps">
          {example.map(([label], i) => <button type="button" aria-pressed={active === i} onClick={() => setActive(i)} key={label}>
            <span aria-hidden="true">0{i + 1}</span> {label}
          </button>)}
        </div>
        <div className={s.detail} aria-live="polite">
          <strong>{title}</strong>
          <p>{description}</p>
        </div>
      </div>
    </div>
  </section>
}
