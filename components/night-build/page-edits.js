// The same measured glyph edges as the original project pages. Work only in
// the entry band so the reading area and keyboard destinations stay complete.
import { clamp, marqueeState, progress, smooth, typeState } from './build-script'
import { measureText } from './original-stage'

const targets = [
  '#navigation nav a', '#hero-title b', '#intro', '#hero aside nav a', '#links a', '#edition-tools button',
  '#notes small', '#notes h2', '#notes p', '#notes a', '#notes li',
  '#hstack h2', '#hstack h3', '#hstack img', '#hstack p', '#hstack a', '#hstack button', '#hstack pre',
  '#work-title', '#work header p', '#work header a', '[data-project-rail] a',
  '#activism h2', '#activism h3', '#activism p', '#activism a', '#activism button',
  '#teaching h2', '#teaching h3', '#teaching img', '#teaching p', '#teaching figcaption',
  '#contact small', '#contact h2', '#contact a', '#contact button',
].join(', ')

function editKind(el) {
  if (el.matches('h2,h3')) return 'type'
  if (el.matches('img,pre')) return 'frame'
  if (el.matches('#notes p,#notes small,#hstack p,#work header p,#activism p,#teaching p,#contact small')) return 'place'
  // Keep native controls still and hit-testable, even during a scrub.
  return null
}

function clearEdit(item) {
  if (!item.editing) return
  const { el } = item
  el.style.removeProperty(item.kind === 'place' ? 'translate' : 'clip-path')
  el.removeAttribute('data-cursor-edit')
  item.dy = 0
  item.editing = false
}

function build(item, box, amount) {
  const { kind, el } = item
  const { left, top, width, height } = box
  if (kind === 'place') {
    const dy = (1 - amount) * 32
    return { dy, x: left + width * .86, y: top + dy, box: { ...box, top: top + dy }, worker: 2 }
  }
  if (kind === 'type') {
    if (!item.text || item.width !== width || item.height !== height) {
      item.text = measureText(document, el, box)
      item.width = width
      item.height = height
    }
    if (item.text) {
      const { clip, caret } = typeState(item.text.glyphs, item.text.lines, width, height, amount)
      if (!caret) return null
      const x = left + caret.x
      const y = top + caret.top
      return { x, y: top + caret.bottom, clip, worker: 1,
        box: { left: x, top: y, width: 2, height: caret.bottom - caret.top } }
    }
  }
  const { clip, corner: [w, h] } = marqueeState(width, height, amount)
  return { clip, x: left + w, y: top + h, box: { left, top, width: w, height: h }, worker: 0 }
}

export function pageEdits() {
  const items = Array.from(document.querySelectorAll(targets), el => ({ el, kind: editKind(el), dy: 0 }))
  const reset = () => items.forEach(clearEdit)
  function read(pool, tasks) {
    const h = window.innerHeight
    const remaining = document.documentElement.scrollHeight - h - window.scrollY
    const band = Math.min(240, h * .26)
    const writes = []
    for (const item of items) {
      const { el, kind, dy } = item
      const r = el.getBoundingClientRect()
      const top = r.top - dy
      if (!r.width || !r.height || top >= h || top + r.height < 0) {
        if (item.editing) writes.push([item, null])
        continue
      }
      const box = { left: r.left, top, width: r.width, height: r.height }
      // Complete contact even on a tall display where there's no more scroll.
      const amount = smooth(progress(Math.min(top, remaining), h, h - band))
      const edit = kind && amount < 1 ? build(item, box, amount) : null
      if (edit || item.editing) writes.push([item, edit])
      if (edit) {
        const { worker } = edit
        if (!tasks[worker] && edit.y < h - 12) tasks[worker] = { ...edit, task: 'build' }
      } else if (top + r.height > 20 && top < h - 24) pool.push({ el, ...box })
    }
    // Batch mutations after measurement. Individual translate doesn't affect
    // the original layout, and we subtract it on the next pass.
    for (const [item, edit] of writes) {
      if (!edit) { clearEdit(item); continue }
      const { el, kind } = item
      if (!item.editing) el.dataset.cursorEdit = kind
      item.editing = true
      if (kind === 'place') {
        item.dy = edit.dy
        el.style.translate = '0 ' + edit.dy + 'px'
      } else el.style.clipPath = edit.clip
    }
  }
  return { read, reset }
}
