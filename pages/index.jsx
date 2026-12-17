import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import Hero from '../components/sections/index/hero'
import About from '../components/sections/index/about'
import Technical from '../components/sections/index/technical'
import FeaturedProjects from '../components/sections/projects/featured'
import Color from '../components/utils/page.colors.util'
import colors from '../content/index/_colors.json'
import { Cursors, crew, Launcher } from '../components/night-build/crew'
import CardCursors from '../components/night-build/card-cursors'
import Edition from '../components/night-build/edition'
import s from '../styles/Portfolio2027.module.css'

export default function HomePage() {
  // null: master homepage; 0–9: editing; 10: released. No state is persisted.
  const [step, setStep] = useState(null)
  const running = step !== null && step < crew.length
  const done = step === crew.length
  const launcher = useRef(null)
  const skip = useRef(null)
  const activated = useRef(false)

  function change(next) {
    window.scrollTo(0, 0)
    setStep(next)
  }

  function start() {
    change(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? crew.length : 0)
  }

  useEffect(() => {
    if (!running) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const advance = () => setStep(index => Math.min(index + 1, crew.length))
    const timer = setInterval(advance, 510)
    const stop = () => change(crew.length)
    const key = event => {
      if (event.key === 'Escape') stop()
    }
    window.addEventListener('keydown', key)
    reduced.addEventListener('change', stop)
    return () => {
      clearInterval(timer)
      reduced.removeEventListener('change', stop)
      window.removeEventListener('keydown', key)
    }
  }, [running])

  useEffect(() => {
    const target = running ? skip.current : done ? document.getElementById('hero-title') : launcher.current
    if (activated.current || running || done) target?.focus({ preventScroll: true })
    activated.current = running || done
  }, [done, running])

  return (
    <>
      <Head>
        <title>{done ? 'Enzo Vezzaro · 2027' : 'Enzo Vezzaro · Software Engineer'}</title>
        <meta name="description" content="Enzo Vezzaro, software engineer in New York. Open-source tools, local AI, and playable history." />
        <link rel="alternate" type="text/plain" href="/llms.txt" title="Portfolio notes for assistants" />
      </Head>
      <Color colors={colors} />
      {step === null && <Launcher buttonRef={launcher} start={start} />}
      {(step === null || step < 3) && (
        <>
          <Hero />
          <FeaturedProjects isHome="true" />
          <About />
          <Technical />
        </>
      )}
      {step >= 3 && <Edition step={step} replay={start} reset={() => change(null)} />}
      <span role="status" className={s.sr} data-step={step ?? 0}>
        {done ? '2027 edition ready.' : running ? 'Three agent cursors are rebuilding the page.' : 'Classic edition.'}
      </span>
      <CardCursors active={step !== null} intro={running ? { step, selector: crew[step][2] } : null} />
      {running && <Cursors step={step} skip={skip} finish={() => change(crew.length)} cancel={() => change(null)} />}
    </>
  )
}
