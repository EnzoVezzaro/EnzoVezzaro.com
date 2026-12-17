const USER = 'EnzoVezzaro'
const PROFILE = 'https://github.com/' + USER
const REFRESH = 5 * 60 * 1000
const DAY = 86400000

function decode(text = '') {
  return text.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim()
}

async function read(url, json = false) {
  const headers = { 'User-Agent': 'enzo-portfolio', 'Accept-Language': 'en' }
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(6000) })
  if (!res.ok) throw new Error('GitHub HTTP ' + res.status)
  return json ? res.json() : res.text()
}

async function getProfile() {
  try {
    const p = await read('https://api.github.com/users/' + USER, true)
    if (p.login !== USER) throw new Error('Unexpected profile')
    return {
      name: p.name || p.login, avatarUrl: p.avatar_url, bio: p.bio, location: p.location,
      publicRepos: p.public_repos, followers: p.followers, following: p.following,
    }
  } catch {
    // The unauthenticated REST quota is shared by everyone on the server IP.
    const html = await read(PROFILE)
    const name = decode(html.match(/itemprop="name">\s*([^<]+)/)?.[1])
    const avatarUrl = html.match(/itemprop="image" href="(https:\/\/avatars\.githubusercontent\.com\/[^"]+)"/)?.[1]
    if (!name || !avatarUrl) throw new Error('Missing profile')
    const count = text => text ? Number(text.replace(/,/g, '')) : null
    const connections = tab => {
      const link = html.split('?tab=' + tab + '">')[1]?.split('</a>')[0]
      return count(link?.match(/<span[^>]*>([\d,]+)<\/span>/)?.[1])
    }
    return {
      name, avatarUrl, bio: decode(html.match(/data-bio-text="([^"]*)"/)?.[1]),
      location: decode(html.match(/aria-label="Home location: ([^"]+)"/)?.[1]),
      publicRepos: count(html.match(/Repositories\s*<span title="([\d,]+)"/)?.[1]),
      followers: connections('followers'), following: connections('following'),
    }
  }
}

async function getFeed() {
  const xml = await read(PROFILE + '.atom')
  if (!xml.includes('<feed ')) throw new Error('Invalid feed')
  const events = []
  for (const [, entry] of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const title = decode(entry.match(/<title[^>]*>([^<]+)<\/title>/)?.[1]).replace(/^EnzoVezzaro\s+/, '')
    const link = decode(entry.match(/<link[^>]*href="([^"]+)"/)?.[1])
    const repo = link.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)/)
    const raw = entry.match(/<published>([^<]+)<\/published>/)?.[1]
    const time = Date.parse(raw?.replace(' ', 'T').replace(' UTC', 'Z').replace(/ ([+-]\d\d)(\d\d)$/, '$1:$2'))
    if (!title || !repo || !Number.isFinite(time)) continue
    const name = repo[1] === USER ? repo[2] : repo[1] + '/' + repo[2]
    let action = title.endsWith(' ' + name) ? title.slice(0, -name.length).trim() : title
    const number = link.match(/\/(?:pull|issues)\/(\d+)/)?.[1]
    const commit = link.match(/\.\.\.([a-f0-9]{7})[a-f0-9]*$/i)?.[1]
    if (action === 'pushed') action = 'pushed' + (commit ? ' ' + commit : '') + ' to'
    if (action === 'created a branch') action += ' in'
    events.push({ action, repo: number ? name + '#' + number : name, link, published: new Date(time).toISOString() })
  }
  if (xml.includes('<entry>') && !events.length) throw new Error('Unreadable activity')
  return events.sort((a,b) => b.published.localeCompare(a.published)).slice(0, 5)
}

async function getCalendar() {
  // Public contribution cells are grouped by weekday, not in date order.
  const html = await read('https://github.com/users/' + USER + '/contributions')
  const counts = new Map()
  for (const [, id, value] of html.matchAll(/<tool-tip[^>]*for="(contribution-day-[^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on/g)) {
    counts.set(id, value === 'No' ? 0 : Number(value.replace(/,/g, '')))
  }
  const days = []
  for (const [cell] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = cell.match(/data-date="(\d{4}-\d\d-\d\d)"/)?.[1]
    const level = cell.match(/data-level="([0-4])"/)?.[1]
    const count = counts.get(cell.match(/\bid="([^"]+)"/)?.[1])
    if (date && level && Number.isFinite(count)) days.push({ date, level: Number(level), count })
  }
  days.sort((a,b) => a.date.localeCompare(b.date))
  if (!days.length) throw new Error('Missing calendar')
  const last = new Date(days.at(-1).date)
  const length = 27 * 7 + last.getUTCDay() + 1
  const recent = days.slice(-length)
  if (recent.length !== length || recent.some((d,i) => Date.parse(d.date) !== last.getTime() - (length-1-i)*DAY)) {
    throw new Error('Incomplete calendar')
  }
  return recent
}

// Coalesce concurrent visits and retain only previous successful public results.
const sources = { profile: getProfile, feed: getFeed, calendar: getCalendar }
const cache = {}
let pending, nextCheck = 0
async function update() {
  await Promise.all(Object.entries(sources).map(async ([key, load]) => {
    try {
      const value = await load()
      cache[key] = { value, checkedAt: Date.now(), stale: false }
    } catch {
      if (cache[key] && Date.now() - cache[key].checkedAt < DAY) cache[key].stale = true
      else cache[key] = { value: null, checkedAt: null, stale: true }
    }
  }))
  nextCheck = Date.now() + (Object.values(cache).some(source => source.stale) ? 60000 : REFRESH)
}

export default async function handler(req, res) {
  if (Date.now() >= nextCheck) {
    pending ??= update().finally(() => { pending = null })
    await pending
  }
  res.setHeader('Cache-Control', 'no-store')
  res.status(200).json(cache)
}
