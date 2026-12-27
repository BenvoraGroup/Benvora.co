import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url),mod={exports:{}}
const result=buildSync({entryPoints:['convex/admin.js'],bundle:true,platform:'node',format:'cjs',write:false})
new Function('module','require',result.outputFiles[0].text)(mod,require)
let row={_id:'draft',published:false,revision:2}
const db={get:()=>row,delete:()=>{row=null}}
const del=revision=>mod.exports.deleteDraft._handler({db},{id:'draft',revision})
assert.ok((await del(1)).error)
row.published=true
assert.ok((await del(2)).error)
row.published=false
assert.deepEqual(await del(2),{deleted:true})
assert.ok((await del(2)).error)
console.log('Draft deletion safeguards passed.')
