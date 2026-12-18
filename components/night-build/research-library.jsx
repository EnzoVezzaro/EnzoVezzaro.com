import { useEffect, useRef, useState } from 'react'
import LinkArrow from '../blocks/link-arrow'
import s from '../../styles/ResearchLibrary.module.css'

const certificates = [
  { file:'unsl', title:'Cannabis policy', issuer:'Universidad Nacional de San Luis', course:'Aspectos estructurales para el desarrollo de la cannabis en Argentina y la región. Dimensiones jurídicas, sociales y ambientales' },
  { file:'ops', title:'Public health', issuer:'Organización Panamericana de la Salud', course:'Políticas de Drogas y Salud Pública' },
  { file:'ufhec', title:'Strategic litigation', issuer:'Defensor del Pueblo · UFHEC', course:'Litigio Estratégico de Interés Público' },
  { file:'cochrane', title:'Evidence in policy', issuer:'Cochrane República Dominicana', course:'Congreso de Políticas Públicas Basadas en Evidencias' },
]
const pages = Array.from({length:29}, (_,i)=>({
  file:'page-'+String(i+1).padStart(2,'0'), course:'Del cáñamo a la marihuana · '+(i+1)
}))

function Scan({ item, decorative=false }) {
  // Local document scans retain their original aspect ratios.
  // eslint-disable-next-line @next/next/no-img-element
  return <img loading={decorative?'lazy':'eager'} decoding="async"
    src={'/img/activism/'+(decorative?'preview/':'')+item.file+'.webp'}
    lang="es" alt={decorative?'':item.course} draggable="false" />
}

export function Reader({ items, start, onDismiss, showCaption=false }) {
  const dialog=useRef(null)
  const [index,setIndex]=useState(start)
  const [zoom,setZoom]=useState(false)
  const item=items[index]
  useEffect(()=>{
    const node=dialog.current
    node.showModal()
    return ()=>node.close()
  },[])
  function move(delta){
    setIndex(i=>Math.max(0,Math.min(i+delta,items.length-1)))
  }
  // Strict Mode can reopen the dialog before the previous close event arrives.
  return <dialog ref={dialog} className={s.reader} aria-label={item.course}
    onClose={event=>{if(!event.currentTarget.open) onDismiss()}}
    onKeyDown={event=>{
      if(event.key==='ArrowLeft') move(-1)
      if(event.key==='ArrowRight') move(1)
    }}>
    <div className={s.toolbar}>
      {items.length > 1 && <>
        <button type="button" aria-label="Previous" disabled={!index} onClick={()=>move(-1)}>←</button>
        <span aria-live="polite">{index+1} / {items.length}</span>
        <button type="button" aria-label="Next" disabled={index===items.length-1} onClick={()=>move(1)}>→</button>
      </>}
      <button type="button" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>{zoom?'Fit':'Zoom'}</button>
      <button type="button" onClick={()=>dialog.current.close()}>Close</button>
    </div>
    {showCaption && <div className={s.caption} lang="es" aria-live="polite">{item.course}</div>}
    <div key={item.file} className={s.viewport} data-zoom={zoom} tabIndex={0}>
      <Scan item={item} />
    </div>
  </dialog>
}

// Highlight coordinates are percentages of the uncropped scans.
const excerpts = [
  { year:1516, page:4, x:9, y:36.8, w:40, h:5,
    text:<>Pedro Mártir de Anglería wrote that hemp grown on Hispaniola was as good as European flax for rigging ships.</> },
  { year:1845, page:18, x:13, y:23.7, w:32, h:3.6,
    text:<>In a letter to Robert Peel, British consul Teodoro Stanley Heneken described Dominican hemp as <q lang="es">superiorísima calidad</q> (of the highest quality).</> },
  { year:1971, page:21, x:55, y:59, w:36, h:5.5,
    text:<>The <i lang="es">Enciclopedia Dominicana para el Hogar</i> listed hemp seed oil alongside coconut and olive oils as ingredients for making soap.</> },
  { year:1975, page:24, x:9, y:56.8, w:40, h:3.3,
    text:<>Then I found the word <i lang="es">marihuana</i> in Law 168. It was the first time a Dominican law used that name for the plant.</> },
]

