import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const [width,height,reducedMotion] of [[390,844,'no-preference'],[1440,900,'no-preference'],[768,1024,'reduce'],[320,568,'reduce']]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<500,reducedMotion})
 page.on('pageerror',console.error)
 await page.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
 const cta=page.locator('.hero-contact')
 await cta.click({trial:true,timeout:4000})
 assert.equal(await cta.getAttribute('href'),'Contact.html')
 for(const [i,sel] of ['#hero','#kaaty','.stack','.method','.account','.final'].entries()){
 if(i)await page.locator(sel).evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.waitForTimeout(300)
 await page.screenshot({path:'review/test'+width+'-'+i+'.jpg'})
 if(i===2){
   assert.equal(await page.locator('.group:not([aria-hidden]) span').count(),22)
   if(reducedMotion==='reduce')assert.equal(await page.locator('#pause-stack').isVisible(),false)
   else{
     await page.click('#pause-stack')
     assert.equal(await page.locator('.belt').first().evaluate(e=>getComputedStyle(e).animationPlayState),'paused')
     await page.click('#pause-stack')
   }
 }
 if(i===3){
 const path=page.locator('.method path').first(),d=await path.getAttribute('d')
 await page.waitForTimeout(200)
 assert.equal(d===await path.getAttribute('d'),reducedMotion==='reduce')
 }
 }
 await page.close()
}
await browser.close()
