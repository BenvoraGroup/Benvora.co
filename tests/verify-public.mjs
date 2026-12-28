import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {readFileSync} from 'node:fs'
function load(name){
  const mod={exports:{}}
  const result=buildSync({entryPoints:['convex/'+name+'.js'],bundle:true,platform:'node',format:'cjs',write:false})
  new Function('module','require',result.outputFiles[0].text)(mod,createRequire(import.meta.url))
  return mod.exports
}
const router=load('http').default
const save=load('enquiries').submitPublic
const rows=[]
const db={
  query:()=>({withIndex:(_,filter)=>{
    let result=rows
    const q={eq(k,v){result=result.filter(r=>r[k]===v);return q},gte(){return q}}
    filter(q)
    return {take:n=>result.slice(0,n)}
  }}),
  insert:(_,row)=>rows.push(row)
}
const ctx={runMutation:(_,args)=>save._handler({db},args)}
const origin='https://benvora.co.in'
const data={name:'Example',email:'Test@example.com',project_type:'Other',project_description:'Sample',status:'closed'}
const path='/public/enquiries'
async function send(body=data,site=origin,method='POST',url=path){
  const req=new Request('https://precious-grouse-682.convex.site'+url,{method,headers:{Origin:site,'Content-Type':'application/json'},body:method==='POST'?JSON.stringify(body):undefined})
  return router.lookup(url,method)[0]._handler(ctx,req)
}
for(const site of [origin,'https://www.benvora.co.in','https://muzzy-7.github.io']){
  const r=await send(data,site,'OPTIONS')
  assert.equal(r.status,204)
  assert.equal(r.headers.get('Access-Control-Allow-Origin'),site)
}
assert.equal((await send(data,'https://unrelated.example')).status,403)
for(const url of ['/enquiries'])assert.equal((await send(data,origin,'POST',url)).status,403)
assert.equal(router.lookup(path,'GET'),null)
assert.equal((await send({...data,email:'bad'})).status,400)
assert.equal((await send({...data,project_description:'x'.repeat(21000)})).status,413)
assert.equal(rows.length,0)
assert.equal((await send({...data,website_url:'spam'})).status,400)
assert.equal((await send()).status,201)
assert.equal((await send()).status,429)
for(let i=1;i<3;i++)assert.equal((await send({...data,project_description:'Different '+i})).status,201)
assert.equal(rows[0].status,'new')
assert.equal((await send()).status,429)
for(let i=0;i<37;i++)assert.equal((await send({...data,email:i+'@example.org'})).status,201)
assert.equal((await send({...data,email:'last@example.org'})).status,429)
const script=readFileSync('pages-site/contact.js','utf8')
assert.ok(script.includes((process.env.BENVORA_CONVEX_SITE_URL || 'https://precious-grouse-682.convex.site')+path))
assert.doesNotMatch(script,/Authorization|BENVORA_ADMIN_KEY|BENVORA_INTAKE_KEY/)
console.log('Pages endpoint, CORS, input validation, private routes and write limits passed.')
