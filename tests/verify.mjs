import {once} from 'node:events'
import {mkdtemp,readFile,readdir,unlink,rmdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const folder=await mkdtemp(resolve('review/http-test-'))
process.env.PORT='0'
process.env.BENVORA_INBOX=folder
delete process.env.RESEND_API_KEY
const {server}=await import('../serve.mjs')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
try{
 for(const path of ['/','/work','/about','/privacy','/terms','/cookies','/contact','/vendor/menu.png','/main.js','/scroll.js']){
  const r=await fetch(base+path)
  assert.equal(r.status,200)
  await r.arrayBuffer()
 }
 const post=data=>fetch(base+'/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 assert.equal((await post({})).status,400)
 const data={name:'Local test',email:'test@example.com',project_type:'Mobile applications',project_description:'Test only'}
 assert.equal((await post({...data,project_type:'Invalid'})).status,400)
 const response=await post(data)
 assert.equal(response.status,201)
 const files=await readdir(folder)
 assert.equal(files.length,1)
 const file=resolve(folder,files[0])
 assert.equal(JSON.parse(await readFile(file)).email,data.email)
 assert.equal((await fetch(base+'/review/'+folder.split('/').pop()+'/'+files[0])).status,404)
 assert.equal(JSON.parse(await readFile(file)).project_type,data.project_type)
 await unlink(file)
 await rmdir(folder)
 console.log('HTTP pages, validation and local inbox delivery passed.')
}finally{server.close()}

// Check addressing without contacting the provider or using live credentials.
const {deliver}=await import('../intake.mjs')
const originalFetch=globalThis.fetch
try{
 const data={name:'Routing test',email:'test@example.com',project_type:'Mobile applications',project_description:'Local check'}
 const expected='Project type: '+data.project_type
 globalThis.fetch=async (url,init)=>{
   assert.equal(url,'https://api.resend.com/emails')
   const payload=JSON.parse(init.body)
   assert.deepEqual(payload.to,['hello@benvora.com'])
   assert.equal(payload.reply_to,data.email)
   assert.ok(payload.text.includes(data.project_description))
   assert.ok(payload.text.includes(expected))
   return Response.json({id:'simulated'})
 }
 await deliver(data,folder,'test-only')
 globalThis.fetch=async()=>new Response('',{status:503})
 await assert.rejects(deliver(data,folder,'test-only'))
 console.log('Simulated provider addressing and failure checks passed. No email sent.')
}finally{globalThis.fetch=originalFetch}
