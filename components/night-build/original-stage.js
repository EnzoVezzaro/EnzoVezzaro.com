// Drives one original project document from the outer page's scroll.
// The document keeps its own markup, text and layout: edits are inline
// clip-path / translate / scale / rotate that are removed once complete.
import {
  BUILD_BEATS, ROLES, WORKERS, beatProgress, clamp, dragState, marqueeState,
  phases, progress, scheduleWalk, stagingFor, typeState,
} from './build-script'
import { stages } from './stage-registry'

export const childCSS = `
html { scroll-behavior:auto!important }
html[data-ev-measure] [data-ev-part], html[data-ev-measure] [data-ev-work] { translate:none!important; scale:none!important; rotate:none!important }
html[data-ev-motion] [data-ev-active] { will-change:transform, clip-path }
`
const targetSelectors = {
  kitty: ['header.nav', '#hero-h', '.hero__logo', '.hero a.btn--primary, main a.btn--primary'],
  proagents: ['.pa-nav', '#hero-title', null, '.pa-hero__actions'],
  quisqueya: ['main header.GlobalNav, header', '[data-testid="repo-name-wrapper"], .markdown-body h1', '[class*="sidebarSection"], main table', '[data-variant="primary"], main a[href*="/branches"]'],
  body4ai: ['#top', '#hero-title', '.hero-visual', '.hero-actions, .hero-primary'],
  garage: ['.w26-bar', '#w26-title', '.w26-static-logo--hero, .w26-hero__card', '.w26-hero__foot .w26-pill, .w26-hero__card-open'],
}
// One authored follow-on section per source. Keep the iframe original and
// bound the outer scroll to the showcase rather than replaying the whole site.
const previewSelectors = {
  kitty: '#discover',
  proagents: 'main > .pa-section',
  quisqueya: '.markdown-body',
  body4ai: '#latest-reviews',
  garage: '.w26-cut--situation',
}

function previewCut(doc, id, scrollY, h, max) {
  const selected = doc.querySelector(previewSelectors[id])
  const r = selected?.getBoundingClientRect()
  if (!r || r.height < 2) return { selected: null, travel: Math.min(max, h * .95) }
  const start = r.top + scrollY
  const depth = Math.min(r.height, h * .78)
  // Put the authored heading and a meaningful chunk of content in the final
  // viewport, without pushing to a second follow-on section or source footer.
  const end = Math.max(start - h * .16, start + depth - h * .83)
  return { selected, travel: clamp(end, 0, max) }
}
const common = ['header, nav, [role=banner]', 'main h1, h1', 'main img, main picture, main [role=img]', 'main a[href], main button']
const NOUN = { frame: 'navigation', title: 'headline', caption: 'intro', image: 'artwork', link: 'controls' }
const WALK_NOUN = { frame: 'section', title: 'heading', image: 'image', link: 'button' }
const VERB = { marquee: 'Drawing', type: 'Typing', drag: 'Placing' }
const walkKinds = [
  ['title', 'type', 'h2, h3'],
  ['image', 'drag', 'img, picture, video, svg, figure, canvas'],
  ['frame', 'marquee', 'article, li, blockquote, pre, table, [class*="card" i], [class*="tile" i], [class*="panel" i]'],
  ['link', 'drag', 'a[class*="btn" i], a[class*="button" i], button, [role="button"], a[class*="pill" i], a[class*="cta" i]'],
]

const nests = (a, b) => a === b || a.contains(b) || b.contains(a)

function visibleBox(doc, el) {
  const r = el.getBoundingClientRect()
  const st = doc.defaultView.getComputedStyle(el)
  if (r.width < 10 || r.height < 10 || st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.1) return null
  if (el.closest('[hidden],[aria-hidden="true"]')) return null
  return r
}
function pinned(doc, el) {
  for (let n = el; n && n !== doc.body; n = n.parentElement) {
    const pos = doc.defaultView.getComputedStyle(n).position
    if (pos === 'fixed' || pos === 'sticky') return true
  }
  return false
}

