import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
import {intake,deliver} from '../intake.mjs'
import {Readable} from 'node:stream'
import {mkdtemp,readFile,readdir,unlink,rmdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=await mkdtemp(resolve('review/test-inbox-'))
const page=await browser.newPage({hasTouch:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(4500)
let fail=false
// Browser network isolation: run the actual intake handler with a temporary inbox.
await page.route('**/*',async r=>{
 const url=new URL(r.request().url())
 if(url.hostname!=='127.0.0.1')return r.fulfill({body:'',contentType:'text/css'})
 if(url.pathname==='/api/intake'){
   const req=Readable.from([Buffer.from(r.request().postData())])
   req.headers=r.request().headers()
   req.socket={remoteAddress:'test'}
   return intake(req,{writeHead(status){return {end:body=>r.fulfill({status,contentType:'application/json',body})}}},data=>{
     if(fail)throw Error('Offline')
     return deliver(data,dir,'')
   })
 }
 const path=({'/':'index.html','/privacy':'privacy.html','/terms':'terms.html','/cookies':'cookies.html','/work':'work.html','/about':'about.html','/contact':'contact.html'})[url.pathname]||url.pathname.slice(1)
 return r.fulfill({path:resolve(path)})
})
const wait=n=>page.waitForTimeout(n)
const shot=async n=>{await wait(280);await page.screenshot({path:'review/'+n+'.jpg',quality:88})}
const home='http://127.0.0.1:5198/'
for(const [width,height] of [[1440,900],[390,844],[320,568],[768,1024],[844,390]]){
 await page.setViewportSize({width,height})
 await page.goto(home)
 await wait(1300)
 await shot(width+'home')
 const move=async p=>{await page.evaluate(p=>scrollTo(0,(document.querySelector('.journey').offsetHeight-innerHeight)*p),p);await wait(650)}
 if(width===1440){await move(.245);await shot('open');await move(.55);await shot('city')}
 await move(.92)
 await page.locator('[data-index="2"]').click()
 await wait(830)
 await shot(width+'service')
 await page.locator('#software a').click()
 assert.match(await page.locator('select').inputValue(),/Custom software/)
 await shot(width+'contact')
 await page.locator('nav a').nth(1).click()
 await shot(width+'about')
 await page.locator('#leadership').evaluate(el=>el.scrollIntoView())
 await shot(width+'leaders')
 await page.locator('.about-close a').click()
 assert.equal(new URL(page.url()).pathname,'/contact')
 await page.locator('nav a').first().click()
 await wait(500)
 await shot(width+'work')
 assert.equal(await page.locator('.phones img').count(),4)
 assert.equal(await page.locator('.labs').count(),0)
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
 await shot(width+'end')
 await page.locator('.final a').click()
 console.log(width,page.url())
}
await page.fill('[name=name]','Test')
await page.fill('[name=email]','test@example.com')
await page.selectOption('select','Product engineering')
await page.fill('textarea','Integration test')
// Let the short landscape viewport settle before testing a real pointer click.
await page.locator('form button').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
await wait(650)
fail=true
await page.locator('form button').click()
await page.waitForSelector('text=We could not confirm')
assert.equal(await page.locator('textarea').inputValue(),'Integration test')
fail=false
await page.locator('form button').click()
await page.waitForSelector('text=Saved on this computer only')
const files=await readdir(dir)
assert.equal(files.length,1)
const file=resolve(dir,files[0])
assert.equal(JSON.parse(await readFile(file)).project_description,'Integration test')
assert.equal(JSON.parse(await readFile(file)).project_type,'Product engineering')
await unlink(file)
await rmdir(dir)
console.log('Contact failure, retry and disk delivery verified')
await page.emulateMedia({reducedMotion:'reduce'})
await page.goto(home+'#work')
await shot('calm')
assert.equal(await page.locator('#kaaty').isVisible(),true)
await browser.close()
assert.deepEqual(errors,[])
console.log('Passed')

