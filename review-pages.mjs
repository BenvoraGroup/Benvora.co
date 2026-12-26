import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const [width,height] of [[1440,900],[390,844],[768,1024],[320,568]]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width>500?.35:.65,reducedMotion:width===320?'reduce':'no-preference'})
 p.on('pageerror',console.error)
 const shot=id=>p.screenshot({path:'review/'+width+id+'.jpg'})
 await p.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
 if(width===1440){
 for(let i=1;i<=3;i++){
 await p.mouse.wheel(0,120)
 await p.waitForTimeout(2150)
 console.log(i,await p.evaluate(()=>scrollY))
 await shot('opening'+i)
 }}
 await p.locator('#work').evaluate(e=>e.scrollIntoView({behavior:'instant'}))
 await p.waitForTimeout(700)
 await shot('teaser')
 console.log(width,await p.locator('#proofDot').evaluate(e=>getComputedStyle(e).backgroundColor))
 await p.locator('#work a').click()
 for(const sel of ['.feature','.phones','.flow','.operations']){
 await p.locator(sel).evaluate(e=>e.scrollIntoView({block:'center'}))
 await p.waitForTimeout(160)
 await shot(sel.slice(1))
 }
 assert.equal(await p.locator('.labs').count(),0)
 for(const name of ['Work','About','FullStop']){
 await p.goto(pathToFileURL(resolve('dist/'+name+'.html')).href)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+name)
 }
 await p.close()
}
await browser.close()