// Right edge of every visible character, grouped into rendered lines.
export function measureText(doc, el, box) {
  const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const range = doc.createRange()
  const glyphs = []
  const lines = []
  let total = 0
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const text = t.nodeValue
    for (let i = 0; i < text.length; i++) {
      if (++total > 420) return null
      if (/\s/.test(text[i])) continue
      range.setStart(t, i)
      range.setEnd(t, i + 1)
      const rects = range.getClientRects()
      const r = rects[rects.length - 1]
      if (!r || r.width === 0) continue
      const top = r.top - box.top
      const bottom = r.bottom - box.top
      let line = lines[lines.length - 1]
      if (!line || Math.abs(top - line.top) > (r.height * 0.5)) {
        line = { top, bottom, left: r.left - box.left, right: r.right - box.left }
        lines.push(line)
      }
      line.top = Math.min(line.top, top)
      line.bottom = Math.max(line.bottom, bottom)
      line.right = Math.max(line.right, r.right - box.left)
      line.left = Math.min(line.left, r.left - box.left)
      glyphs.push({ x: r.right - box.left, line: lines.length - 1 })
    }
  }
  return glyphs.length ? { glyphs, lines } : null
}

function selectParts(doc, id, scrollY, viewH) {
  const selector = targetSelectors[id] ?? common
  const parts = []
  const taken = el => parts.some(p => nests(p.node, el))
  selector.forEach((entry, j) => {
    if (!entry) return
    const found = [...doc.querySelectorAll(entry)].map(el => ({ el, r: visibleBox(doc, el) }))
      .filter(({ el, r }) => r && r.top + scrollY < viewH * 1.15 && r.bottom + scrollY > 0 && !taken(el))
    const pick = j === 2 ? found.find(f => f.r.width > 95) ?? found[0] : found[0]
    if (pick) parts.push({ node: pick.el, role: ROLES[j] })
  })
  const heading = parts.find(p => p.role === 'title')?.node
  const area = heading && (heading.closest('section') || heading.parentElement?.parentElement)
  if (area) {
    const prose = id === 'proagents' ? '.pa-hero__lede' : 'p'
    const captions = [...area.querySelectorAll(prose)].filter(el => visibleBox(doc, el) && !taken(el)).slice(0, 2)
    captions.forEach(el => parts.push({ node: el, role: 'caption' }))
  }
  return parts
}

function shape(doc, item, scrollY, view) {
  const r = item.node.getBoundingClientRect()
  item.slot = { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }
  if (item.kind === 'type') {
    const text = measureText(doc, item.node, r)
    if (text) Object.assign(item, text)
    else item.kind = 'marquee'
  }
  if (item.kind === 'drag') {
    // Stage where the block will be when its edit runs: the hero at the top,
    // a later block where the document has scrolled to mid-edit.
    const shift = item.walk ? scrollY - (item.start + (item.end - item.start) * 0.56) : scrollY
    const slotV = { x: r.left, y: r.top + shift, w: r.width, h: r.height }
    const box = clipBox(doc, item.node, view, shift)
    item.stage = stagingFor(slotV, view, item.role, box)
  }
  return item
}

// The area a block stays visible in: the viewport, narrowed by any ancestor
// that clips its overflow.
function clipBox(doc, el, view, shift) {
  let l = 0, t = 0, r = view.w, b = view.h
  for (let n = el.parentElement; n && n !== doc.body && n !== doc.documentElement; n = n.parentElement) {
    const st = doc.defaultView.getComputedStyle(n)
    if (/hidden|clip|auto|scroll/.test(st.overflowX + st.overflowY) || st.clipPath !== 'none') {
      const q = n.getBoundingClientRect()
      l = Math.max(l, q.left); r = Math.min(r, q.right)
      t = Math.max(t, q.top + shift); b = Math.min(b, q.bottom + shift)
    }
  }
  return { x: l, y: t, w: Math.max(0, r - l), h: Math.max(0, b - t) }
}

function heroKind(role, r, view) {
  // A full-width button has no clear landing lane on a narrow screen.
  // Draw it at its real position instead of dragging it over the copy.
  if (role === 'frame' || (role === 'link' && view.w < 600)) return 'marquee'
  if (role === 'title' || role === 'caption') return 'type'
  if (role === 'image' && (r.height > view.h * 0.8 || r.width * r.height > view.w * view.h * 0.5)) return 'marquee'
  return 'drag'
}

function walkCandidates(doc, parts, scrollY, view, landmark) {
  const list = []
  for (const [role, kind, query] of walkKinds) {
    for (const el of doc.querySelectorAll(query)) {
      if (landmark && !landmark.contains(el)) continue
      const r = visibleBox(doc, el)
      if (!r || r.width > view.w * 1.02 || (!landmark && r.top + scrollY < view.h)) continue
      if (kind === 'type' && (r.height > 260 || el.textContent.trim().length < 2)) continue
      if (role === 'image' && (r.width < 110 || r.height < 80 || r.height > view.h * 0.7 || r.width * r.height > view.w * view.h * 0.5)) continue
      if (role === 'frame' && (r.width < 140 || r.height < 70 || r.height > view.h * 0.75)) continue
      if (role === 'link' && (r.width < 56 || r.height < 26 || r.height > 96 || !el.textContent.trim())) continue
      if (parts.some(p => nests(p.node, el)) || pinned(doc, el)) continue
      list.push({ node: el, role, kind, top: r.top + scrollY, height: r.height, walk: true })
    }
  }
  return list
}

