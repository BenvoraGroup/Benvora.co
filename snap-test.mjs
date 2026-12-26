import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
const page=await browser.newPage()
page.on('pageerror',console.error)
const wait=n=>page.waitForTimeout(n)
for(const [width,height] of [[390,844],[320,568]]){
 await page.setViewportSize({width,height})
 await page.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
 await page.mouse.move(width/2,height/2); await wait(800)
 console.log(width,await page.evaluate(()=>[...document.querySelectorAll('.stops i,.after>*')].map(e=>[e.className||e.id,e.offsetHeight,Math.round(e.getBoundingClientRect().top)])))
 const points=[]
 for(const delta of [120,120,120,120,120,120,120,120,120,-120,-120,-120]){
   await page.mouse.wheel(0,delta)
   await page.mouse.move(width/2,height/2); await wait(800)
   points.push(await page.evaluate(()=>Math.round(scrollY)))
 }
 console.log(points)
 await page.locator('nav a').first().click()
 await wait(600)
 console.log('Work',await page.locator('.feature').boundingBox())
}
await browser.close()

