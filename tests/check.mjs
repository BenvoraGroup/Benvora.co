import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
const page=await browser.newPage({viewport:{width:576,height:324}})
await page.goto(pathToFileURL(resolve('review/Journey.webm')).href)
await page.evaluate(async()=>{let v=document.querySelector('video');v.muted=true;v.playbackRate=3;v.controls=false;await v.play()})
for(const i of [1,2,3,4,5,6,7,8,9]){
 await page.waitForTimeout(1250)
 console.log(await page.evaluate(()=>document.querySelector('video').currentTime))
 await page.screenshot({path:'review/video'+i+'.jpg'})
}
await browser.close()


