import { useEffect, useRef, useState } from 'react'
import LinkArrow from '../blocks/link-arrow'
import s from '../../styles/GithubLab.module.css'

const PROFILE_URL = 'https://github.com/EnzoVezzaro'

const mosaicRows = 8
const trailRows = [5, 4, 2, 1, 1, 2, 3, 5, 5, 6, 7]
const focusColors = ['#23EA57','#8DD6FF','#C898FD','#FD9FE2','#08872B','#7feaff']
const mosaicCells = Array.from({ length: 25 * mosaicRows }, (_, i) => {
  const col = i % 25
  const row = Math.floor(i / 25)
  const seed = (i * 37 + row * 11 + col * 17) % 100
  const base = 0.015 + (seed % 9) * 0.012
  const color = focusColors[(seed + col) % focusColors.length]
  const accent = seed % 11 === 0
  return { base: accent ? base + 0.12 : base, color, delay: ((seed % 20) * 0.018).toFixed(3) }
})

function Mona({ grid }) {
  const canvas = useRef(null)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    const root = grid.current
    let controller, dispose
    async function load() {
      const request = new AbortController()
      controller = request
      try {
        const [{ startMona }, response] = await Promise.all([
          import('./mona'),
          fetch('/img/night-build/mona-smile.glb', { signal: request.signal }),
        ])
        if (!response.ok) return
        const data = await response.arrayBuffer()
        if (!request.signal.aborted) dispose = startMona(root, canvas.current, data)
      } catch (error) {
        if (!request.signal.aborted) console.warn('Mona is using the static illustration', error)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || !motion.matches) return
      observer.disconnect()
      load()
    }, { rootMargin: '200px' })
    function stop() {
      observer.disconnect()
      controller?.abort()
      dispose?.()
      dispose = undefined
    }
    function sync() {
      stop()
      if (motion.matches) observer.observe(root)
    }
    sync()
    motion.addEventListener('change', sync)
    return () => {
      motion.removeEventListener('change', sync)
      stop()
    }
  }, [grid])
  return <div className={s.mosaicMascotWrap}>
    {/* Transparent fallback from the MonaDivider canvas at https://github.com/ */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={s.mosaicMascot} src="/img/night-build/github-mona.png" width="344" height="344" loading="lazy" alt="" />
    <canvas ref={canvas} width="384" height="384" />
  </div>
}

function GithubMosaic() {
  const ref = useRef(null)
  const [mosaicCols, setCols] = useState(25)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width
      setCols(width < 500 ? 12 : width < 850 ? 18 : 25)
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  const [hot, setHot] = useState(-1)
  const glow = useRef(null)

  function onMove(e) {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const col = Math.max(0, Math.min(mosaicCols - 1, Math.floor((x / r.width) * mosaicCols)))
    const row = Math.max(0, Math.min(mosaicRows - 1, Math.floor((y / r.height) * mosaicRows)))
    setHot(row * mosaicCols + col)
    glow.current.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`
  }

  function onLeave() {
    setHot(-1)
  }

  return <div className={s.mosaic} data-logo-exclusion="" data-mona-board="" aria-hidden="true" ref={ref} onMouseMove={onMove} onMouseLeave={onLeave}>
    <div ref={glow} className={s.mosaicGlow} style={{ opacity: hot < 0 ? 0 : 1 }} />
    <div className={s.mosaicGrid} style={{ '--columns': mosaicCols }}>
      {mosaicCells.slice(0, mosaicCols * mosaicRows).map((cell, i) => {
        const col = i % mosaicCols
        const row = Math.floor(i / mosaicCols)
        const trail = trailRows[mosaicCols - col - 1]
        const hCol = hot % mosaicCols
        const hRow = Math.floor(hot / mosaicCols)
        const dist = hot < 0 ? 99 : Math.abs(col - hCol) + Math.abs(row - hRow)
        const focus = dist === 0 ? 0.42 : dist === 1 ? 0.21 : dist === 2 ? 0.09 : 0
        return <span
          key={i}
          className={s.mosaicCell}
          style={{
            '--base': row === trail ? 0.87 : cell.base,
            '--focus': focus,
            '--focus-color': cell.color,
            '--delay': `${cell.delay}s`,
          }}
          data-hot={dist === 0 ? '1' : undefined}
        />
      })}
      <Mona grid={ref} />
    </div>
    <div className={s.mosaicFade} />
  </div>
}

function Icon({ name }) {
  if (name === 'git') return <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z"/></svg>
  if (name === 'code') return <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="m11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z"/></svg>
  return null
}

function formatWhen(iso) {
  if (!iso) return 'recently'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'recently'
  const diff = Date.now() - d.getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${Math.max(1, min)}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 48) return `${hr}h ago`
  const day = Math.floor(hr / 24)
  if (day < 30) return `${day}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function ContributionGraph({ days, stale }) {
  const [selected, setSelected] = useState(null)
  const total = days.reduce((sum, day) => sum + day.count, 0)
  const caption = day => `${day.count.toLocaleString('en-US')} contribution${day.count === 1 ? '' : 's'} · ${day.date}`
  return <div className={s.graphWrap}>
    <div className={s.graphHead}>
      <p className={s.graphTitle}>Contributions</p>
      <p className={s.graphMeta}>{stale ? 'Cached' : '28 weeks'}</p>
    </div>
    <div className={s.graph} role="img" aria-label={`${total} contributions from ${days[0].date} through ${days.at(-1).date}`}
      onPointerLeave={() => setSelected(null)}>
      {days.map(day => <span key={day.date} className={s.cell} data-date={day.date} data-level={day.level}
        title={caption(day)} onPointerEnter={() => setSelected(day)} />)}
    </div>
    <div className={s.graphFoot}>
      <span>{selected ? caption(selected) : `${total.toLocaleString('en-US')} contributions`}</span>
      <span className={s.legend} aria-hidden="true">
        Less {[0,1,2,3,4].map(level => <i key={level} className={s.cell} data-level={level} />)} More
      </span>
    </div>
  </div>
}

function useGithub() {
  const [data, setData] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    let busy = false, next = 0
    async function load() {
      if (busy || document.hidden || Date.now() < next) return
      busy = true
      try {
        const response = await fetch('/api/github', { signal: controller.signal })
        if (!response.ok) throw new Error('GitHub unavailable')
        const result = await response.json()
        setData(result)
        const sources = Object.values(result)
        next = sources.some(source => source.stale)
          ? Date.now() + 60000
          : Math.min(...sources.map(source => source.checkedAt)) + 300000
      } catch {
        if (!controller.signal.aborted) setData(old => ({ ...old, offline: true }))
        next = Date.now() + 60000
      } finally { busy = false }
    }
    load()
    const timer = setInterval(load, 30000)
    document.addEventListener('visibilitychange', load)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])
  return data
}

