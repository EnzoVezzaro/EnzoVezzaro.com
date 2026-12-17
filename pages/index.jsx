import PageHead from '../components/layout/page-head'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Hero from '../components/sections/index/hero'
import About from '../components/sections/index/about'
import Technical from '../components/sections/index/technical'
import FeaturedProjects from '../components/sections/projects/featured'
import Color from '../components/utils/page.colors.util'
import colors from '../content/index/_colors.json'
import { Cursors, crew, Launcher } from '../components/night-build/crew'
import CardCursors from '../components/night-build/card-cursors'
import Edition, { motif } from '../components/night-build/edition'
import s from '../styles/Portfolio2027.module.css'

const editionKey = 'portfolio-edition'
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function HomePage() {
  // Only the edition is saved. Intro progress belongs to this visit.
  const [step, setStep] = useState(null)
  const running = step !== null && step < crew.length
  const done = step === crew.length
  const launcher = useRef(null)
  const skip = useRef(null)
  const activated = useRef(false)
  const restored = useRef(false)

  useBrowserLayoutEffect(() => {
    try {
      restored.current = localStorage.getItem(editionKey) === '2027'
    } catch {
      restored.current = false
    }
    if (restored.current) setStep(crew.length)
    document.documentElement.removeAttribute('data-restoring-edition')
  }, [])

  useBrowserLayoutEffect(() => {
    if (done && restored.current && location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
  }, [done])

  function change(next) {
    restored.current = false
    try {
      if (next === null) localStorage.removeItem(editionKey)
      else localStorage.setItem(editionKey, '2027')
    } catch {
      // Switching still works for this visit when storage is disabled.
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    setStep(next)
  }

  function start() {
    // Load the artwork while the cursors are still on the classic page.
    const image = new Image()
    image.src = motif
    change(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? crew.length : 0)
  }

  useEffect(() => {
    if (!running) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const advance = () => setStep(index => Math.min(index + 1, crew.length))
    const timer = setInterval(advance, 435)
    const stop = () => change(crew.length)
    // A visitor can start reading as soon as the new hero is on screen.
    const read = () => {
      if (window.scrollY > 4 && document.getElementById('hero-title')) setStep(crew.length)
    }
    window.addEventListener('scroll', read, { passive:true })
    const key = event => {
      if (event.key === 'Escape') stop()
    }
    window.addEventListener('keydown', key)
    reduced.addEventListener('change', stop)
    return () => {
      window.removeEventListener('scroll', read)
      clearInterval(timer)
      reduced.removeEventListener('change', stop)
      window.removeEventListener('keydown', key)
    }
  }, [running])

  useEffect(() => {
    const target = running ? skip.current : done ? document.getElementById('hero-title') : launcher.current
    if (!restored.current && (activated.current || running || done)) target?.focus({ preventScroll: true })
    activated.current = running || done
  }, [done, running])

  return (
    <>

      <PageHead path="/" title="Enzo Vezzaro | Software Engineer in New York City"
        description="Enzo Vezzaro is a software engineer in New York City. His projects include HSTACK, AI Garage NYC and Quisqueya, a game about Dominican history." />
      <Color colors={colors} />
      {activated.current && (step === null || step === 0) && <div aria-hidden="true" className={s.returnCover} />}
      {step === null && <Launcher buttonRef={launcher} start={start} />}
      {(step === null || step < 5) && (
        <>
          <Hero />
          <FeaturedProjects isHome="true" />
          <About />
          <Technical />
        </>
      )}
      {step >= 2 && <Edition step={step} restored={restored.current} replay={start} reset={() => change(null)} />}
      <span role="status" className={s.sr} data-step={step ?? 0}>
        {done ? 'Portfolio loaded.' : running ? 'Loading portfolio.' : 'Classic portfolio.'}
      </span>
      <CardCursors active={step !== null} intro={running ? { step, selector: crew[step][0] } : null} />
      {running && <Cursors step={step} skip={skip} finish={() => change(crew.length)} cancel={() => change(null)} />}
    </>
  )
}
