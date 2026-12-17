// The sandboxed frame can't use browser lazy loading. Keep the full catalog
// markup for geometry but let the parent request photos only when needed.
const fs = require('node:fs/promises')
const path = require('node:path')
const dir = path.join(__dirname, '../public/project-stage')

module.exports = async function optimizeBodyPreview(html) {
  const sharp = require('sharp')
  // The captured English edition has no need for the Chinese font subsets.
  html = html.replace(/@font-face\s*\{\s*font-family: 'Noto (?:Sans|Serif) SC';[^}]*\}/g, '')
  const hardware = html.indexOf('<section class="hardware-section')
  if (hardware !== -1) {
    html = html.slice(0, hardware) + html.slice(hardware).replace(/<img src=/g, '<img data-preview-src=')
  }
  // The hardware strip displays small cutouts, some originally 3000px wide.
  for (const [, file] of html.matchAll(/<img src="\/project-stage\/assets\/([a-f0-9]{18}\.\w+)"[^>]*width="120" height="64"/g)) {
    const thumb = file.split('.')[0] + '-240.webp'
    await sharp(path.join(dir, 'assets', file)).resize(240, 240, {fit:'inside', withoutEnlargement:true})
      .webp({quality:88}).toFile(path.join(dir, 'assets', thumb))
    html = html.replace('/project-stage/assets/' + file, '/project-stage/assets/' + thumb)
  }
  return html
}
