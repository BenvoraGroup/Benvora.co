import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
for(const [width,height,reducedMotion] of [[1440,900,'no-preference'],[390,844,'no-preference'],[320,568,'reduce']]){
 const p=await browser.newPage({viewport:{width,height},reducedMotion,deviceScaleFactor:width>500?.45:.6})
 await p.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
 await p.locator('#work').evaluate(e=>e.scrollIntoView({behavior:'instant'}))
 await p.waitForTimeout(500)
 console.log(width,await p.locator('.kitchen-devices img').evaluateAll(imgs=>imgs.map(i=>[i.naturalWidth,getComputedStyle(i).animationName,i.getAnimations()[0]?.effect.getTiming().direction])))
 await p.screenshot({path:'review/devices'+width+'.jpg'})
 await p.close()
}
await browser.close()
