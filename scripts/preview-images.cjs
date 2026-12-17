const fs = require('node:fs')
const path = require('node:path')

// Only use verified lossless siblings of these content-addressed files.
// A new upstream image hash naturally falls back to the original.
module.exports = function previewImages(id, html) {
  const optimized = html.replace(/\/project-stage\/assets\/([a-f0-9]{18})\.png/g, (original, hash) => {
    const variant = '/project-stage/assets/' + hash + '-lossless.webp'
    return fs.existsSync(path.join(__dirname, '../public', variant)) ? variant : original
  })
  // These galleries reserve both dimensions and sit below the opening scene.
  // The parent loads them when the inner viewport approaches each picture.
  const section = { kitty: 'discover', garage: 'w26-setups', body4ai: 'latest-reviews' }[id]
  if (!section) return optimized
  const start = optimized.indexOf('id="' + section + '"', optimized.indexOf('<body'))
  if (start < 0) return optimized
  return optimized.slice(0, start) + optimized.slice(start).replace(/<img\s[^>]*>/g, tag => {
    if (!tag.includes('width="') || !tag.includes('height="')) return tag
    return tag.replace(/ (src|srcset)=/g, ' data-preview-$1=')
  })
}
