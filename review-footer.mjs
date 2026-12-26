import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
try{
const p=await browser.newPage({deviceScaleFactor:.5})
await p.clock.setFixedTime(new Date('2031-07-01'))
for(const name of ['FullStop','About','Work','Contact','Privacy','Terms','Cookies']){
 await p.goto(pathToFileURL(resolve('dist/'+name+'.html')).href)
 const f=p.locator('footer')
 assert.equal(await f.locator('[data-year]').textContent(),'2031')
 assert.equal(await f.locator('a').count(),10)
 for(const [width,height] of [[1912,955],[1897,944],[1440,900],[1366,768],[1280,720],[1024,600],[768,1024],[375,812],[320,568],[844,390],[667,375]]){
 await p.setViewportSize({width,height})
 await f.evaluate(el=>el.scrollIntoView({block:'end'}))
 await p.waitForTimeout(100)
 const metrics=await f.evaluate(el=>[document.documentElement.scrollWidth,el.querySelector('.address svg').getBoundingClientRect().right,Math.min(...Array.from(el.querySelectorAll('a'),a=>a.offsetHeight))])
 const box=await f.boundingBox()
 assert.ok(box.y>=-1&&box.y+box.height<=height+1,name+' '+width+' '+JSON.stringify(box))
 if(name==='FullStop')console.log(width,Math.round(box.height))
 if(name==='FullStop'&&[1912,320,844].includes(width))await p.screenshot({path:'review/footer'+width+'.jpg'})
 assert.ok(metrics[0]<=width&&metrics[1]<width&&metrics[2]>=44,name+' '+width+' '+metrics)
 }
 console.log(name,'passed')
}
}finally{await browser.close()}
