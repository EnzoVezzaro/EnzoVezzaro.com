// The repository snapshot has no scripts or dynamic class names. Keep media
// queries and state rules, dropping only rules that require absent classes.
const postcss = require('postcss')

module.exports = function compactRepoPreview(html) {
  const classes = new Set()
  for (const [, value] of html.matchAll(/\sclass="([^"]*)"/g)) {
    for (const name of value.split(/\s+/)) classes.add(name)
  }
  function impossible(selector) {
    // A class in a negation, attribute, or selector list may be optional.
    if (/[\\(\[]/.test(selector)) return false
    for (const [, name] of selector.matchAll(/\.([\w-]+)(?=[\s.#:>+~]|$)/g)) {
      if (!classes.has(name)) return true
    }
    return false
  }
  return html.replace(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi, (_, tag, css) => {
    const sheet = postcss.parse(css, { from: undefined })
    sheet.walkRules(rule => {
      if (rule.selectors.every(impossible)) rule.remove()
    })
    return tag + sheet.toString() + '</style>'
  })
}
