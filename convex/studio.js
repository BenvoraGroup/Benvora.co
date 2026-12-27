import {internalAction,internalMutation,internalQuery} from './_generated/server'
import {internal} from './_generated/api'
import {v} from 'convex/values'

export function token(){
  return hex(crypto.getRandomValues(new Uint8Array(32)))
}
function hex(bytes){
  return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}
export async function digest(value){
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))))
}

// Only an operator with production dashboard access can mint a code.
export const issueCode=internalAction({
  args:{},
  handler:async ctx=>{
    const code=token()
    await ctx.runMutation(internal.studio.rotate,{hash:await digest(code)})
    return code
  }
})
export const rotate=internalMutation({
  args:{hash:v.string()},
  handler:async({db},{hash})=>{
    const old=await db.query('studioAccess').unique()
    if(old)await db.delete(old._id)
    await db.insert('studioAccess',{hash,kind:'code',expires:Date.now()+300000})
  }
})
// Exchange atomically so simultaneous attempts cannot reuse the code.
export const exchange=internalMutation({
  args:{hash:v.string(),next:v.string()},
  handler:async({db},{hash,next})=>{
    const row=await db.query('studioAccess').unique()
    if(!row||row.kind!=='code'||row.expires<=Date.now()||row.hash!==hash)return false
    await db.replace(row._id,{hash:next,kind:'session',expires:Date.now()+8*3600000})
    return true
  }
})
export const valid=internalQuery({
  args:{hash:v.string()},
  handler:async({db},{hash})=>{
    const row=await db.query('studioAccess').unique()
    return !!row&&row.kind==='session'&&row.expires>Date.now()&&row.hash===hash
  }
})
export const logout=internalMutation({
  args:{hash:v.string()},
  handler:async({db},{hash})=>{
    const row=await db.query('studioAccess').unique()
    if(row?.kind==='session'&&row.hash===hash)await db.delete(row._id)
  }
})

// Dashboard-only revocation also invalidates unused sign-in codes.
export const revokeAll=internalMutation({
  args:{},
  handler:async({db})=>{
    const row=await db.query('studioAccess').unique()
    if(!row)return {revoked:false}
    await db.delete(row._id)
    return {revoked:true}
  }
})
