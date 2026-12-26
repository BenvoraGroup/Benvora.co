import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
try{
 for(const [width,height] of [[1440,900],[375,812]]){
 const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:.5})
 await p.addInitScript(()=>{
   // Feed the same timestamps to the unmodified render loop in both builds.
   const raf=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=cb=>cb.name==='tick'?(window.cityTick=cb,0):raf(cb)
 })
 await p.goto(pathToFileURL(resolve('dist/FullStop.html')).href)
 await p.addStyleTag({content:'html {scroll-snap-type:none!important} *,*::before,*::after {animation:none!important;transition:none!important}'})
 // Isolate footer and CTA rules from the underlying scene for the control run.
 if(process.argv[2]==='control') await p.evaluate(()=>{
   const tag=document.querySelector('style')
   tag.textContent=tag.textContent.split('.site-footer {')[0]+'.site-footer {background:var(--coral);color:var(--paper)}'
 })
 await p.waitForTimeout(300)
 await p.evaluate(()=>{window.ms=0;window.cityTick(0)})
 for(const [name,y,count] of [['dot',.7,1],['reveal',.7,2],['city',.7,12],['services',1,9],['route',1,5]]){
 await p.evaluate(([y,count,name])=>{
 scrollTo(0,(document.querySelector('.journey').offsetHeight-innerHeight)*y+(name==='route'?innerHeight*.37:0))
 for(let i=0;i<count;i++)window.cityTick(window.ms+=100)
 },[y,count,name])
 const path='review/'+width+'-'+name
 const data=await p.screenshot({path:path+'-'+process.argv[2]+'.png'})
 if(process.argv[2]==='scoped') console.log(width,name,data.equals(readFileSync(path+'-control.png'))?'identical':'changed')
 }
 await p.close()
 }
}finally{await browser.close()}
