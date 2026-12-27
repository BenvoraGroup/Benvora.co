import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
try{
const p=await browser.newPage({deviceScaleFactor:.52,reducedMotion:'reduce'})
p.on('pageerror',console.error)
const open=name=>p.goto(pathToFileURL(resolve('dist/'+name+'.html')).href)
await open('FullStop')
for(const [width,height] of [[320,568],[375,667],[390,844],[768,1024],[844,390],[1440,900]]){
 await p.setViewportSize({width,height})
 await p.locator('.stops i').last().evaluate(e=>e.scrollIntoView())
 await p.waitForTimeout(300)
 const shot=id=>p.screenshot({path:'review/launch'+width+id+'.jpg'})
 assert.equal(await p.locator('#services .answer:visible').count(),4)
 assert.ok(await p.locator('#services').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
 const stats=[]
 for(const btn of await p.locator('#services li button').all()){
 await btn.click({timeout:3000})
 stats.push(await p.evaluate(()=>{
 const items=[...document.querySelectorAll('#services li button,#services .actions a')]
 return items.filter(el=>{const b=el.getBoundingClientRect();return b.bottom>innerHeight+1||!el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}).length
 }))
 }
 console.log(width,stats,await p.locator('#services li button').last().boundingBox())
 assert.ok(stats.every(n=>n===0))
 await shot('services')
 for(const sel of ['#work','.account','.site-footer']){
 await p.locator(sel).evaluate(el=>el.scrollIntoView())
 await p.waitForTimeout(120)
 await shot(sel.slice(1))
 }
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}
for(const name of ['FullStop','About','Work','Contact','Privacy']){
 await open(name)
 await p.locator('.site-footer a[href="Privacy.html"]').click({timeout:3000})
 assert.ok(p.url().endsWith('Privacy.html'))
}
} finally {await browser.close()}
