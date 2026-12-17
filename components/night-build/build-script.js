// Scroll-driven build script for the original project pages.
//
// Everything here is a pure function of one number (the visitor's scroll
// position), so the page and the cursors always agree, and scrolling back up
// undoes each edit in the reverse order. No timers, no opacity: an edit either
// moves a real block (transform), draws its outline (clip-path shape), or types
// its own text (stepped clip-path at measured glyph edges).

export const ROLES = ['frame', 'title', 'image', 'link']
export const WORKERS = ['FRAME', 'TYPE', 'MEDIA', 'LINK']

// Build windows for the four hero edits, as fractions of the build distance.
// TYPE continues into the lede paragraphs after the headline.
export const BUILD_BEATS = {
  frame: [0, 0.3],
  title: [0.12, 0.47],
  caption: [0.47, 0.66],
  image: [0.32, 0.74],
  link: [0.6, 0.95],
}
// Each beat: approach (mark the slot), act (the edit itself), release.
export const APPROACH = 0.24
export const RELEASE = 0.88

export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n))
export const progress = (v, a, b) => (b === a ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)))
export const smooth = n => n * n * (3 - 2 * n)
const lerp = (a, b, t) => a + (b - a) * t
const round = n => Math.round(n * 10) / 10

export function phases(u) {
  return {
    approach: progress(u, 0, APPROACH),
    act: smooth(progress(u, APPROACH, RELEASE)),
    release: progress(u, RELEASE, 1),
  }
}

// ---- typing ---------------------------------------------------------------

// glyphs: [{x, line}] right edge of each visible character, element-local px.
// lines:  [{top, bottom, left, right}] element-local px.
export function typeState(glyphs, lines, w, h, a) {
  const n = glyphs.length
  if (!n || !lines.length) return { clip: null, caret: null, count: n, shown: n }
  const shown = Math.round(clamp(a) * n)
  if (shown >= n) return { clip: null, caret: null, count: n, shown }
  const pad = 48
  if (shown === 0) {
    const first = lines[0]
    return { clip: 'polygon(0px 0px, 0px 0px, 0px 0px)', caret: { x: first.left, top: first.top, bottom: first.bottom }, count: n, shown }
  }
  const g = glyphs[shown - 1]
  const L = g.line
  const line = lines[L]
  const yA = L === 0 ? -pad : (lines[L - 1].bottom + line.top) / 2
  const yB = L === lines.length - 1 ? h + pad : (line.bottom + lines[L + 1].top) / 2
  const cx = g.x
  const pts = [[-pad, -pad], [w + pad, -pad], [w + pad, yA], [cx, yA], [cx, yB], [-pad, yB]]
  return {
    clip: 'polygon(' + pts.map(([x, y]) => round(x) + 'px ' + round(y) + 'px').join(', ') + ')',
    caret: { x: cx, top: line.top, bottom: line.bottom },
    count: n,
    shown,
  }
}

// ---- marquee (draw the block's frame, reveal what it encloses) ------------

// view: visible band of the element, element-local [top, bottom].
export function marqueeState(w, h, a, view = [0, h]) {
  if (a >= 1) return { clip: null, corner: [w, view[1]] }
  const top = clamp(view[0], 0, h)
  const bottom = clamp(view[1], top, h)
  const x = Math.max(0, w * a)
  const y = top + Math.max(0, (bottom - top) * a)
  return {
    clip: 'polygon(' + [[0, top], [x, top], [x, y], [0, y]].map(([px, py]) => round(px) + 'px ' + round(py) + 'px').join(', ') + ')',
    corner: [x, y],
  }
}

// ---- drag (move a real block from a staging spot into its slot) ----------

