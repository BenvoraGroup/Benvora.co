import {buildSync} from 'esbuild'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {getFunctionName} from 'convex/server'
import {articles} from '../articles.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
function load(file){
  const mod={exports:{}}
  const out=buildSync({entryPoints:['convex/'+file+'.js'],bundle:true,platform:'node',format:'cjs',write:false})
  new Function('module','require',out.outputFiles[0].text)(mod,require)
  return mod.exports
}
const router=load('http').default,studio=load('studio')
let row
const db={query:()=>({unique:()=>row}),insert:(_,data)=>row=data,replace:(_,data)=>row=data,delete:()=>row=null}
const call=(ref,args)=>{
  const [group,fn]=getFunctionName(ref).split(':')
  if(group==='admin'&&fn==='browse')return {page:[],isDone:true}
  return studio[fn]._handler({db},args)
}
const ctx={runMutation:call,runQuery:call}
const base='https://muzzy-7.github.io/soemthing/'
const request=(path,key)=>router.lookup('/studio/'+path,'POST')[0]._handler(ctx,new Request('https://precious-grouse-682.convex.site/studio/'+path,{method:'POST',headers:{origin:new URL(base).origin,authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({action:'browse',args:{}})}))
const issue=()=>studio.issueCode._handler(ctx,{})
const code=await issue()
assert.equal((await request('api',code)).status,401)
const {session}=await (await request('login',code)).json()
assert.ok(session)
assert.equal((await request('login',code)).status,401)
assert.equal((await request('api',session)).status,200)
await request('logout',session)
assert.equal((await request('api',session)).status,401)
const expired=await issue()
row.expires=0
assert.equal((await request('login',expired)).status,401)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>console.error(e.message))
 await p.route('**/*',async r=>{
  const req=r.request(),url=new URL(req.url())
  if(url.host==='muzzy-7.github.io')return r.fulfill({path:'pages-site/'+(url.pathname.slice(11)||'index.html')})
  if(url.host.endsWith('.convex.cloud'))return r.fulfill({json:{status:'success',value:articles},headers:{'Access-Control-Allow-Origin':'*'}})
  if(url.host.endsWith('.convex.site')){
    const reply=await request(url.pathname.split('/').pop(),req.headers().authorization.slice(7))
    return r.fulfill({json:await reply.json(),status:reply.status,headers:{'Access-Control-Allow-Origin':'*'}})
  }
  return r.fulfill({body:''})
 })
 await p.goto(base+'journal.html')
 await p.locator('.entry').first().click()
 await p.locator('article h1').waitFor()
 await p.goto(base+'admin/index.html')
 await p.fill('#code',await issue())
 await p.click('#login button')
 await p.locator('#create').waitFor()
 await p.click('#enquiries')
 await p.locator('#refresh').waitFor()
 await p.click('#logout')
 await p.click('#acceptAction')
 await p.locator('#login').waitFor()
 console.log('Online Journal, article, one-use login, expiry, editor, inbox and logout passed')
}finally{await browser.close()}
