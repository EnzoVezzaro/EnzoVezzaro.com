import LinkArrow from '../blocks/link-arrow'
import { useState } from 'react'
import s from '../../styles/HstackFeature.module.css'

import { hstack } from '../../content/selected-work'

const repository = hstack.url
const install = 'npx skills add EnzoVezzaro/hstack'

export default function HstackFeature() {
  const [copyLabel, setCopyLabel] = useState('Copy command')
  async function copyInstall() {
    try {
      await navigator.clipboard.writeText(install)
      setCopyLabel('Copied')
    } catch {
      setCopyLabel('Select the command to copy')
    }
  }

  return <section id="hstack" tabIndex={-1} className={s.feature} aria-labelledby="hstack-title">
    <div className={s.cover}>
      <div className={s.copy} data-feature-copy="">
        <small>Open source &nbsp; / &nbsp; MIT license</small>
        <h2 id="hstack-title">HSTACK<span>.</span></h2>
        <p>Every time I switched projects, I found myself explaining the same development workflow to my coding agents. I started keeping those instructions in reusable Markdown files. Over time, they became HSTACK.</p>
        <a href={repository} target="_blank" rel="noreferrer">See HSTACK on GitHub<LinkArrow /></a>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- Original HSTACK artwork. */}
      <img className={s.art} decoding="async" src="/img/night-build/h-stack-banner.webp"
        srcSet="/img/night-build/h-stack-banner-small.webp 1086w, /img/night-build/h-stack-banner.webp 2172w"
        sizes="(max-width: 700px) clamp(438px, 135vw, 720px), 2172px" width="1500" height="500" alt="" />
      <span className={s.dock} data-logo-dock="" aria-hidden="true" />
    </div>
    <div className={s.guide}>
      <div>
        <h3>How it works</h3>
        <p>I give HSTACK a project name and a task. It locates the repository and assigns the work to the appropriate agents.</p>
        <p>Free models handle most of the implementation. I use paid models for planning and review, and I decide what gets merged and deployed.</p>
      </div>
      <div>
        <h3>Make it yours</h3>
        <p>HSTACK works with the models you already use. Edit the Markdown files to define agent responsibilities, review requirements, and the checks a change must pass before it ships.</p>
        <pre><code>{install}</code></pre>
        <div className={s.actions}>
          <button type="button" onClick={copyInstall} aria-live="polite">{copyLabel}</button>
          <a href={repository + '#quick-start'} target="_blank" rel="noreferrer">Setup guide<LinkArrow /></a>
        </div>
      </div>
    </div>
  </section>
}
