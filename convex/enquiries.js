import {internalMutation} from './_generated/server'
import {v} from 'convex/values'

// No public query exposes contact details.
export const save=internalMutation({
  args:{name:v.string(),email:v.string(),project_type:v.string(),project_description:v.string()},
  handler:async ({db},data)=>{await db.insert('enquiries',{...data,status:'new'})}
})

// Enforce both caps in the insert transaction, even for non-browser clients.
export const submitPublic=internalMutation({
  args:{name:v.string(),email:v.string(),project_type:v.string(),project_description:v.string()},
  handler:async({db},data)=>{
    const since=Date.now()-60000
    const recent=await db.query('enquiries').withIndex('by_email',q=>q.eq('email',data.email).gte('_creationTime',since)).take(3)
    if(recent.some(row=>row.project_description===data.project_description && row.project_type===data.project_type))return false
    if(recent.length>=3)return false
    const total=await db.query('enquiries').withIndex('by_creation_time',q=>q.gte('_creationTime',since)).take(40)
    if(total.length>=40)return false
    await db.insert('enquiries',{...data,status:'new'})
    return true
  }
})