export default function GithubLab() {
  const glow = useRef(null)
  const data = useGithub()
  const profile = data?.profile?.value
  const feed = data?.feed?.value
  const days = data?.calendar?.value
  const stats = [
    { value: profile?.publicRepos, label: 'public repos' },
    { value: profile?.followers, label: 'followers' },
    { value: profile?.following, label: 'following' },
  ]
  function moveLight(event) {
    if (event.pointerType !== 'mouse') return
    const r = event.currentTarget.getBoundingClientRect()
    glow.current.style.left = event.clientX - r.left + 'px'
    glow.current.style.top = event.clientY - r.top + 'px'
  }
  function resetLight() {
    glow.current.style.removeProperty('left')
    glow.current.style.removeProperty('top')
  }

  return <section onPointerMove={moveLight} onPointerLeave={resetLight} id="github" tabIndex={-1} className={s.section} aria-labelledby="github-title">
    <div ref={glow} className={s.glow} aria-hidden="true" />
    <div className={s.inner}>
      <header className={s.header}>
        <div className={s.headCopy}>
          <div className={s.eyebrow}>
            <span className={s.eyebrowDot} aria-hidden="true" />
            <small>GitHub / Open source</small>
          </div>
          <h2 id="github-title">Where my code <span>lives.</span></h2>
          <p>Most of my projects start with a problem I want to solve or something I want to learn. I keep the code on GitHub so other people can use it, read it, break it, or make it better.</p>

          <div className={s.actions}>
            <a className={s.primaryBtn} href={PROFILE_URL} target="_blank" rel="noreferrer">
              <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>
              Follow on GitHub
            </a>
            <a className={s.secondaryBtn} href={`${PROFILE_URL}?tab=repositories`} target="_blank" rel="noreferrer">All repositories <LinkArrow /></a>
          </div>

          <div className={s.stats} aria-label="GitHub stats">
            {stats.map((stat) => <div key={stat.label} className={s.stat}>
              <p className={s.statValue}>{stat.value ?? '—'}</p>
              <p className={s.statLabel}>{stat.label}</p>
            </div>)}
          </div>
        </div>

        <div className={s.profileCard} aria-label="GitHub profile">
          <div className={s.profileChrome}>
            <div className={s.chromeDots} aria-hidden="true"><span /><span /><span /></div>
            <p className={s.chromeTitle}>github.com/EnzoVezzaro</p>
          </div>
          <div className={s.profileBody}>
            {profile ? <div className={s.profileTop}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={s.avatar} src={profile.avatarUrl} width="96" height="96" alt="" />
              <div className={s.profileMeta}>
                <p className={s.name}>{profile.name}</p>
                <p className={s.handle}>@EnzoVezzaro{profile.location && ' · ' + profile.location}</p>
                {profile.bio && <p className={s.bio}>{profile.bio}</p>}
                {(data.offline || data.profile.stale) && <small>Cached profile</small>}
              </div>
            </div> : <p className={s.notice}>{data ? 'GitHub profile unavailable' : 'Loading GitHub profile…'}</p>}

            {days ? <ContributionGraph days={days} stale={data.offline || data.calendar.stale} />
              : <p className={s.notice}>{data ? 'Contribution calendar unavailable' : 'Loading contributions…'}</p>}

            <div className={s.activityFeed} aria-label="Recent GitHub activity">
              <div className={s.feedHead}>
                <p className={s.feedTitle}><Icon name="git" /> Public activity</p>
                {feed && <span className={s.feedLive}>
                  {data.offline || data.feed.stale ? 'Cached' : 'Checked'} {new Date(data.feed.checkedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </span>}
              </div>
              {feed?.length ? <ul className={s.feedList}>
                {feed.map(item => <li key={item.link + item.published} className={s.feedItem}>
                  <span className={s.feedType} aria-hidden="true" />
                  <a className={s.feedRepo} href={item.link} target="_blank" rel="noreferrer">
                    <span className={s.feedAction}>{item.action[0].toUpperCase() + item.action.slice(1)}</span> {item.repo}
                  </a>
                  <time className={s.feedTime} dateTime={item.published} title={item.published}>{formatWhen(item.published)}</time>
                </li>)}
              </ul> : <p className={s.notice}>{!data ? 'Loading activity…' : feed ? 'No recent public activity' : 'Activity feed unavailable'}</p>}
            </div>
          </div>
        </div>
      </header>
      <GithubMosaic />
    </div>
  </section>
}
