import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
for(const [width,height] of [[390,844],[1440,900]]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:width>500?.35:.6})
 await p.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
 await p.evaluate(()=>document.documentElement.style.scrollSnapType='none')
 for(const t of [.4,.7,1]){
 await p.evaluate(t=>scrollTo(0,document.querySelector('.journey').offsetHeight-innerHeight*(1-t)),t)
 await p.waitForTimeout(650)
 if(t<1)assert.ok((await p.locator('.handoff').boundingBox()).y>height*.1)
 await p.screenshot({path:'review/flight'+width+t+'.jpg'})
 }
 await p.goto(pathToFileURL(resolve('dist/About.html')).href)
 await p.locator('#leadership').evaluate(el=>el.scrollIntoView())
 await p.screenshot({path:'review/founders'+width+'.jpg'})
 await p.goto(pathToFileURL(resolve('dist/Work.html')).href)
 await p.locator('.results').evaluate(el=>el.scrollIntoView({block:'center'}))
 await p.screenshot({path:'review/results'+width+'.jpg'})
 await p.close()
}
await browser.close()
