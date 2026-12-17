/*
 * Refresh the portfolio's script-free copies from the public project sites.
 * Run with PORTFOLIO_PLAYWRIGHT set to a local Playwright install if needed.
 * Uses an unauthenticated browser context. Original sites are not modified.
 */
const fs = require('node:fs/promises')
const path = require('node:path')
const crypto = require('node:crypto')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const dir = path.resolve(__dirname, '../public/project-stage')
const projects = {
  kitty: 'https://kitty-game-composer.vercel.app/',
  proagents: 'https://proagents.reposell.dev/',
  quisqueya: 'https://github.com/EnzoVezzaro/Quisqueya',
  body4ai: 'https://www.body4ai.com/',
  garage: 'https://aigarage.nyc/#/2026',
}
const hex = str => crypto.createHash('sha256').update(str).digest('hex').slice(0,18)
const ext = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/avif':'avif','image/svg+xml':'svg','image/gif':'gif','image/x-icon':'ico','image/vnd.microsoft.icon':'ico','font/woff':'woff','font/woff2':'woff2','font/ttf':'ttf','font/otf':'otf','application/font-woff':'woff','application/font-woff2':'woff2','application/vnd.ms-fontobject':'eot'}
const onlyPublic = url => {
  try { const p = new URL(url); return p.protocol === 'https:' && !p.username && !p.password } catch { return false }
}
const resolve = (u, base) => { try { return new URL(u,base).href } catch { return '' } }
const escape = v => String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
async function rewrite(string, re, edit) {
  const bits = [...string.matchAll(re)]
  const values = await Promise.all(bits.map(edit))
  let from=0, result=''
  bits.forEach((match,i)=>{result += string.slice(from,match.index)+values[i];from=match.index+match[0].length})
  return result + string.slice(from)
}
const flight = new Map()
let active = 0
const queue = []
async function limited(fn) {
  if (active >= 14) await new Promise(r => queue.push(r)); else active++
  try { return await fn() } finally { const next=queue.shift(); if(next)next();else active-- }
}
async function asset(ctx, raw, base) {
  if (!raw) return ''
  if (raw.startsWith('data:') || raw.startsWith('#')) return raw
  const url=resolve(raw,base)
  if (!onlyPublic(url)) return ''
  if (flight.has(url)) return flight.get(url)
  const pending = limited(async () => {
    try {
      const r = await ctx.get(url,{ timeout: 12000, headers: {'accept':'image/avif,image/webp,image/svg+xml,image/*,font/woff2,*/*;q=0.8'} })
      if (!r.ok()) return ''
      const key = r.headers()['content-type']?.split(';')[0].toLowerCase()
      let suffix = ext[key]
      if(!suffix && /octet-stream/.test(key||'')){
        const match=new URL(r.url()).pathname.match(/\.(woff2?|ttf|otf|png|svg|jpe?g|webp|avif|gif)$/i)
        suffix=match?.[1].toLowerCase()
      }
      if (!suffix) return ''
      const data=await r.body()
      if(data.length > 2300000) return ''
      if(suffix==='svg' && /<script\b|\son[a-z]+\s*=/i.test(data.toString('utf8')))return ''
      const name=hex(url)+'.'+suffix
      await fs.writeFile(path.join(dir,'assets',name),data)
      return '/project-stage/assets/'+name
    }catch{return ''}
  })
  flight.set(url,pending)
  return pending
}
async function styles(ctx, source, base, level=0) {
  if (level < 2) source=await rewrite(source,/@import\s+(?:url\(\s*)?["']?([^"'\s);]+)["']?\s*\)?[^;]*;/gi,async ([,ref])=>{
    const link=resolve(ref,base)
    if(!onlyPublic(link))return ''
    try { const r=await limited(()=>ctx.get(link,{timeout:10000}));return r.ok()?styles(ctx,await r.text(),r.url(),level+1):'' } catch{return ''}
  })
  return rewrite(source,/url\(\s*(?:"([^"]*)"|'([^']*)'|([^"'\s)][^)]*?))\s*\)/gi,async ([,a,b,c])=>{
    const raw=(a??b??c??'').trim()
    const local=await asset(ctx,raw,base)
    return 'url("'+local.replaceAll('"','%22')+'")'
  })
}

