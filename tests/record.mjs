import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
const sink=await browser.newPage()
const page=await browser.newPage({viewport:{width:1152,height:648}})
page.on('pageerror',console.error)
await page.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
await page.waitForTimeout(1400)
console.log(await page.evaluate(()=>[world.width,document.body.className,dot.style.transform]))
await sink.evaluate(()=>{
 const c=document.createElement('canvas')
 c.width=1152;c.height=648
 const ctx=c.getContext('2d'),chunks=[]
 const rec=new MediaRecorder(c.captureStream(24),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4500000})
 rec.ondataavailable=e=>chunks.push(e.data)
 window.draw=src=>{const im=new Image();im.onload=()=>ctx.drawImage(im,0,0);im.src='data:image/jpeg;base64,'+src}
 window.finish=()=>new Promise(done=>{
 rec.onstop=()=>{const r=new FileReader();r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(new Blob(chunks))}
 rec.stop()
 })
 rec.start()
})
const cdp=await page.context().newCDPSession(page)
cdp.on('Page.screencastFrame',async({data,sessionId})=>{
 await cdp.send('Page.screencastFrameAck',{sessionId})
 await sink.evaluate(src=>draw(src),data)
})
await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:2})
await page.waitForTimeout(1100)
// Record the same wheel events that visitors use so the video shows actual snap timing.
await page.mouse.move(500,420)
for(let i=0;i<7;i++){
 await page.mouse.wheel(0,120)
 await page.waitForTimeout(2000)
 console.log(i,await page.evaluate(()=>scrollY))
 if(i===1){
   for(const index of [1,2,5,5]){
     await page.locator('[data-index="'+index+'"]').click({timeout:3500})
     await page.waitForTimeout(1350)
   }
 }
}
await page.waitForTimeout(900)
await cdp.send('Page.stopScreencast')
await writeFile('review/Journey.webm',Buffer.from(await sink.evaluate(()=>finish()),'base64'))
await browser.close()
