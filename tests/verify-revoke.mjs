import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'

const require=createRequire(import.meta.url)
const mod={exports:{}}
const result=buildSync({entryPoints:['convex/studio.js'],bundle:true,platform:'node',format:'cjs',write:false})
new Function('module','require',result.outputFiles[0].text)(mod,require)
const {revokeAll,valid,exchange}=mod.exports
let row={_id:'access',kind:'session',hash:'session',expires:Date.now()+60000}
const db={query:()=>({unique:()=>row}),delete:()=>{row=null}}
assert.equal(await valid._handler({db},{hash:'session'}),true)
assert.deepEqual(await revokeAll._handler({db},{}),{revoked:true})
assert.equal(await valid._handler({db},{hash:'session'}),false)
assert.deepEqual(await revokeAll._handler({db},{}),{revoked:false})
row={_id:'access',kind:'code',hash:'code',expires:Date.now()+60000}
await revokeAll._handler({db},{})
assert.equal(await exchange._handler({db},{hash:'code',next:'session'}),false)
console.log('Session and pending code revocation passed.')
