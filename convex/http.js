import {httpRouter} from 'convex/server'
import {httpAction,env} from './_generated/server'
import {internal} from './_generated/api'

import {submit,preflight} from './publicIntake'

const http=httpRouter()
http.route({path:'/public/enquiries',method:'OPTIONS',handler:httpAction(preflight)})
http.route({path:'/public/enquiries',method:'POST',handler:httpAction(submit)})
http.route({
  path:'/enquiries',method:'POST',
  handler:httpAction(async (ctx,request)=>{
    // Only the Node intake endpoint can forward validated, rate-limited submissions.
    const key=env.BENVORA_INTAKE_KEY
    if(!key || request.headers.get('Authorization')!=='Bearer '+key){
      return new Response(null,{status:403})
    }
    await ctx.runMutation(internal.enquiries.save,await request.json())
    return new Response(null,{status:201})
  })
})

http.route({
  path:'/admin',method:'POST',
  handler:httpAction(async(ctx,request)=>{
    const key=env.BENVORA_ADMIN_KEY
    if(!key||request.headers.get('Authorization')!=='Bearer '+key)return new Response(null,{status:403})
    const type=request.headers.get('content-type')
    if(['image/png','image/jpeg','image/webp'].includes(type)){
      const blob=await request.blob()
      if(!blob.size||blob.size>4000000)return new Response(null,{status:413})
      const coverId=await ctx.storage.store(blob)
      return Response.json({coverId,url:await ctx.storage.getUrl(coverId)})
    }
    const {action,args}=await request.json()
    if(action==='browse')return Response.json(await ctx.runQuery(internal.admin.browse,args))
    if(action==='save')return Response.json(await ctx.runMutation(internal.admin.save,args))
    if(action==='status'){
      await ctx.runMutation(internal.admin.changeStatus,args)
      return Response.json({ok:true})
    }
    return new Response(null,{status:400})
  })
})
export default http
