const assert = require('node:assert/strict')
const { chromium } = require(process.env.PORTFOLIO_PLAYWRIGHT || 'playwright')
const fs=require('node:fs')
const out=process.env.FOLIO_QA_DIR || '/tmp/portfolio-2027-evidence'
const base=process.env.PORTFOLIO_BASE_URL || 'http://127.0.0.1:4177'
fs.mkdirSync(out,{recursive:true})
;(async()=>{
 const browser = await chromium.launch({ executablePath:process.env.CHROME_EXECUTABLE || undefined, headless:true, args:['--no-sandbox'] })
 try {
   const dims = [['desktop',{width:1440,height:960},'no-preference'],['mobile',{width:390,height:844},'no-preference'],['small',{width:320,height:720},'no-preference'],['reduced',{width:390,height:844},'reduce']]
   for (const [name,viewport,reducedMotion] of dims) {
     const p=await browser.newPage({viewport,reducedMotion})
     const fail = []; p.on('pageerror', e=>fail.push(e.message))
     await p.goto(base+'/',{waitUntil:'networkidle'})
     await p.locator('h1').waitFor()
     assert.equal(await p.locator('h1').innerText(),'Enzo Vezzaro.')
     assert.equal(await p.locator('[data-agent]').count(),0)
     await p.screenshot({path:out+'/'+name+'-classic.png'})
     await p.getByRole('button',{name:'Run the 2027 rebuild'}).press('Enter')
     if(name!=='reduced'){
       await p.locator('[data-agent="VERIFY"]').waitFor()
       assert.equal(await p.locator('[data-agent]').count(),10)
       assert.equal(await p.locator('[data-agent][data-active=true]').count(),1)
       await p.waitForFunction(()=>Number(document.querySelector('[data-step]').getAttribute('data-step'))>=4)
       assert.match(await p.locator('#hero p').first().innerText(),/open-source/)
       await p.screenshot({path:out+'/'+name+'-activation.png'})
       if(name==='desktop') await p.getByRole('button',{name:'Skip animation'}).click()
     }
     await p.getByRole('button',{name:'Replay the rebuild'}).waitFor()
     assert.equal(await p.getByRole('button',{name:'Replay the rebuild'}).evaluate(e=>document.activeElement===e),true)
     assert.equal(await p.locator('[data-step]').getAttribute('data-step'),'10')
     assert.equal(await p.locator('#work a').count(),5)
     assert.equal(await p.locator('[data-agent]').count(),0)
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true)
     const fits=await p.locator('h1 em').evaluate(e=>e.getBoundingClientRect().right<=innerWidth)
     assert.equal(fits,true,name+' heading clipped')
     await p.screenshot({path:out+'/'+name+'-final.png'})
     if(name==='desktop'){
       const before=await p.locator('#plate').evaluate(e=>getComputedStyle(e).getPropertyValue('--core-shift'))
       await p.evaluate(()=>scrollBy(0,200)); await p.waitForTimeout(100)
       const after=await p.locator('#plate').evaluate(e=>getComputedStyle(e).getPropertyValue('--core-shift'))
       assert.notEqual(before,after)
     }
     if(name==='reduced') {
       assert.equal(await p.locator('#plate svg').first().evaluate(e=>getComputedStyle(e).transform),'none')
     }
     await p.locator('#work').scrollIntoViewIfNeeded()
     await p.screenshot({path:out+'/'+name+'-work.png'})
     await p.getByText('What the ten agents changed').click()
     assert.equal(await p.locator('#notes details li').count(),10)
     await p.locator('#contact').scrollIntoViewIfNeeded()
     await p.screenshot({path:out+'/'+name+'-contact.png'})
     assert.equal(await p.locator('#contact a').first().getAttribute('href'),'mailto:enzo-vezzaro@live.it')
     await p.getByRole('button',{name:'Replay the rebuild'}).click()
     if(name!=='reduced'){
       await p.getByRole('button',{name:'Cancel',exact:true}).click()
       assert.equal(await p.locator('[data-step]').getAttribute('data-step'),'0')
     }else{
       await p.getByRole('button',{name:'Back to classic'}).click()
       assert.equal(await p.locator('[data-step]').getAttribute('data-step'),'0')
     }
     await p.getByRole('button',{name:'Run the 2027 rebuild'}).waitFor()
     assert.deepEqual(fail,[])
     console.log(name+' PASS')
     await p.close()
   }
   const p=await browser.newPage()
   const r=await p.request.get(base+'/llms.txt')
   assert.equal(r.status(),200)
   assert.match(await r.text(),/Quisqueya/)
   assert.equal((await p.request.get(base+'/projects')).ok(),true)
   assert.equal((await p.request.get(base+'/articles')).ok(),true)
   console.log('machine-readable notes, /projects, /articles PASS')
 } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
