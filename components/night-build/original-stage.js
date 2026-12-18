// Each original project builds once when its preview enters the viewport.
// The document keeps its own markup, text and layout: edits are inline
// clip-path / translate / scale / rotate that are removed once complete.
import {
  BUILD_BEATS, ROLES, WORKERS, beatProgress, clamp, dragState, marqueeState,
  phases, progress, scheduleWalk, stagingFor, typeState,
} from './build-script'
import { stages } from './stage-registry'

export const childCSS = `
@property --ev-step { syntax:"<number>"; inherits:false; initial-value:0 }
html { scroll-behavior:auto!important }
/* Captured styles shorten animations to .001ms but leave infinite loops running. */
*, *::before, *::after { animation-iteration-count:1!important; transition:none!important }
html[data-ev-motion] [data-ev-active] { will-change:transform, clip-path }
`
const targetSelectors = {
  kitty: ['header.nav', '#hero-h', '.hero__logo', '.hero .btn-row'],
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
  // Preserve source masks and visually hidden labels when choosing edit targets.
  if (st.clipPath !== 'none' && !el.hasAttribute('data-ev-part') && !el.hasAttribute('data-ev-work')) return null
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
    // Keep cover artwork inside its own column while it moves into place.
    const box = !item.walk && item.role === 'image' ? slotV : clipBox(doc, item.node, view, shift)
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
  // Reveal related controls together, without dragging one through its siblings.
  if (role === 'frame' || role === 'link') return 'marquee'
  if (role === 'title' || role === 'caption') return 'type'
  if (role === 'image' && (r.height > view.h * 0.8 || r.width * r.height > view.w * view.h * 0.5)) return 'marquee'
  return 'drag'
}