export function PaperHistory(){
  const [selected,select]=useState(2)
  const [start,open]=useState(null)
  const entry=excerpts[selected]
  const item=pages[entry.page-1]
  return <article className={s.history} aria-labelledby="research-title">
    <div className={s.intro}>
      <h3 id="research-title">Before we called it <span lang="es">marihuana</span></h3>
      <p>The earliest cannabis regulation I’ve found in the Americas required hemp growers on Hispaniola to pay a tenth of their harvest, seeds included.</p>
      <p className={s.citation}>Fray Vicente Rubio dates the rule to 1501 in the <cite lang="es">Cedulario de la isla de Santo Domingo</cite>, vol. II, doc. 326, p. 111.</p>
    </div>
    <div className={s.timeline}>
      <div className={s.years} role="group" aria-label="Explore the paper by year">
        {excerpts.map(({year},i)=><button type="button" key={year}
          aria-pressed={selected===i} onClick={()=>select(i)}>{year}</button>)}
      </div>
      <div aria-live="polite" aria-atomic="true" className={s.note} data-paper-excerpt="">
        {excerpts.map(({year,text},i)=><div key={year} aria-hidden={selected!==i}>
          <span className={s.sr}>{year}. </span>{text}
        </div>)}
      </div>
    </div>
    <button className={s.document} type="button" aria-haspopup="dialog"
      aria-label={'Open page '+entry.page+' of Del cáñamo a la marihuana'} onClick={()=>open(entry.page-1)}>
      <span className={s.stack}>
        <span key={item.file} className={s.sheet}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Load only the selected page. */}
          <img loading="lazy" decoding="async" src={'/img/activism/'+item.file+'.webp'} width="804" height="1040" alt="" />
          <span className={s.highlight} style={{left:entry.x+'%',top:entry.y+'%',width:entry.w+'%',height:entry.h+'%'}} />
        </span>
      </span>
      <span className={s.enlarge}>Page {entry.page}
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="8" cy="8" r="6"/><path d="m12.5 12.5 5 5M5 8h6M8 5v6"/>
        </svg>
      </span>
    </button>
    <div className={s.sources}>
      <button type="button" aria-haspopup="dialog" onClick={()=>open(0)}>Read from the beginning</button>
      <a href="https://zenodo.org/records/20976242" target="_blank" rel="noreferrer">Read the paper (in Spanish) <LinkArrow /></a>
      <a href="https://zenodo.org/search?q=metadata.creators.person_or_org.name%3A%22Vezzaro%20Polanco%2C%20Enzo%20Junior%22&l=list&p=1&s=10&sort=bestmatch" target="_blank" rel="noreferrer">More research <LinkArrow /></a>
    </div>
    {start!==null && <Reader items={pages} start={start} onDismiss={()=>open(null)} />}
  </article>
}

export function Certificates(){
  const [selected,select]=useState(0)
  const [reading,setReading]=useState(false)
  return <section id="certificates" className={s.training} aria-labelledby="certificates-title">
    <div>
      <h3 id="certificates-title">Training &amp; certificates / 2025<span data-logo-dock="" aria-hidden="true" /></h3>
      {certificates.map(({title,issuer,file},i)=><button type="button" key={file}
        aria-haspopup="dialog" data-current={i===selected}
        onPointerEnter={event=>{if(event.pointerType==='mouse') select(i)}}
        onFocus={()=>select(i)} onClick={()=>{select(i);setReading(true)}}>
        <strong>{title}</strong><span lang="es">{issuer}</span>
      </button>)}
    </div>
    <button type="button" className={s.preview} aria-label={'Enlarge '+certificates[selected].title+' certificate'}
      aria-haspopup="dialog" onClick={()=>setReading(true)}>
      {certificates.map((item,i)=><span key={item.file} data-current={i===selected}>
        <Scan item={item} decorative />
      </span>)}
    </button>
    {reading && <Reader items={certificates} start={selected} onDismiss={()=>setReading(false)} />}
  </section>
}
