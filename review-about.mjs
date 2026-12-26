import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
try{
 for(const [width,height] of [[1440,900],[768,1024],[375,812]]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width>500?.38:.56,reducedMotion:width===768?'reduce':'no-preference'})
 p.setDefaultTimeout(5000)
 p.on('pageerror',console.error)
 const about=()=>p.goto(pathToFileURL(resolve('dist/About.html')).href)
 await about()
 await p.waitForTimeout(600)
 assert.equal(await p.locator('.profiles a').count(),3)
 assert.equal(await p.locator('.photo-slot').count(),2)
 assert.equal(await p.locator('details').count(),0)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log(width,await p.evaluate(()=>[...document.querySelectorAll('p,a')].filter(el=>parseFloat(getComputedStyle(el).fontSize)<16).map(el=>el.textContent)))
 await p.screenshot({path:'review/story'+width+'.jpg',fullPage:true})
 assert.ok(await p.locator('.product-path img').evaluate(i=>i.naturalWidth>0))
 await p.locator('.client-path a').click()
 await p.waitForSelector('#web',{state:'visible'})
 console.log('services',await p.evaluate(()=>scrollY))
 await about()
 await p.locator('.product-path a').click()
 assert.ok(p.url().endsWith('Work.html'))
 await about()
 await p.locator('.about-close a').click()
 assert.ok(p.url().endsWith('Contact.html'))
 await p.close()
 }
}finally{await browser.close()}
