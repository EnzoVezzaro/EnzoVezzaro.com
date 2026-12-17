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
  const history=page.locator('#activism article')
  const dialog=page.getByRole('dialog')
  const leaf=page.locator('#activism header img')
  await leaf.scrollIntoViewIfNeeded()
  await leaf.evaluate(img=>img.decode())
  assert(await leaf.evaluate(img=>{
    const photo=img.getBoundingClientRect()
    const title=new Range()
    title.selectNodeContents(document.getElementById('activism-title'))
    // The stem starts about 12% in from the photograph's white edge.
    return photo.width>0 && [...title.getClientRects()].every(line=>
      line.bottom<=photo.top || line.right<=photo.left+photo.width*.12)
  }),'the leaf clears each line of the heading')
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
  const training=page.locator('#activism section')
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
