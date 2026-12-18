const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')

async function check(browser,width,reduced){
  const page=await browser.newPage({viewport:{width,height:850},hasTouch:width<768,reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(9000)
  await page.goto(process.env.PORTFOLIO_BASE_URL||'http://localhost:43128/',{waitUntil:'domcontentloaded'})
  const button=name=>page.getByRole('button',{name,exact:true})
  const shot=async (name,el=page)=>{
    if(process.env.FOLIO_QA_DIR) await el.screenshot({path:process.env.FOLIO_QA_DIR+'/'+name+'-'+width+'.png'})
  }
  await button('View 2027 edition').click()
  if(!reduced)await button('Skip animation').click()
  const section=page.locator('#activism')
  await section.waitFor()
  // A dark theme token previously made the campaign nearly white on cream.
  const contrast=await section.evaluate(root=>{
    function luminance(color){
      const [r,g,b]=color.match(/\d+/g).slice(0,3).map(value=>{
        const v=Number(value)/255
        return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
      })
      return .2126*r+.7152*g+.0722*b
    }
    const bg=luminance(getComputedStyle(root).backgroundColor)
    return [...root.querySelectorAll('header small, h2, nav a')].map(el=>{
      const fg=luminance(getComputedStyle(el).color)
      return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)
    })
  })
  assert.equal(contrast.length,6)
  assert(contrast.every(ratio=>ratio>=4.5),'Campaign contrast: '+contrast.join(', '))
  const history=page.locator('#activism article')
  const dialog=page.getByRole('dialog')
  const leaf=page.getByRole('button',{name:/Change leaf color and move the ladybug/})
  const note=page.getByRole('figure',{name:'What the doctor wrote'})
  assert.equal(await note.locator('figcaption small').textContent(),'From our research')
  const facsimile=note.getByRole('button',{name:/Enlarge page 369/})
  assert.equal(await page.getByRole('region',{name:'From my archive'}).count(),0)
  assert.match(await note.locator('figcaption p').textContent(),/forgiven.*instrumento de la justicia/)
  assert.equal(await note.locator('cite').textContent(),'Andrés de Laguna · Anotación a la Materia médica de Dioscórides, libro III, 1555, p. 369')
  await leaf.scrollIntoViewIfNeeded()
  await facsimile.locator('img').evaluate(img=>img.decode())
  const leafBox=await leaf.boundingBox(), scanBox=await facsimile.boundingBox()
  assert(leafBox.x+leafBox.width<=scanBox.x && scanBox.x+scanBox.width<=width)
  assert(leafBox.y<scanBox.y+scanBox.height && scanBox.y<leafBox.y+leafBox.height)
  const stem=leaf.locator('svg > g')
  const pose=()=>stem.evaluate(el=>getComputedStyle(el).transform)
  const resting=await pose()
  assert.equal(await leaf.getAttribute('data-season'),'0')
  if(width>=768){
    const rect=await leaf.boundingBox()
    await page.mouse.move(rect.x+rect.width*.5,rect.y+rect.height*.5)
    await page.mouse.down()
    await page.mouse.move(rect.x+rect.width*.9,rect.y+rect.height*.8,{steps:5})
    await page.waitForTimeout(240)
    assert.notEqual(await pose(),resting)
    await page.mouse.up()
    await page.mouse.move(0,0)
    await page.waitForTimeout(750)
    assert.equal(await pose(),resting)
    assert.equal(await leaf.getAttribute('data-season'),'0','a drag is distinct from a tap')
  }
  for(const season of ['1','2','0']){
    if(width<768)await leaf.tap()
    else if(season==='1')await leaf.click()
    else await leaf.press(season==='2'?'Enter':'Space')
    assert.equal(await leaf.getAttribute('data-season'),season)
    const animations=await leaf.evaluate(el=>el.getAnimations({subtree:true}).length)
    assert(reduced ? animations===0 : animations>0)
    await page.waitForFunction(()=>!document.querySelector('#activism [data-season]').getAnimations({subtree:true}).length)
    assert(await leaf.evaluate(el=>{
      const title=new Range()
      title.selectNodeContents(document.getElementById('activism-title'))
      const box=el.getBoundingClientRect()
      return box.width>=44 && box.height>=44 && [...el.querySelectorAll('path,ellipse')].every(part=>{
        const r=part.getBoundingClientRect()
        return [...title.getClientRects()].every(line=>line.bottom<=r.top || line.right<=r.left)
      })
    }),'the illustration clears each line of the heading')
    await shot('leaf-'+season,note)
  }
  if(width<768)await facsimile.tap()
  else await facsimile.press('Enter')
  await dialog.waitFor()
  await dialog.locator('img').evaluate(img=>img.decode())
  assert.equal(await dialog.locator('img').getAttribute('src'),'/img/activism/archive/laguna.webp')
  assert.equal(await dialog.getByRole('button',{name:'Next'}).count(),0)
  await button('Zoom').click()
  await button('Fit').click()
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'detached'})
  await history.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await page.waitForTimeout(1500)
  await history.locator('img').evaluate(img=>img.decode())
  await shot('paper',history)
  const height=await history.evaluate(el=>el.offsetHeight)
  for(const [year,n] of [[1516,4],[1845,18],[1975,24],[1971,21]]){
    const yearButton=button(String(year))
    if(width<768) await yearButton.tap()
    else { await yearButton.focus(); await page.keyboard.press('Enter') }
    assert.equal(await yearButton.getAttribute('aria-pressed'),'true')
    const scan=button('Open page '+n+' of Del cáñamo a la marihuana')
    await scan.locator('img').evaluate(img=>img.decode())
    assert.equal(await history.evaluate(el=>el.offsetHeight),height)
    if(reduced) assert.equal(await scan.evaluate(el=>el.getAnimations({subtree:true}).length),0)
    await scan.click()
    await dialog.waitFor()
    await dialog.locator('img').evaluate(img=>img.decode())
    assert((await dialog.locator('img').getAttribute('src')).endsWith('page-'+String(n).padStart(2,'0')+'.webp'))
    await button('Close').click()
    await dialog.waitFor({state:'hidden'})
  }
  await button('Read from the beginning').click()
  await dialog.waitFor()
  await dialog.locator('img').evaluate(img=>img.decode())
  assert.match(await dialog.locator('img').getAttribute('src'),/page-01/)
  assert(await button('Previous').isDisabled())
  await page.keyboard.press('ArrowRight')
  assert.match(await dialog.locator('img').getAttribute('src'),/page-02/)
  await button('Zoom').click()
  await button('Fit').click()
  if(width===1440){
    for(let i=2;i<=29;i++){
      if(i>2) await page.keyboard.press('ArrowRight')
      await dialog.locator('img').evaluate(img=>img.decode())
    }
    assert(await button('Next').isDisabled())
  }
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  const training=page.locator('#certificates')
  await training.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  await page.waitForTimeout(900)
  for(const [i,file] of ['unsl','ops','ufhec','cochrane'].entries()){
    const row=training.locator('div > button[aria-haspopup]').nth(i)
    if(width>=768){
      await row.hover()
      assert.equal(await row.getAttribute('data-current'),'true')
      await row.focus()
      await page.keyboard.press('Enter')
    }else await row.tap()
    await dialog.waitFor()
    await dialog.locator('img').evaluate(img=>img.decode())
    assert((await dialog.locator('img').getAttribute('src')).endsWith(file+'.webp'))
    await button('Close').click()
    await dialog.waitFor({state:'hidden'})
  }
  await page.waitForTimeout(450)
  await shot('certificates',training)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.deepEqual(errors,[])
  console.log(width,'PASS')
  await page.close()
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE})
  try{ for(const width of [1440,320,390,820]) await check(browser,width,width===390) }
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
