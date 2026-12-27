import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}})
const cdp=await page.context().newCDPSession(page)
await page.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
const wait=ms=>page.waitForTimeout(ms)
await wait(900)
for(const dir of [1,1,1,-1]){
 for(let i=0;i<=10;i++){
  await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:185,y:445-i*dir*12}]})
  await wait(30)
 }
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await wait(1050)
 console.log('swipe',dir,await page.evaluate(()=>scrollY))
}
await page.keyboard.press('Home')
await wait(800)
for(const k of ['ArrowDown','PageDown','End','Home']){
 await page.keyboard.press(k)
 await wait(1650)
 console.log(k,await page.evaluate(()=>scrollY))
}
await browser.close()