async function run(browser,id,url) {
  const page=await browser.newPage({ viewport:{width:1440,height:900},reducedMotion:'reduce',colorScheme:id==='quisqueya'?'light':'dark' })
  try {
    const r=await page.goto(url,{waitUntil:'domcontentloaded',timeout:25000})
    if(!r?.ok())throw new Error(id+' source '+r?.status())
    await page.waitForTimeout(850)
    if(id==='body4ai'){
      const decline=page.getByRole('button',{name:'Decline',exact:true})
      if(await decline.isVisible()) await decline.click()
    }
    const full=await page.evaluate(()=>document.documentElement.scrollHeight)
    for(let y=0;y<full;y+=850){
      await page.evaluate(v=>scrollTo({top:v,behavior:'instant'}),y)
      await page.waitForTimeout(36)
    }
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
    await page.waitForTimeout(250)
    const data=await page.evaluate(({id})=>{
      const site=document.documentElement.cloneNode(true)
      const body=site.querySelector('body')
      const headItems=Array.from(document.querySelectorAll('style,link[rel~="stylesheet"]')).filter(el=>!el.disabled).map(el=>el.tagName==='STYLE'?{text:el.textContent,media:el.media}:{src:el.href,media:el.media})
      for(const el of body.querySelectorAll('script, iframe, object, embed, template, noscript, style,link,meta')) el.remove()
      for(const el of body.querySelectorAll('audio,video')){
        for(const sub of el.querySelectorAll('source,track'))sub.remove()
        el.removeAttribute('src');el.removeAttribute('autoplay');el.removeAttribute('controls')
      }
      if(id==='quisqueya'){
        for(const el of body.querySelectorAll('include-fragment, turbo-frame .Skeleton, dialog, [role=dialog], #js-global-screen-reader-notice'))el.remove()
      }
      const original=document.querySelector('main h1, h1')
      const selectors=['header, [role=banner], nav','.w26-hero, main h1, h1','main picture img, main img, .w26-hero svg, [role=main] img, svg.w26-layer','main a[href], main button, [role=main] a[href]']
      const candidates=selectors.map(sel=> [...body.querySelectorAll(sel)].filter(el=>!el.closest('[hidden]')).slice(0,4))
      candidates.forEach((list,j)=>list.forEach(el=>{if(!el.hasAttribute('data-portfolio-role'))el.setAttribute('data-portfolio-role',String(j))}))
      const assets=[]
      const values=[]
      for(const el of body.querySelectorAll('*')){
        for(const attr of Array.from(el.attributes)){
          const k=attr.name.toLowerCase(),v=attr.value
          if(k.startsWith('on') || ['srcdoc','integrity','nonce','ping','autofocus','formaction','action'].includes(k)){el.removeAttribute(k);continue}
          if(['src','poster','xlink:href'].includes(k) && !v.startsWith('#')){
            const token='__PSASSET'+assets.length+'__';assets.push({raw:v,token});el.setAttribute(k,token)
          } else if(k==='srcset'){
            if(v.trim().startsWith('data:')) { el.removeAttribute(k); continue }
            el.setAttribute(k,v.split(',').map(part=>{
              const [raw,...params]=part.trim().split(/\s+/)
              const token='__PSASSET'+assets.length+'__';assets.push({raw,token});return [token,...params].join(' ')
            }).join(', '))
          } else if (k==='style' && /url\(/i.test(v)){
            const token='__PSSTYLE'+values.length+'__';values.push({raw:v,token});el.setAttribute(k,token)
          } else if(k==='href' && !v.startsWith('#')){
            if(el.namespaceURI==='http://www.w3.org/2000/svg'){
              const token='__PSASSET'+assets.length+'__';assets.push({raw:v,token});el.setAttribute(k,token)
            }else{
              let link;try{link=new URL(v,location.href)}catch{}
              if(!link || !['https:','mailto:'].includes(link.protocol))el.removeAttribute(k)
              else el.setAttribute(k,link.href)
            }
          }
        }
        if(el.tagName==='IMG'){el.removeAttribute('loading');el.removeAttribute('fetchpriority')}
      }
      return { title:document.title, heading:original?.textContent?.trim()||'', lang:site.lang, attrs:[...site.attributes].filter(a=>a.name==='class'||a.name.startsWith('data-')).map(a=>[a.name,a.value]), body:body.outerHTML, headItems, assets, values, url:location.href }
    },{id})
    if(!data.title || /access denied|forbidden|not found|sign in to continue|just a moment/i.test(data.title))throw new Error(id+' got '+data.title)
    const ctx=page.context().request
    const collected = await Promise.all(data.headItems.map(async item=>{
      try {
        let css=item.text, base=data.url
        if(item.src){ const r=await limited(()=>ctx.get(item.src,{timeout:10000}));if(!r.ok())return '';css=await r.text();base=r.url() }
        if (!css) return ''
        const out = await styles(ctx,css,base)
        return '<style'+(item.media?' media="'+escape(item.media)+'"':'')+'>'+out.replace(/<\/style/gi,'<\\/style')+'</style>'
      }catch{return ''}
    }))
    const replacements=await Promise.all([...data.assets.map(({raw,token})=>asset(ctx,raw,data.url).then(a=>[token,a])),...data.values.map(({raw,token})=>styles(ctx,raw,data.url).then(a=>[token,a]))])
    const files=new Map(replacements)
    const body=data.body.replace(/__PS(?:ASSET|STYLE)\d+__/g,k=>escape(files.get(k)||''))
    const csp="default-src 'none'; script-src 'none'; style-src 'unsafe-inline' 'self'; img-src 'self' data:; font-src 'self' data:; media-src 'self'; object-src 'none'; form-action 'none'; base-uri 'none'"
    const fixing =
      'html{scroll-behavior:auto!important;overflow-x:hidden!important;scrollbar-width:none}html::-webkit-scrollbar{display:none}' +
      'body{overscroll-behavior:none}*{animation-duration:.001ms!important;transition-duration:.001ms!important;scroll-behavior:auto!important}' +
      (id==='garage'?'[data-sc-pin]{min-height:0!important}.sc-stage{position:relative!important;top:auto!important}[data-sc-in],[data-sc-cue],[data-sc-reveal],[data-sc-stagger]>*{opacity:1!important;visibility:visible!important;clip-path:none!important;transform:none!important}.w26-setups{height:auto!important;min-height:0!important}.w26-setups__stage{position:static!important;height:auto!important;overflow:visible!important;grid-template-rows:auto!important}.w26-setup{height:auto!important;min-height:370px}.w26-setup__media{min-height:230px}.w26-steps__spot,.w26-companion,.w26-card-cursors,.w26-badge{display:none!important}.w26-bar{position:static!important}.w26-closing__body{min-height:0!important}':'')
    const html='<!doctype html><html lang="'+escape(data.lang||'en')+'" '+data.attrs.map(([k,v])=>k+'="'+escape(v)+'"').join(' ')+'><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><title>'+escape(data.title)+'</title>'+collected.join('\n')+'<style>'+fixing+'</style></head>'+body+'</html>'
    let preview = html
    if (id==='body4ai') preview = await require('./optimize-body-preview.cjs')(html)
    if (id==='quisqueya') preview = require('./compact-repo-preview.cjs')(html)
    preview = require('./preview-images.cjs')(id, preview)
    await fs.writeFile(path.join(dir,id+'.html'),preview)
    console.log(JSON.stringify({id,title:data.title,heading:data.heading,originalHeight:full,bytes:preview.length,source:data.url}))
  } finally {await page.close()}
}
;(async()=>{
 await fs.mkdir(path.join(dir,'assets'),{recursive:true})
 const browser=await chromium.launch({headless:true, executablePath:process.env.CHROME_EXECUTABLE || undefined})
 try {
   const targets=Object.entries(projects).filter(([name])=>!process.argv[2]||process.argv[2]===name)
   const jobs=await Promise.allSettled(targets.map(([id,url])=>run(browser,id,url)))
   for(const job of jobs)if(job.status==='rejected'){console.error(job.reason);process.exitCode=1}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
