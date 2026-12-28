import {internalMutation} from './_generated/server'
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
