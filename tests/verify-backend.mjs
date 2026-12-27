import {once} from 'node:events'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {articles} from '../articles.mjs'

let rows=articles.slice(1),fail=false,received
const mock=createServer(async(req,res)=>{
  let raw=''
  for await(const part of req)raw+=part
  if(fail)return res.writeHead(500).end()
  if(req.url==='/api/query'){
    assert.equal(JSON.parse(raw).path,'journal:list')
    return res.end(JSON.stringify({status:'success',value:rows}))
  }
  assert.equal(req.url,'/enquiries')
  assert.equal(req.headers.authorization,'Bearer test-only')
  received=JSON.parse(raw)
  res.writeHead(201).end()
})
mock.listen(0,'127.0.0.1')
await once(mock,'listening')
const url='http://127.0.0.1:'+mock.address().port
Object.assign(process.env,{PORT:'0',BENVORA_JOURNAL:'convex',BENVORA_INTAKE:'convex',
  CONVEX_URL:url,CONVEX_SITE_URL:url,BENVORA_INTAKE_KEY:'test-only'})
const {server}=await import('../serve.mjs')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const post=()=>fetch(base+'/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name:'Local test',email:'test@example.com',project_type:'Other',project_description:'Test'})})
try{
  assert(!(await (await fetch(base)).text()).includes('href="/journal"'))
  assert.equal((await fetch(base+'/journal/'+articles[0].slug)).status,404)
  rows=[...articles].reverse()
  assert.equal((await (await fetch(base)).text()).match(/href="\/journal"/g).length,2)
  const listing=await (await fetch(base+'/journal')).text()
  assert(listing.indexOf(articles[0].slug)<listing.indexOf(articles[1].slug))
  assert.equal((await post()).status,201)
  assert.equal(received.name,'Local test')
  fail=true
  assert.equal((await post()).status,503)
  assert.equal((await fetch(base+'/journal')).status,503)
  assert.equal((await fetch(base+'/contact')).status,200)
  console.log('Mock Convex integration passed.')
}finally{server.close();mock.close()}
