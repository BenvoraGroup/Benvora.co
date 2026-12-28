import {internal} from './_generated/api'
import {internalMutation} from './_generated/server'
import {v} from 'convex/values'

const retentionMs=90*24*60*60*1000

export const purgeClosed=internalMutation({
  args:{},
  handler:async({db,scheduler})=>{
    // Only explicitly closed records with a known closure date are eligible.
    const cutoff=Date.now()-retentionMs
    const rows=await db.query('enquiries').withIndex('by_status_closedAt',q=>
      q.eq('status','closed').gt('closedAt',0).lte('closedAt',cutoff)).filter(q=>q.neq(q.field('retentionHold'),true)).take(100)
    for(const row of rows)await db.delete(row._id)
    if(rows.length===100)await scheduler.runAfter(0,internal.retention.purgeClosed,{})
    return {deleted:rows.length}
  }
})

export const deleteEnquiry=internalMutation({
  args:{id:v.id('enquiries')},
  handler:async({db},{id})=>{
    const row=await db.get(id)
    if(!row)return {deleted:false}
    // Require the operator to resolve any hold before deleting the record.
    if(row.retentionHold)throw Error("Enquiry is on retention hold")
    await db.delete(id)
    return {deleted:true}
  }
})

export const setHold=internalMutation({
  args:{id:v.id('enquiries'),hold:v.boolean()},
  handler:async({db},{id,hold})=>{
    const row=await db.get(id)
    if(!row)throw Error('Enquiry not found')
    await db.patch(id,{retentionHold:hold})
  }
})
