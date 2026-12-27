import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {makeAdmin} from '../admin.mjs'
import {articles} from '../articles.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
// Run the installed Convex wrappers with an in-memory db. No live keys or customer data.
function load(name){
  const result=buildSync({entryPoints:['convex/'+name],bundle:true,format:'cjs',platform:'node',write:false})
  const mod={exports:{}}
  new Function('module','require',result.outputFiles[0].text)(mod,require)
  return mod.exports
}
const admin=load('admin.js'),journal=load('journal.js')
load('schema.js');load('convex.config.ts');load('http.js')
const tables={articles:articles.map((a,i)=>({...a,author:'Benvora',_id:String(i),published:true})),
  enquiries:[{_id:'abc',_creationTime:Date.now(),name:'Test',email:'local@example.com',project_type:'Other',project_description:'<script>test</script>',status:'new'}]}
const ctx={db:{
  query(table){
    let rows=tables[table]
    return {withIndex(_,fn){fn({eq:(k,v)=>{rows=rows.filter(r=>r[k]===v)}});return this},
      order(){return this},paginate(){return {page:rows,isDone:true,continueCursor:''}},
      unique(){return rows[0]},collect(){return rows}}
  },
  patch(table,id,data){Object.assign(tables[table].find(r=>r._id===id),data)},
  replace(table,id,data){tables[table][tables[table].findIndex(r=>r._id===id)]={...data,_id:id}},
  insert(table,data){tables[table].push({...data,_id:'new'})}
},storage:{getUrl:()=>'/mark.png'}}
let uploads=0,code
const mock=createServer(async(req,res)=>{
  assert.equal(req.headers.authorization,'Bearer test-key')
  let body=''
  for await(const chunk of req)body+=chunk
  if(req.headers['content-type']==='image/png'){
    uploads++
    return res.end(JSON.stringify({coverId:'file',url:'/mark.png'}))
  }
  const {action,args}=JSON.parse(body)
  const fn=admin[action==='status'?'changeStatus':action]
  res.end(JSON.stringify(await fn._handler(ctx,args)??{}))
})
mock.listen(0,'127.0.0.1')
await once(mock,'listening')
const handler=makeAdmin('test-key','http://127.0.0.1:'+mock.address().port,s=>{code=s.split(' ').at(-1)})
const server=createServer((req,res)=>handler(req,res,req.url))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({channel:'chrome'})
try{
  const post=origin=>fetch(base+'/admin/api',{method:'POST',headers:{Origin:origin}})
  assert.equal((await post(base)).status,401)
  assert.equal((await post('https://example.com')).status,403)
  const p=await browser.newPage()
  p.setDefaultTimeout(3500)
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(base+'/admin')
  await p.fill('#code',code)
  await p.click('#login button')
  await p.click('#rows button')
  await p.fill('[name=title]','Private revision')
  await p.click('#preview')
  assert.equal(await p.textContent('#reading h1'),'Private revision')
  await p.click('#preview')
  await p.click('[value=draft]')
  await p.getByText('Draft saved.').waitFor()
  assert(!JSON.stringify(await journal.list._handler(ctx)).includes('Private revision'))
  await p.click('[value=publish]')
  await p.click('#cancelAction')
  await p.click('[value=publish]')
  await p.click('#acceptAction')
  await p.getByText('Published to the development Journal.').waitFor()
  assert.equal((await journal.list._handler(ctx))[0].title,'Private revision')
  await p.click('#unpublish')
  await p.click('#acceptAction')
  await p.getByText('Unpublished.',{exact:false}).waitFor()
  assert.equal((await journal.list._handler(ctx)).length,2)
  await p.click('#back')
  await p.setViewportSize({width:360,height:780})
  await p.click('#create')
  await p.fill('[name=title]','Test only')
  await p.fill('[name=summary]','Local check')
  await p.fill('[name=body]','First paragraph\n\nSecond paragraph')
  const count=tables.articles.length
  await p.click('[value=publish]')
  await p.click('#editCover')
  assert.equal(tables.articles.length,count)
  await p.click('[value=publish]')
  await p.click('#approveCover')
  await p.click('#acceptAction')
  await p.getByText('Published to the development Journal.').waitFor()
  assert.equal(tables.articles.length,count+1)
  assert.equal(tables.articles.at(-1).published,true)
  await p.setInputFiles('#file','mark.png')
  await p.click('[value=publish]')
  await p.getByText('Publish without an image description?').waitFor()
  await p.keyboard.press('Escape')
  assert.equal(uploads,0)
  await p.fill('[name=alt]','Logo')
  await p.setInputFiles('#file','mark.png')
  await p.click('[value=publish]')
  await p.click('#acceptAction')
  await p.getByText('Published to the development Journal.').waitFor()
  assert.equal(uploads,1)
  assert.equal(tables.articles.at(-1).paragraphs.length,2)
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await p.click('#enquiries')
  await p.selectOption('#rows select','closed')
  await p.waitForFunction(()=>!document.querySelector('#rows select').disabled)
  assert.equal(tables.enquiries[0].status,'closed')
  await p.click('#logout')
  await p.click('#acceptAction')
  await p.waitForSelector('#login')
  console.log('Desktop and mobile dashboard checks passed.')
} finally{await browser.close();server.close();mock.close()}

