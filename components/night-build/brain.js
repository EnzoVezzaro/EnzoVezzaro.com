/* Adapted from AI Auth src/landing/brain.js (92d7f03).
MIT License

Copyright (c) 2026 AI Auth contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// Boxes have already been projected into the portfolio viewport, including
// iframe content. Reserve a target once per frame so agents never queue up.
const specialties = ['img, pre, [data-ev-part="image"]', 'h1, h2, h3, p, [data-ev-part="title"]', 'a, button, summary']

export function chooseTarget(agent, index, pool, used) {
  let best, high = -Infinity
  for (const candidate of pool) {
    const { el, left, top, width, height } = candidate
    if (used.has(el)) continue
    const distance = Math.hypot(left + width / 2 - agent.x, top + height / 2 - agent.y)
    const relevance = el.matches(specialties[index]) ? 1.6 : .5
    const novelty = 1 / (1 + (agent.visits.get(el) ?? 0) * .9)
    const recent = agent.target === el ? .25 : 1
    const score = relevance + novelty * 1.5 + recent * 1.3 - distance / 1100
    if (score > high) {
      high = score
      best = candidate
    }
  }
  if (best) agent.visits.set(best.el, (agent.visits.get(best.el) ?? 0) + 1)
  return best
}
