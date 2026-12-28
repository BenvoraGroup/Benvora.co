import {internalMutation,internalAction,env} from './_generated/server'
import {internal} from './_generated/api'
import {v} from 'convex/values'

// No public entry point. Bind each founder to a verified issuer + subject,
// never an email, browser claim or caller-supplied role.
export function permitted(identity,first,second){
  return !!first && !!second && first!==second &&
    [first,second].includes(identity?.tokenIdentifier)
}
export const record=internalMutation({
  args:{actor:v.string(),operation:v.string(),allowed:v.boolean()},
  handler:async({db},{actor,operation,allowed})=>{
    const recent=await db.query('studioEvents').withIndex('by_actor',q=>
      q.eq('actor',actor).gte('_creationTime',Date.now()-60000)).take(30)
    if(recent.length>=30||(!allowed&&recent.length>=5))return false
    await db.insert('studioEvents',{actor,operation,allowed})
    return allowed
  }
})
export const dispatch=internalAction({
  args:{operation:v.union(...['browse','save','deleteDraft','changeStatus','upload'].map(x=>v.literal(x))),args:v.any()},
  handler:async(ctx,{operation,args})=>{
    const identity=await ctx.auth.getUserIdentity()
    const allowed=permitted(identity,env.FOUNDER_ONE,env.FOUNDER_TWO)
    const ok=await ctx.runMutation(internal.founders.record,{
      actor:allowed?identity.tokenIdentifier:'denied',operation,allowed})
    if(!ok)throw Error('Access denied')
    if(operation==='upload')return ctx.runAction(internal.images.sanitize,args)
    if(operation==='browse')return ctx.runQuery(internal.admin.browse,args)
    return ctx.runMutation(internal.admin[operation],args)
  }
})
