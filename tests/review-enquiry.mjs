import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const [width,height] of [[1440,900],[390,844],[320,568],[768,1024]]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width>500?.38:.62,reducedMotion:'reduce'})
 p.on('pageerror',console.error)
 for(const [name,sel] of [['FullStop','.stack'],['About','.intro'],['Contact','.contact'],['Work','.operations']]){
 if(!p.url().includes(name+'.html')) await p.goto(pathToFileURL(resolve('dist/'+name+'.html')).href)
 await p.locator(sel).evaluate(e=>e.scrollIntoView({behavior:'instant'}))
 await p.waitForTimeout(140)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+name)
 if(sel==='.contact'){
 await p.selectOption('select','Not sure yet')
 assert.equal(await p.locator('select').inputValue(),'Not sure yet')
 }
 await p.screenshot({path:'review/'+name+width+sel+'.jpg'})
 }
 console.log(width,'passed')
 await p.close()
}
await browser.close()
