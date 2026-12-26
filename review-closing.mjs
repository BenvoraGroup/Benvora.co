import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
try{
 for(const [width,height] of [[1440,900],[375,812]]){
 const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'})
 const grid=await browser.newPage({viewport:{width:width===1440?1008:600,height:900}})
 const images=[]
 for(const name of ['FullStop','Work','About']){
 await p.goto(pathToFileURL(resolve('dist/'+name+'.html')).href)
 const section=p.locator('.final,.about-close')
 await section.evaluate(el=>el.scrollIntoView({block:'end'}))
 await p.waitForTimeout(200)
 const clip=await section.evaluate(el=>{const y=el.getBoundingClientRect().top+scrollY;return {x:0,y,width:innerWidth,height:document.documentElement.scrollHeight-y}})
 const data=await p.screenshot({path:'review/closing-'+name+width+'.png',clip,fullPage:true})
 images.push('<img src="data:image/png;base64,'+data.toString('base64')+'">')
 const a=p.locator('footer nav a').first()
 await a.hover()
 assert.equal(await a.evaluate(el=>getComputedStyle(el).color),'rgb(255, 107, 107)')
 assert.equal(await p.locator('.footer-wordmark').evaluate(el=>getComputedStyle(el,'::after').backgroundColor),'rgb(255, 107, 107)')
 }
 await grid.setContent('<style>body{height:fit-content;display:flex;margin:0;background:#17081c;align-items:start}img{width:33.333%;filter:blur(2.4px)}</style>'+images.join(''))
 await grid.locator('body').screenshot({path:'review/blur-'+width+'.jpg'})
 await p.close();await grid.close()
 }
}finally{await browser.close()}
