import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'

const require=createRequire(import.meta.url)
const mod={exports:{}}
const result=buildSync({entryPoints:['convex/studio.js'],bundle:true,platform:'node',format:'cjs',write:false})
new Function('module','require',result.outputFiles[0].text)(mod,require)
const {revokeAll}=mod.exports
for(const kind of ['session','code']){
 let row={_id:'access',kind}
 const db={query:()=>({unique:()=>row}),delete:()=>{row=null}}
 assert.deepEqual(await revokeAll._handler({db},{}),{revoked:true})
 assert.equal(row,null)
}
console.log('Legacy code and session cleanup passed.')
