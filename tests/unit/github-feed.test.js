/** @jest-environment node */
import handler from '../../pages/api/github'

const original = global.fetch
const day = 86400000
const response = data => ({ ok: true, json: async () => data, text: async () => data })
const event = (repo, timestamp) => `<entry><title>EnzoVezzaro pushed ${repo}</title>
  <link href="https://github.com/EnzoVezzaro/${repo}/compare/1111111...abcdef0123"/>
  <published>${timestamp}</published></entry>`
const calendar = Array.from({length:196}, (_, i) => {
  const date = new Date(Date.UTC(2026,0,4) + i * day).toISOString().slice(0,10)
  return `<td data-date="${date}" id="contribution-day-${i}" data-level="${i%5}"></td>
    <tool-tip for="contribution-day-${i}">${i || 'No'} contributions on this day</tool-tip>`
}).reverse().join('')

async function load() {
  let result
  const res = {setHeader: jest.fn(), status: () => res, json: data => {result = JSON.parse(JSON.stringify(data))}}
  await handler({}, res)
  return result
}

afterAll(() => {
  global.fetch = original
  jest.restoreAllMocks()
})

test('GitHub data is sorted, coalesced, refreshed and never replaced with sample content', async () => {
  const clock = jest.spyOn(Date,'now').mockReturnValue(1000000000)
  global.fetch = jest.fn(async url => {
    if (url.endsWith('/contributions')) return response(calendar)
    if (url.endsWith('.atom')) return response(`<feed xmlns="atom">
      ${event('older','2026-12-16 22:10:00 UTC')}
      ${event('newest','2026-12-16 15:10:00 -0800')}
      <entry><title>invalid</title><link href="https://example.org"/><published>2026-12-17</published></entry>
      </feed>`)
    return response({login:'EnzoVezzaro', public_repos:0, followers:17})
  })
  const [first, second] = await Promise.all([load(), load()])
  expect(first).toEqual(second)
  expect(global.fetch).toHaveBeenCalledTimes(3)
  expect(first.profile.value.publicRepos).toBe(0)
  expect(first.feed.value.map(e=>e.repo)).toEqual(['newest','older'])
  expect(first.calendar.value).toHaveLength(196)
  expect(first.calendar.value[0]).toMatchObject({date:'2026-01-04',count:0})
  expect(first.calendar.value[193]).toMatchObject({count:193,level:3})

  clock.mockReturnValue(1000300001)
  global.fetch.mockImplementation(async url => {
    if (url === 'https://github.com/EnzoVezzaro') return response(
      '<span itemprop="name">Enzo</span><a itemprop="image" href="https://avatars.githubusercontent.com/u/1">' +
      '<a href="?tab=followers"><span>18</span></a>')
    return {ok:false,status:403}
  })
  const partial = await load()
  expect(partial.profile.value.followers).toBe(18)
  expect(partial.profile.value.following).toBeNull()
  expect(partial.feed.stale).toBe(true)
  expect(partial.feed.value).toEqual(first.feed.value)
  expect(partial.calendar.checkedAt).toBe(first.calendar.checkedAt)
  clock.mockReturnValue(1000300001 + day)
  global.fetch.mockRejectedValue(new Error('offline'))
  const offline = await load()
  expect(offline.feed.value).toBeNull()
  expect(offline.calendar.value).toBeNull()
  expect(offline.profile.value).toBeNull()
})
