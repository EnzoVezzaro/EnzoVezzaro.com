import s from '../../styles/HstackFeature.module.css'

const repository = 'https://github.com/EnzoVezzaro/hstack'
const fix = 'https://github.com/EnzoVezzaro/EnzoVezzaro.com/commit/02ea8fe6f60566ea2503c924cc89579509a6533b'

export default function HstackFeature() {
  return <section id="hstack" tabIndex={-1} className={s.feature} aria-labelledby="hstack-title">
    <h3 id="hstack-title">Why I built HSTACK</h3>
    <p>I wanted my coding agents to do what I ask of myself: reproduce the problem, make the smallest fix, and show that it works. I wrote that down as reusable, open-source skills.</p>
    <p>This portfolio is a good example. The preview build passed, but the rebuild button did nothing. <a href={fix}>The fix was one routing change</a>; the proof was the button working on the deployed preview.</p>
    <a className={s.repo} href={repository}>See HSTACK on GitHub <span aria-hidden="true">↗</span></a>
  </section>
}
