import { measureText } from './original-stage'
import { progress, smooth, typeState } from './build-script'

// Each row belongs to one persistent cursor. Leave a travel interval between edits.
// Time is relative to the first paint of the new edition.
const lanes = [
  [['first', 160, 790], ['film', 1100, 1820], ['explore', 2150, 2700]],
  [['role', 140, 420], ['profile', 550, 1820], ['chapters', 2080, 2690]],
  [['edition', 180, 420], ['last', 610, 1470], ['tagline', 1680, 2300], ['nav', 2520, 2910]],
]

export function heroBuild(now) {
  const rows = lanes.map(row => row.map(([name, start, end]) => ({
    el: document.querySelector('[data-assemble="' + name + '"]'), start, end,
    writing: name === 'profile' || name === 'tagline', vertical: name === 'film' || name === 'chapters',
  })))
  return time => {
    const elapsed = time - now
    return rows.map(row => {
      let task
      for (const item of row) {
        const { el, start, end, vertical } = item
        if (!el || item.done) continue
        const t = smooth(progress(elapsed, start, end))
        if (t === 1) {
          el.style.setProperty('--cut', '0%')
          if (item.writing) el.style.setProperty('--writing', 'none')
          item.done = true
          continue
        }
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) continue
        if (t > 0) el.style.setProperty('--cut', (100 - 100 * t) + '%')
        if (r.top >= innerHeight - 84) continue
        if (item.writing) {
          if (!item.text || item.width !== r.width || item.height !== r.height) {
            item.text = measureText(document, el, r)
            item.width = r.width
            item.height = r.height
          }
          if (item.text) {
            const { clip, caret } = typeState(item.text.glyphs, item.text.lines, r.width, r.height, progress(elapsed, start, end))
            el.style.setProperty('--writing', clip || 'none')
            if (caret) {
              const x = r.left + caret.x
              task = { task: 'assemble', x, y: r.top + caret.bottom,
                box: t > 0 ? { left:x, top:r.top + caret.top, width:2, height:caret.bottom - caret.top } : null }
            }
            break
          }
        }
        const width = r.width * (vertical ? 1 : t)
        const height = r.height * (vertical ? t : 1)
        task = {
          task: 'assemble', x: r.left + width, y: r.top + height,
          box: t > 0 ? { left: r.left, top: r.top, width, height } : null,
        }
        break
      }
      return task
    })
  }
}
