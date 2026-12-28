import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
const mod={exports:{}}
const code=buildSync({entryPoints:['convex/http.js'],bundle:true,platform:'node',format:'cjs',write:false})
new Function('module','require',code.outputFiles[0].text)(mod,createRequire(import.meta.url))
for(const path of ['/admin','/studio/login','/studio/api','/studio/logout','/upload']){
  for(const method of ['GET','POST','OPTIONS'])assert.equal(mod.exports.default.lookup(path,method),null)
}
console.log('Administrative routes absent.')
function load(name){
 const m={exports:{}}
 const output=buildSync({entryPoints:['convex/'+name+'.js'],bundle:true,platform:'node',format:'cjs',write:false})
 new Function('module','require',output.outputFiles[0].text)(m,createRequire(import.meta.url))
 return m.exports
}
const {permitted,record}=load('founders')
for(const tokenIdentifier of [undefined,'other','one','two'])
 assert.equal(permitted({tokenIdentifier},'one','two'),['one','two'].includes(tokenIdentifier))
const events=[]
const db={query:()=>({withIndex:()=>({take:()=>events})}),insert:(_,row)=>events.push(row)}
for(let i=0;i<8;i++)assert.equal(await record._handler({db},{actor:'denied',operation:'save',allowed:false}),false)
assert.equal(events.length,5)
const {cleanImage}=load('images')
const {readFileSync}=await import('node:fs')
assert.throws(()=>cleanImage(Buffer.from('invalid')))
assert.equal(cleanImage(readFileSync('vendor/Kaaty_News_Logo.jpg')).type,'image/jpeg')
assert.equal(cleanImage(readFileSync('social/index.png')).type,'image/png')
const admin=load('admin')
const result=await admin.save._handler({db:{query:()=>({withIndex:()=>({unique:()=>null})})}},
 {slug:'test',mode:'draft',revision:-1,data:{title:'<b>markup</b>',paragraphs:[]}})
assert.ok(result.error)
console.log('Identity, logging, PNG/JPEG and plain text passed.')
