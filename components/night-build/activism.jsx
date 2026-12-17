import LinkArrow from '../blocks/link-arrow'
import { PaperHistory, Certificates } from './research-library'
import s from '../../styles/Activism.module.css'

const resources = [
  ['Sign the petition on Change.org', 'https://www.change.org/p/por-una-modificaci%C3%B3n-responsable-de-la-ley-50-88-en-rep%C3%BAblica-dominicana'],
  ['Read about my testimony in Diario Libre', 'https://www.diariolibre.com/politica/general/2024/10/17/proponen-regulacion-de-la-marihuana-en-la-reforma-fiscal/2883618'],
  ['Legal es Mejor on Instagram', 'https://www.instagram.com/legalesmejorrd/'],
  ['Law 50-88 campaign', 'https://reforma5088.legalesmejor.com.do/'],
]

export default function Activism() {
  return <section id="activism" tabIndex={-1} aria-labelledby="activism-title" className={s.section}>
    <div className={s.layout}>
      <header>
        <small>Activism / Dominican Republic</small>
        <h2 id="activism-title">Cannabis reform.</h2>
        {/* Photo by 2H Media, https://unsplash.com/photos/iIlFKLaQcb8 */}
        {/* eslint-disable-next-line @next/next/no-img-element -- Local decorative WebP. */}
        <img className={s.leaf} src="/img/activism/cannabis-leaf.webp"
          width="900" height="506" loading="lazy" decoding="async" alt="" />
        <div className={s.dock} data-logo-dock="" aria-hidden="true" />
      </header>
      <div className={s.story}>
        <p>I don’t think anyone should go to prison for using cannabis.</p>
        <p>In 2024, I spoke at a public hearing at the Dominican Chamber of Deputies in support of regulating cannabis and industrial hemp.</p>
        <p>Through <span lang="es">Legal es Mejor</span>, I’m working to reform Law 50-88 and change how the Dominican Republic approaches personal drug use: as a matter of public health rather than criminal punishment.</p>
      </div>
      <nav aria-label="Cannabis reform in the Dominican Republic">
        {resources.map(([label,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{label}<LinkArrow /></a>)}
      </nav>
      <PaperHistory />
      <Certificates />
    </div>
  </section>
}
