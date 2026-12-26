import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
try{
 await Promise.all([[390,844],[1440,900],[320,568]].map(async ([width,height])=>{
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
 p.on('pageerror',console.error)
 for(const name of ['Work','About','Contact','FullStop']){
 await p.goto(pathToFileURL(resolve('dist/'+name+'.html')).href)
 await p.waitForTimeout(300)
 const max=await p.evaluate(()=>document.documentElement.scrollHeight-innerHeight)
 let at=0
 const log=[]
 for(const dir of [1,-1]){
 for(let i=0;i<24&&Math.abs(at-(dir===1?max:0))>1;i++){
 await p.mouse.wheel(0,dir*100)
 await p.waitForTimeout(430)
 const y=await p.evaluate(()=>Math.round(scrollY))
 log.push(y)
 if(y===at)break
 at=y
 }
 console.log(width,name,dir,max,log.join(','))
 assert.ok(Math.abs(at-(dir===1?max:0))<=1)
 log.length=0
 }
 }
 await p.close()
 }))
}finally{await browser.close()}