function walkCandidates(doc, parts, scrollY, view, landmark) {
  const list = []
  for (const [role, kind, query] of walkKinds) {
    for (const el of (landmark ?? doc).querySelectorAll(query)) {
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
  const meter = total.querySelector('[data-project-rail] i')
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
  const photos = doc.querySelectorAll('img[data-preview-src]')
  const deferred = photos.length ? new win.IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      deferred.unobserve(target)
      target.decoding = 'async'
      if (target.dataset.previewSrcset) target.srcset = target.dataset.previewSrcset
      target.src = target.dataset.previewSrc
    }
  }, { root:doc, rootMargin:'200px' }) : null
  photos.forEach(photo => deferred.observe(photo))
  const styled = new Map()
  let parts = []
  let walk = []
  let metrics = null
  const duration = 2700
  let elapsed = 0
  let previousTime = null
  let animation = 0
  let visible = false
  let anchor = null
  const api = { pose: null, targets: [], finish }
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
    restoreAll()
    dimensions = dimensionsKey()
    const h = frame.clientHeight
    const view = { w: win.innerWidth, h: win.innerHeight }
    const scrollY = win.scrollY
    parts = selectParts(doc, id, scrollY, view.h).map(p => {
      const r = p.node.getBoundingClientRect()
      // Garage stacks its card below the title on phones. Dragging it from
      // the opposite corner would cover the headline at a paused edit.
      const drawInPlace = id === 'garage' && view.w < 600 && p.role === 'image'
      const kind = drawInPlace ? 'marquee' : heroKind(p.role, r, view)
      return shape(doc, { ...p, kind }, scrollY, view)
    })
    const captions = parts.filter(p => p.role === 'caption')
    captions.forEach((p, i) => { p.sub = [i, captions.length] })
    const title = parts.find(p => p.role === 'title')
    anchor = title ? [title.slot.x + 6, title.slot.y + title.slot.h + 8] : null
    const documentHeight = Math.max(doc.body.scrollHeight, doc.documentElement.scrollHeight)
    const { selected, travel } = previewCut(doc, id, scrollY, h, Math.max(0, documentHeight - h))
    const conflicts = (a, b) => nests(a.node, b.node)
    walk = scheduleWalk(walkCandidates(doc, parts, scrollY, view, selected), view.h, travel, conflicts)
      .map(w => shape(doc, w, scrollY, view))
    // Measure every slot before marking any node. Interleaving the two makes
    // the child document resolve styles again for every individual item.
    for (const part of parts) part.node.setAttribute('data-ev-part', part.role)
    for (const item of walk) item.node.setAttribute('data-ev-work', 'queued')
    api.targets = [...parts, ...walk]
    total.dataset.originalParts = parts.filter(p => p.role !== 'caption').length
    total.dataset.walkEdits = walk.length
    metrics = { travel, view, scrollY }
    total.dataset.previewDistance = Math.round(travel)
    if (!media.matches) { restoreAll(); return }
    draw()
  }

  function draw() {
    if (!metrics || !media.matches) return
    const { travel, view, scrollY } = metrics
    const p = clamp(elapsed / duration)
    const phase = p === 1 ? 'done' : visible ? 'build' : 'waiting'
    if (total.dataset.phase !== phase) total.dataset.phase = phase
    meter.style.setProperty('--scene-progress', p)
    const poses = WORKERS.map(() => null)
    const rests = WORKERS.map(() => null)
    const upcoming = WORKERS.map(() => null)
    const run = (item, u, attrs) => {
      const worker = item.role === 'caption' ? 1 : ROLES.indexOf(item.role)
      const edit = editFor(item, u, scrollY, view, anchor)
      const active = Boolean(edit.pose)
      apply(item.node, edit.style, u >= 1 ? 1 : edit.step, { ...attrs, 'data-ev-active': active ? WORKERS[worker] : null })
      if (active && !item.walk) poses[worker] = edit.pose
      else if (u >= 1) rests[worker] = edit.rest
      else if (!upcoming[worker]) upcoming[worker] = edit.rest
    }
    for (const item of parts) {
      run(item, item.role === 'caption' ? beatProgress('caption', p, item.sub) : beatProgress(item.role, p), {})
    }
    for (const item of walk) {
      // Finish the optional second view on the same clock as the cover.
      const u = p === 1 ? 1 : progress(p * travel, item.start, item.end)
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
    total.dispatchEvent(new Event('portfolio-stage-frame', { bubbles: true }))
  }

  function tick(time) {
    animation = 0
    if (previousTime !== null) elapsed = Math.min(duration, elapsed + time - previousTime)
    previousTime = time
    draw()
    if (elapsed < duration) animation = requestAnimationFrame(tick)
  }
  function finish() {
    cancelAnimationFrame(animation)
    animation = 0
    elapsed = duration
    draw()
  }
  function play() {
    if (!media.matches || !visible || elapsed >= duration) return
    if (!animation) {
      previousTime = null
      animation = requestAnimationFrame(tick)
    }
  }
  // Adjacent chapters share an edge. IntersectionObserver can report that
  // edge as intersecting even when no pixels of the next project are visible.
  const threshold = .05
  const entrance = new IntersectionObserver(entries => {
    for (const entry of entries) {
      visible = entry.intersectionRatio >= threshold
      if (visible) play()
      else if (animation) finish()
    }
  }, { threshold })
  entrance.observe(scene)

  function sync() {
    total.toggleAttribute('data-original-motion', media.matches)
    doc.documentElement.toggleAttribute('data-ev-motion', media.matches)
    if (!media.matches) {
      finish()
      api.pose = null
      total.dataset.phase = 'done'
    }
    layout()
    play()
  }
  let pending = 0
  function queueLayout() {
    if (pending) return
    pending = requestAnimationFrame(() => {
      pending = 0
      layout()
    })
  }
  // sync() already measured both elements. Ignore the initial observer
  // delivery unless a dimension really changed during attachment.
  let dimensions
  const ro = new ResizeObserver(() => {
    const next = dimensionsKey()
    if (next === dimensions) return
    dimensions = next
    queueLayout()
  })
  function dimensionsKey() {
    return [scene.clientWidth, scene.clientHeight, doc.body.offsetWidth, doc.body.offsetHeight].join('/')
  }
  ro.observe(scene)
  ro.observe(doc.body)
  sync()
  doc.fonts?.addEventListener('loadingdone', queueLayout)
  media.addEventListener('change', sync)
  return () => {
    doc.fonts?.removeEventListener('loadingdone', queueLayout)
    cancelAnimationFrame(pending)
    cancelAnimationFrame(animation)
    deferred?.disconnect()
    entrance.disconnect()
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
