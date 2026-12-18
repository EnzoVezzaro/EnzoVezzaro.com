import { useState } from 'react'
import BotanicalLeaf from './botanical-leaf'
import { Reader } from './research-library'
import s from '../../styles/SourceBooks.module.css'

const page = [{
  file: 'archive/laguna',
  course: 'Andrés de Laguna · Anotación a la Materia médica de Dioscórides, libro III, 1555, p. 369',
}]

export default function LagunaNote() {
  const [reading, setReading] = useState(false)

  return <figure className={s.note} aria-labelledby="laguna-title" data-logo-exclusion="">
    <div className={s.illustrations}>
      <BotanicalLeaf />
      <button type="button" className={s.scan} aria-label="Enlarge page 369 of Dioscorides’ De materia medica with Laguna’s annotation"
        aria-haspopup="dialog" onClick={() => setReading(true)}>
        {/* eslint-disable-next-line @next/next/no-img-element -- The reader reuses this local facsimile. */}
        <img loading="lazy" decoding="async" src="/img/activism/archive/laguna.webp" width="1298" height="2100" alt="" />
        <span aria-hidden="true">＋</span>
      </button>
    </div>
    <figcaption>
      <small>From our research</small>
      <h3 id="laguna-title">What the doctor wrote</h3>
      <p>Dr. Andrés de Laguna argued that hemp should be forgiven for the harms he attributed to its seed, including intoxication, because it was an “<i lang="es">instrumento de la justicia</i>” (“instrument of justice”). A few lines earlier, he described how people twisted hemp bark into rope.</p>
      <cite lang="es">{page[0].course}</cite>
    </figcaption>
    {reading && <Reader items={page} start={0} onDismiss={() => setReading(false)} showCaption />}
  </figure>
}
