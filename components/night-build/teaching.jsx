import { useState } from 'react'
import LinkArrow from '../blocks/link-arrow'
import s from '../../styles/Teaching.module.css'

function ClassroomPhoto() {
  const [flipped, setFlipped] = useState(false)

  return <figure className={s.snapshot}>
    <svg className={s.marks} viewBox="0 0 400 455" fill="none" stroke="currentColor"
      strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M352 63l16-28m-3 39 29-20m-25 34 23-5"/>
      <path d="M36 362l-8 58 43-45-62 13 55 25-28-51" strokeWidth="3"/>
      <path d="M85 421c36 17 66 19 106 13m-27-7 28 6-24 15" strokeWidth="2.5"/>
    </svg>
    <button type="button" aria-expanded={flipped} aria-controls="classroom-question"
      className={s.print} onClick={() => setFlipped(!flipped)}>
      <span className={s.paper}>
        <span className={s.front} aria-hidden={flipped}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Keep the original classroom photograph. */}
          <img src="/img/night-build/ai-maker-lab.jpg" width="720" height="1280"
            loading="lazy" decoding="async" alt="Enzo leads a discussion beside a classroom screen while students work at their laptops." />
          <span className={s.flip}>Flip for the question <span aria-hidden="true">↻</span></span>
        </span>
        <span className={s.back} aria-hidden={!flipped}>
          <span id="classroom-question" className={s.question}>
            <span lang="es">¿Quién es el autor de una imagen creada con IA?</span>
            <span>Who is the author of an image created with AI?</span>
          </span>
          <span className={s.flip}>Back to the photo <span aria-hidden="true">↻</span></span>
        </span>
      </span>
    </button>
  </figure>
}

export default function Teaching() {
  return <section id="teaching" className={s.teaching} tabIndex={-1} aria-labelledby="teaching-title">
    <div className={s.board}>
      <div className={s.meta}>
        <small>08 &nbsp; / &nbsp; The Coding Space RD</small>
        <small>July 2025 – August 2026</small>
        <span className={s.dock} data-logo-dock="" aria-hidden="true" />
      </div>
      <div className={s.story}>
        <h2 id="teaching-title">Teaching AI in <span>Santo Domingo.
          <svg viewBox="0 0 550 28" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">
            <path d="M1 20Q180-5 539 7L548 12Q220 5 5 25Z M107 21Q260 6 481 15Q260 11 122 24Z"/>
          </svg>
        </span></h2>
        <p>I taught students ages <span>10–16</span> to code in Scratch, JavaScript and Python, and to build websites with HTML and CSS. I used the Socratic method. Before we ran the code, I’d ask what they expected it to do. If the result surprised them, I’d ask which line they’d check first.</p>
        <h3>AI Maker Lab</h3>
        <p>In my weeklong lab, students ages <span>11–15</span> trained models on images, sounds and text using Teachable Machine and Machine Learning for Kids. We made art and music, tried micro:bit sensors and prototyped AI assistants in Lovable.</p>
      </div>
      <ClassroomPhoto />
      <a className={s.game} href="/games/guess-the-artist/guess-the-artist.html" target="_blank" rel="noreferrer">
        <span className={s.record} aria-hidden="true"/>
        <span className={s.gameCopy}>
          <strong>Guess the Artist</strong>
          <span>I made this quiz for my students. Can you identify the artist behind a 30-second clip?</span>
        </span>
        <span className={s.play}>Play the game <LinkArrow/></span>
      </a>
    </div>
  </section>
}
