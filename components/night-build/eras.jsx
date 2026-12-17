import { useState } from 'react'
import { archive } from '../../content/portfolio-archive'
import LinkArrow from '../blocks/link-arrow'
import s from '../../styles/Eras.module.css'

const eras = [...new Set(archive.map(item => item.era))]
const repoName = item => item.repo.split('/')[1]
const name = item => item.title || repoName(item)

function EraIcon({ era, open }) {
  if (era === 'Web3') return <svg width="24" height="22" viewBox="0 0 24 22" aria-hidden="true" stroke="currentColor" strokeWidth="1.5" fill="none">
    <path d="m12 1 10 5v10l-10 5-10-5V6Zm0 20V11L2 6m10 5 10-5"/>
  </svg>
  if (era === 'AI') return <svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
    <path d="m3 3 7 7-7 7m9-1h10"/>
  </svg>
  return <svg viewBox="0 0 24 20" width="24" height="20" aria-hidden="true" stroke="currentColor" strokeWidth="1.5">
    <path d="M2 18V2h8l3 3h8v13Z" fill={open ? '#ffb125' : 'none'}/>
    {open && <path d="M2 18 5 8h18l-3 10Z" fill="#ffe386"/>}
  </svg>
}

function Screen({ item, source, setSource }) {
  const lines = item.code.split('\n')
  const href = 'https://github.com/' + item.repo
  const path = href + '/blob/' + item.revision + '/' + item.file + '#L' + item.start + '-L' + (item.start + lines.length - 1)
  const image = item.logo || item.image || '/img/night-build/archive/' + repoName(item) + '.webp'
  return <div className={s.window} data-archive-screen="" data-logo-exclusion="">
    <div className={s.bar}>
      <div aria-hidden="true" className={s.grip}/>
      <div className={s.modes} role="group" aria-label="Project view">
        <button type="button" aria-pressed={!source} onClick={() => setSource(false)}>Preview</button>
        <button type="button" aria-pressed={source} onClick={() => setSource(true)}>Source</button>
      </div>
      <div aria-hidden="true" className={s.grip}/>
    </div>
    <div key={item.repo + source} className={s.screen}>
      {source ? <pre tabIndex={0} aria-label={'Source excerpt from ' + item.file}><code>
        {lines.map((line, i) => <span key={i}><i aria-hidden="true">{item.start+i}</i>{line}{'\n'}</span>)}
      </code></pre> :
        // eslint-disable-next-line @next/next/no-img-element -- Local preview captures, sized by the display.
        <img loading="lazy" className={item.logo ? s.wordmark : undefined} src={image} alt={item.alt}/>}
    </div>
    <a className={s.file} href={source ? path : href} target="_blank" rel="noreferrer">
      <span>{source ? item.file : <>{item.repo.split('/')[0]}/<wbr/>{repoName(item)}</>}</span>
      <b>{source ? 'Full source' : 'GitHub'} <LinkArrow/></b>
    </a>
  </div>
}

export default function Eras() {
  const [item, select] = useState(archive[0])
  const [source, setSource] = useState(false)
  const files = archive.filter(file => file.era === item.era).slice(0, 4)

  return <section id="eras" tabIndex={-1} className={s.section} data-era={item.era} aria-labelledby="eras-title">
    <div className={s.inner}>
      <div className={s.label}>06 &nbsp; / &nbsp; The project archive <time>{item.year}</time></div>
      <h2 id="eras-title" data-logo-exclusion="">Same curiosity. <em>Different era.</em></h2>
      <div className={s.desk}>
        <div className={s.browser}>
          <div className={s.folders} role="group" aria-label="Choose an era">
            {eras.map(era => <button type="button" aria-pressed={item.era === era} key={era}
              onClick={() => { if (item.era !== era) select(archive.find(file => file.era === era)) }}>
              <EraIcon era={era} open={item.era === era}/>{era}
            </button>)}
          </div>
          <div className={s.list} role="group" aria-label={item.era + ' repositories'}>
            {files.map(file => <button type="button" key={file.repo} aria-pressed={item === file}
              onClick={() => select(file)}>
              <span aria-hidden="true">{item.era === 'AI' ? '~/' : file === item ? '▶' : ' '}</span>
              {name(file)}<time>{file.year}</time>
            </button>)}
          </div>
          <a className={s.showAll} href="https://github.com/EnzoVezzaro?tab=repositories" target="_blank" rel="noreferrer">
            Show all on GitHub <LinkArrow/>
          </a>
        </div>
        <p data-logo-exclusion="" className={s.note} aria-live="polite">{item.note}</p>
        <Screen item={item} source={source} setSource={setSource}/>
      </div>
    </div>
  </section>
}
