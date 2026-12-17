import {
  BUILD_BEATS, beatProgress, dragState, marqueeState, phases, scheduleWalk, stagingFor, typeState,
} from '../../../components/night-build/build-script'

const glyphs = [{ x: 10, line: 0 }, { x: 20, line: 0 }, { x: 8, line: 1 }, { x: 18, line: 1 }]
const lines = [{ top: 0, bottom: 20, left: 0, right: 20 }, { top: 24, bottom: 44, left: 0, right: 18 }]

describe('build script', () => {
  it('splits a beat into approach, act and release', () => {
    expect(phases(0)).toEqual({ approach: 0, act: 0, release: 0 })
    expect(phases(1)).toEqual({ approach: 1, act: 1, release: 1 })
    const mid = phases(0.56)
    expect(mid.approach).toBe(1)
    expect(mid.act).toBeGreaterThan(0.3)
    expect(mid.act).toBeLessThan(0.7)
  })

  it('types characters progressively with a caret on the current line', () => {
    expect(typeState(glyphs, lines, 30, 44, 0).clip).toBe('polygon(0px 0px, 0px 0px, 0px 0px)')
    const half = typeState(glyphs, lines, 30, 44, 0.5)
    expect(half.shown).toBe(2)
    expect(half.caret).toEqual({ x: 20, top: 0, bottom: 20 })
    const three = typeState(glyphs, lines, 30, 44, 0.75)
    expect(three.caret.x).toBe(8)
    expect(three.caret.top).toBe(24)
    expect(three.clip).toContain('8px 22px')
    expect(typeState(glyphs, lines, 30, 44, 1).clip).toBeNull()
  })

  it('draws a marquee from the top-left corner and removes it once complete', () => {
    const m = marqueeState(200, 100, 0.5)
    expect(m.corner).toEqual([100, 50])
    expect(m.clip).toBe('polygon(0px 0px, 100px 0px, 100px 50px, 0px 50px)')
    expect(marqueeState(200, 100, 1).clip).toBeNull()
  })

  it('moves a block from staging into its slot with transforms only', () => {
    const slot = { x: 100, y: 100, w: 200, h: 100 }
    const stage = { dx: 300, dy: 200, scale: 0.6, rotate: 4 }
    const start = dragState(slot, stage, 0)
    expect(start.translate).toBe('300px 200px')
    expect(start.scale).toBe('0.6')
    const mid = dragState(slot, stage, 0.5)
    expect(mid.translate).toBe('150px 100px')
    const done = dragState(slot, stage, 1)
    expect(done.translate).toBeNull()
    expect(done.scale).toBeNull()
    // The hand moves with the block.
    expect(mid.grab[0]).toBeGreaterThan(done.grab[0])
    expect(start.grab[0]).toBeGreaterThan(mid.grab[0])
  })

  it('stages blocks visibly inside their clipping box and away from the slot', () => {
    const view = { w: 1440, h: 900 }
    const box = { x: 400, y: 60, w: 260, h: 260 }
    const slot = { x: 420, y: 80, w: 220, h: 180 }
    const st = stagingFor(slot, view, 'image', box)
    const cx = slot.x + slot.w / 2 + st.dx, cy = slot.y + slot.h / 2 + st.dy
    const hw = (slot.w * st.scale) / 2, hh = (slot.h * st.scale) / 2
    expect(cx - hw).toBeGreaterThanOrEqual(box.x)
    expect(cx + hw).toBeLessThanOrEqual(box.x + box.w)
    expect(cy + hh).toBeLessThanOrEqual(box.y + box.h)
    expect(Math.hypot(st.dx, st.dy)).toBeGreaterThan(20)
    const link = stagingFor({ x: 80, y: 500, w: 200, h: 44 }, view, 'link')
    expect(Math.hypot(link.dx, link.dy)).toBeGreaterThanOrEqual(60)
  })

  it('is a pure function of scroll, so reversing replays the same states', () => {
    const forward = [0.1, 0.3, 0.5, 0.7].map(p => beatProgress('image', p))
    const back = [0.7, 0.5, 0.3, 0.1].map(p => beatProgress('image', p)).reverse()
    expect(back).toEqual(forward)
    expect(beatProgress('frame', BUILD_BEATS.frame[1])).toBe(1)
  })

  it('schedules at most one active walk edit per cursor', () => {
    const c = [0, 1, 2, 3, 4, 5].map(i => ({ top: 1000 + i * 120, height: 60, role: i % 2 ? 'title' : 'image' }))
    const plan = scheduleWalk(c, 900, 4000)
    for (const role of ['title', 'image']) {
      const mine = plan.filter(p => p.role === role)
      for (let i = 1; i < mine.length; i++) expect(mine[i].start).toBeGreaterThanOrEqual(mine[i - 1].end)
    }
    expect(plan.every(p => p.end <= 4000)).toBe(true)
  })
})