function pointOnRect(R, t) {
  const per = 2 * (R.w + R.h)
  let d = clamp(t) * per
  if (d <= R.w) return [R.x + d, R.y]
  d -= R.w
  if (d <= R.h) return [R.x + R.w, R.y + d]
  d -= R.h
  if (d <= R.w) return [R.x + R.w - d, R.y + R.h]
  return [R.x, R.y + R.h - (d - R.w)]
}

// The edit and the cursor pose for one item at local progress u.
export function editFor(item, u, scrollY, view, anchor) {
  const R = { ...item.slot, y: item.slot.y - scrollY }
  const ph = phases(u)
  const out = { style: { clip: null, translate: null, scale: null, rotate: null }, step: ph.act, pose: null }
  let end
  if (item.kind === 'marquee') {
    const band = [clamp(-R.y, 0, R.h), clamp(view.h - R.y, 0, R.h)]
    const m = marqueeState(R.w, R.h, ph.act, band)
    out.style.clip = m.clip
    end = [R.x + m.corner[0], R.y + m.corner[1]]
  } else if (item.kind === 'type') {
    const t = typeState(item.glyphs, item.lines, R.w, R.h, ph.act)
    out.style.clip = t.clip
    const c = t.caret ?? { x: item.lines.at(-1).right, top: item.lines.at(-1).top, bottom: item.lines.at(-1).bottom }
    end = [R.x + c.x + 2, R.y + c.bottom - Math.min(10, (c.bottom - c.top) * 0.25)]
    if (u > 0 && u < 1 && ph.act > 0 && ph.act < 1) out.caret = { x: R.x + c.x + 2, top: R.y + c.top, bottom: R.y + c.bottom }
  } else {
    const d = dragState(R, item.stage, ph.act)
    out.style.translate = d.translate
    out.style.scale = d.scale
    out.style.rotate = d.rotate
    // Keep offscreen inventory out of the staging area until its edit begins.
    if (item.walk && u <= 0) out.style.clip = 'inset(50%)'
    end = d.grab
  }
  if (u <= 0 || u >= 1) {
    if (u >= 1) out.style = { clip: null, translate: null, scale: null, rotate: null }
    out.rest = u >= 1 ? end : pointOnRect(R, 0)
    return out
  }
  let point = end
  let verb = VERB[item.kind]
  if (ph.approach < 1) {
    verb = 'Marking'
    const trace = item.kind === 'drag' ? progress(ph.approach, 0, 0.7) : ph.approach
    point = pointOnRect(R, trace)
    if (item.kind === 'drag' && ph.approach > 0.7) {
      const k = progress(ph.approach, 0.7, 1)
      const [sx, sy] = pointOnRect(R, 1)
      point = [sx + (end[0] - sx) * k, sy + (end[1] - sy) * k]
    }
  } else if (ph.release > 0) verb = 'Placed'
  const traced = ph.approach < 1 ? (item.kind === 'drag' ? progress(ph.approach, 0, 0.7) : ph.approach) : 1 - ph.release
  out.pose = {
    x: point[0], y: point[1], active: true,
    label: verb + ' ' + (item.walk ? WALK_NOUN : NOUN)[item.role],
    guide: { ...R, draw: traced },
    caret: out.caret ?? null,
    wire: item.role === 'link' && anchor && !item.walk
      ? { x1: anchor[0], y1: anchor[1] - scrollY, x2: R.x, y2: R.y + R.h / 2, draw: ph.approach < 1 ? ph.approach : 1 - ph.release }
      : null,
  }
  return out
}