// slot: {x, y, w, h} viewport rect. stage: {dx, dy, scale, rotate}.
export function dragState(slot, stage, a) {
  const t = clamp(a)
  const dx = lerp(stage.dx, 0, t)
  const dy = lerp(stage.dy, 0, t)
  const scale = lerp(stage.scale, 1, t)
  const rotate = lerp(stage.rotate, 0, t)
  const cx = slot.x + slot.w / 2 + dx
  const cy = slot.y + slot.h / 2 + dy
  // Grab the block near its upper-left third, where a hand would hold it.
  const gx = -slot.w * 0.2 * scale
  const gy = -Math.min(slot.h * 0.3, 90) * scale
  const rad = (rotate * Math.PI) / 180
  const grab = [cx + gx * Math.cos(rad) - gy * Math.sin(rad), cy + gx * Math.sin(rad) + gy * Math.cos(rad)]
  if (t >= 1) return { translate: null, scale: null, rotate: null, grab, box: { ...slot } }
  return {
    translate: round(dx) + 'px ' + round(dy) + 'px',
    scale: String(Math.round(scale * 1000) / 1000),
    rotate: Math.round(rotate * 100) / 100 + 'deg',
    grab,
    box: { x: cx - (slot.w * scale) / 2, y: cy - (slot.h * scale) / 2, w: slot.w * scale, h: slot.h * scale },
  }
}

// A staging spot clearly away from the slot, inside the box the block can be
// seen in (the viewport, or a clipping panel around it). Coordinates of slot
// and box share one frame.
export function stagingFor(slot, view, kind, box = { x: 0, y: 0, w: view.w, h: view.h }) {
  const link = kind === 'link'
  const scales = link ? [0.86] : [view.w < 600 ? 0.56 : 0.6, 0.45]
  const m = 10
  const cx = slot.x + slot.w / 2
  const cy = slot.y + slot.h / 2
  let best = null
  for (const scale of scales) {
    const hw = (slot.w * scale) / 2
    const hh = (slot.h * scale) / 2
    const L = box.x + hw + m, R = box.x + box.w - hw - m
    const T = box.y + hh + m, B = Math.min(box.y + box.h, view.h * 0.9) - hh - m
    if (L > R || T > B) continue
    const drop = Math.min(170, view.h * 0.2)
    const spots = link
      ? [[cx, cy + drop], [cx + drop, cy], [cx - drop, cy], [cx, cy - drop]]
      : [[L, B], [R, B], [(L + R) / 2, B], [L, T], [R, T]]
    for (const [x, y] of spots) {
      const sx = Math.min(R, Math.max(L, x))
      const sy = Math.min(B, Math.max(T, y))
      const far = Math.hypot(sx - cx, sy - cy)
      // Link drops are short; artwork travels, but not across the whole screen.
      const score = link ? (far >= 60 ? 1000 - Math.abs(far - drop) : far) : Math.min(far, view.w * 0.55)
      if (!best || score > best.score) best = { score, dx: sx - cx, dy: sy - cy, scale }
    }
    if (best && Math.hypot(best.dx, best.dy) >= 60) break
  }
  if (!best) return { dx: 0, dy: 0, scale: 0.5, rotate: 0 }
  const side = best.dx === 0 ? 1 : Math.sign(best.dx)
  return { dx: best.dx, dy: best.dy, scale: best.scale, rotate: side * (link ? 3 : 4) }
}

// ---- hero build ------------------------------------------------------------

// Local beat progress for one role at build progress p.
export function beatProgress(role, p, sub = null) {
  const [a, b] = BUILD_BEATS[role]
  if (!sub) return progress(p, a, b)
  const [i, n] = sub
  const span = (b - a) / n
  return progress(p, a + span * i, a + span * (i + 1))
}

// ---- walkthrough schedule -------------------------------------------------

// candidates: [{top, height, kind, role}] document-space, in any order.
// Returns accepted entries with [start, end] in iframe-scroll units, at most
// one active edit per cursor at any scroll position.
export function scheduleWalk(candidates, viewH, travel, conflicts = () => false) {
  const dur = viewH * 0.46
  const gap = viewH * 0.04
  const lastEnd = {}
  const out = []
  const sorted = [...candidates].sort((x, y) => x.top - y.top)
  for (const c of sorted) {
    // Start as the block enters; a tall block starts later so that it is
    // mostly on screen while it is being built.
    const lead = clamp(viewH * 0.94 - (c.height ?? 0) * 0.5, viewH * 0.5, viewH * 0.94)
    let start = c.top - lead
    if (start < 0) continue
    if (start + dur > travel) {
      if (c.top > travel + viewH * 0.55) continue
      start = Math.max(0, travel - dur)
    }
    const prev = lastEnd[c.role] ?? -Infinity
    if (start < prev + gap) continue
    if (out.some(o => conflicts(o, c))) continue
    lastEnd[c.role] = start + dur
    out.push({ ...c, start, end: start + dur })
  }
  return out
}
