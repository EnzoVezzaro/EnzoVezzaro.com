import { useRef, useState } from 'react'
import { showcase } from '../../content/selected-work'
import s from '../../styles/Portfolio2027.module.css'

export default function HeroProjects() {
  const track = useRef(null)
  const [current, setCurrent] = useState(0)

  function move(direction) {
    const el = track.current
    const next = (current + direction + showcase.length) % showcase.length
    el.scrollTo({ left: el.clientWidth * next })
  }

  return <section className={s.film} data-assemble="film" aria-label="Project previews">
    <div className={s.frames} ref={track} onScroll={event => {
      const { scrollLeft, clientWidth } = event.currentTarget
      if (clientWidth) setCurrent(Math.max(0, Math.min(showcase.length - 1, Math.round(scrollLeft / clientWidth))))
    }}>
      {showcase.map(({ id, name }) => (
        <a key={id} href={'#project-' + id} aria-label={'Jump to ' + name} style={{
          '--wide': 'url(/img/night-build/' + id + '.webp)',
          '--tall': 'url(/img/night-build/' + id + '-phone.webp)',
        }} />
      ))}
    </div>
    <div className={s.filmCaption}>
      <span aria-live="polite">{showcase[current].name}</span>
      {[-1, 1].map(dir => <button key={dir} type="button" onClick={() => move(dir)}
        aria-label={dir < 0 ? 'Previous project preview' : 'Next project preview'}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path transform={dir < 0 ? 'rotate(180 9 9)' : undefined} d="M3 9h12m-5-5 5 5-5 5" />
        </svg>
      </button>)}
    </div>
  </section>
}