export function attachStage({ id, total, frame }) {
  const doc = frame.contentDocument
  const win = frame.contentWindow
  const scene = frame.parentElement
  const media = matchMedia('(prefers-reduced-motion: no-preference)')
  const sheet = doc.createElement('style')
  sheet.textContent = childCSS + (id === 'proagents' ? `
/* Real frames of the source canvas. The inert preview does not run its renderer. */
.pa-hero__canvas {
  width:100%!important; height:100%!important;
  background:url('/project-stage/assets/proagents-hero-wide.webp') center / cover no-repeat;
}
@media (max-width:700px) {
  .pa-hero__canvas { background-image:url('/project-stage/assets/proagents-hero-phone.webp'); }
}
` : '') + (id === 'body4ai' ? `
/* The embedded copy must not run its own entrance over the cursor's edits. */
.hero-kicker, .hero-copy h1, .hero-description, .hero-actions, .hero-visual, .hero-visual [style*="animation-delay"] {
  animation: none !important;
}
` : '') + (id === 'garage' ? `
/* A deep scroll capture can leave the source engine's inner line spans at
   opacity zero after the engine is removed. Keep its original text visible. */
.w26 .sc-split__i { opacity:1!important; transform:none!important; }
` : '')
  doc.head.append(sheet)
  const styled = new Map()
  let parts = []
  let walk = []
  let metrics = null
  let previous = -1
  let lastOffset = null
  let anchor = null
  const api = { pose: null, sync: draw }
  stages.set(total, api)

  const PROPS = [['clip', 'clip-path'], ['translate', 'translate'], ['scale', 'scale'], ['rotate', 'rotate']]
  function apply(node, style, step, attrs) {
    let rec = styled.get(node)
    if (!rec) {
      rec = { orig: Object.fromEntries(PROPS.map(([, css]) => [css, node.style.getPropertyValue(css)])), key: '' }
      styled.set(node, rec)
    }
    const key = PROPS.map(([k]) => style[k]).join('|') + '|' + step.toFixed(3) + '|' + JSON.stringify(attrs)
    if (key === rec.key) return
    rec.key = key
    for (const [k, css] of PROPS) {
      const value = style[k] ?? rec.orig[css]
      if (value) node.style.setProperty(css, value)
      else node.style.removeProperty(css)
    }
    node.style.setProperty('--ev-step', step.toFixed(3))
    for (const [name, value] of Object.entries(attrs)) {
      if (value == null) node.removeAttribute(name)
      else if (node.getAttribute(name) !== value) node.setAttribute(name, value)
    }
  }
  function restoreAll() {
    styled.forEach((rec, node) => {
      for (const [, css] of PROPS) {
        if (rec.orig[css]) node.style.setProperty(css, rec.orig[css])
        else node.style.removeProperty(css)
      }
      node.style.removeProperty('--ev-step')
      if (!node.getAttribute('style')) node.removeAttribute('style')
      ;['data-ev-part', 'data-ev-work', 'data-ev-active'].forEach(a => node.removeAttribute(a))
    })
    styled.clear()
    doc.querySelectorAll('[data-ev-part],[data-ev-work],[data-ev-active]').forEach(node => {
      ;['data-ev-part', 'data-ev-work', 'data-ev-active'].forEach(a => node.removeAttribute(a))
    })
  }

  function layout() {
    const h = frame.clientHeight
    const view = { w: win.innerWidth, h: win.innerHeight }
    const scrollY = win.scrollY
    restoreAll()
    doc.documentElement.setAttribute('data-ev-measure', '')
    parts = selectParts(doc, id, scrollY, view.h).map(p => {
      p.node.setAttribute('data-ev-part', p.role)
      const r = p.node.getBoundingClientRect()
      return shape(doc, { ...p, kind: heroKind(p.role, r, view) }, scrollY, view)
    })
    const captions = parts.filter(p => p.role === 'caption')
    captions.forEach((p, i) => { p.sub = [i, captions.length] })
    const title = parts.find(p => p.role === 'title')
    anchor = title ? [title.slot.x + 6, title.slot.y + title.slot.h + 8] : null
    const documentHeight = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight)
    const { selected, travel } = previewCut(doc, id, scrollY, h, Math.max(0, documentHeight - h))
    const conflicts = (a, b) => nests(a.node, b.node)
    walk = scheduleWalk(walkCandidates(doc, parts, scrollY, view, selected), view.h, travel, conflicts)
      .map(w => {
        w.node.setAttribute('data-ev-work', 'queued')
        return shape(doc, w, scrollY, view)
      })
    doc.documentElement.removeAttribute('data-ev-measure')
    total.dataset.originalParts = parts.filter(p => p.role !== 'caption').length
    total.dataset.walkEdits = walk.length
    // The chapter reserves its whole track in CSS before the iframe loads.
    const track = Math.max(1, total.clientHeight - scene.clientHeight)
    metrics = { travel, build: track * .54, tour: track * .37, hold: track * .09, view }
    total.dataset.previewDistance = Math.round(travel)
    total.dataset.buildDistance = Math.round(metrics.build)
    total.dataset.tourDistance = Math.round(metrics.tour)
    if (!media.matches) { restoreAll(); return }
    previous = -1
    lastOffset = null
    draw()
  }

  function draw(rect = total.getBoundingClientRect()) {
    if (!metrics || !media.matches) return
    const enterLead = metrics.build * 0.05
    const offset = clamp(enterLead - rect.top, 0, metrics.build + metrics.tour + metrics.hold)
    if (lastOffset === offset) return
    lastOffset = offset
    const { build, tour, travel, view } = metrics
    const p = clamp(offset / build)
    const browse = clamp((offset - build) / tour)
    const advance = progress(offset, build + scene.clientHeight * .22, build + tour)
    // Cover repository file listings briskly, then slow at the authored README.
    const sweep = id === 'quisqueya' ? 1 - (1 - advance) ** 2 : advance
    // Ease into and out of the original page without delaying the native scroll.
    const easeEnds = x => x < .10 ? x * x / .18 : x > .90 ? 1 - (1 - x) ** 2 / .18 : (x - .05) / .90
    const amount = Math.round(easeEnds(sweep) * travel)
    const phase = p < 1 ? 'build' : browse < 1 ? 'walk' : 'done'
    if (total.dataset.phase !== phase) total.dataset.phase = phase
    if (amount !== previous) {
      win.scrollTo({ top: amount, behavior: 'instant' })
      previous = amount
    }
    const scrollY = amount
    total.style.setProperty('--scene-progress', clamp(offset / (build + tour + metrics.hold)))
    const poses = WORKERS.map(() => null)
    const rests = WORKERS.map(() => null)
    const upcoming = WORKERS.map(() => null)
    const run = (item, u, attrs) => {
      const worker = item.role === 'caption' ? 1 : ROLES.indexOf(item.role)
      const edit = editFor(item, u, scrollY, view, anchor)
      const active = Boolean(edit.pose)
      apply(item.node, edit.style, u >= 1 ? 1 : edit.step, { ...attrs, 'data-ev-active': active ? WORKERS[worker] : null })
      if (active) poses[worker] = edit.pose
      else if (u >= 1) rests[worker] = edit.rest
      else if (!upcoming[worker]) upcoming[worker] = edit.rest
    }
    for (const item of parts) {
      run(item, item.role === 'caption' ? beatProgress('caption', p, item.sub) : beatProgress(item.role, p), {})
    }
    for (const item of walk) {
      // The browser scrolls whole pixels, while the final edit can end at a fractional offset.
      const u = phase === "done" ? 1 : progress(scrollY, item.start, item.end)
      run(item, u, { 'data-ev-work': u <= 0 ? 'queued' : u >= 1 ? 'built' : 'building' })
    }
    api.pose = {
      phase,
      view,
      roles: poses.map((pose, i) => {
        if (pose) return pose
        const inView = pt => pt && pt[1] > 0 && pt[1] < view.h
        const next = upcoming[i]
        const point = inView(next) ? next : inView(rests[i]) ? rests[i] : next && next[1] < view.h * 1.1 ? next : null
        return point ? { x: point[0], y: point[1], active: false, label: point === next ? 'Next edit' : 'Ready' } : null
      }),
    }
  }
  function sync() {
    previous = -1
    total.toggleAttribute('data-original-motion', media.matches)
    doc.documentElement.toggleAttribute('data-ev-motion', media.matches)
    if (!media.matches) { win.scrollTo(0, 0); api.pose = null }
    layout()
  }
  let pending = 0
  const ro = new ResizeObserver(() => { cancelAnimationFrame(pending); pending = requestAnimationFrame(layout) })
  ro.observe(scene)
  ro.observe(doc.body)
  let disposed = false
  doc.fonts?.ready.then(() => { if (!disposed) layout() })
  // The previews build from the outer page's scroll, independent of any cursor overlay.
  const onScroll = () => { if (media.matches) draw() }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
  sync()
  media.addEventListener('change', sync)
  return () => {
    disposed = true
    cancelAnimationFrame(pending)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    ro.disconnect()
    media.removeEventListener('change', sync)
    stages.delete(total)
    restoreAll()
    sheet.remove()
    doc.documentElement.removeAttribute('data-ev-motion')
    total.removeAttribute('data-original-motion')
  }
}

export { BUILD_BEATS }
