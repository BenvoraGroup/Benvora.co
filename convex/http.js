import {httpRouter} from 'convex/server'
import {httpAction,env} from './_generated/server'
import {internal} from './_generated/api'

import {token,digest} from './studio'
import {cors,submit,preflight} from './publicIntake'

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
    return adminRequest(ctx,request)
  })
})
async function adminRequest(ctx,request){
    const type=request.headers.get('content-type')
    if(['image/png','image/jpeg','image/webp'].includes(type)){
      const blob=await request.blob()
      if(!blob.size||blob.size>4000000)return new Response(null,{status:413})
      const coverId=await ctx.storage.store(blob)
      return Response.json({coverId,url:await ctx.storage.getUrl(coverId)})
    }
    const {action,args}=await request.json()
    if(action==='browse')return Response.json(await ctx.runQuery(internal.admin.browse,args))
    if(action==='deleteDraft')return Response.json(await ctx.runMutation(internal.admin.deleteDraft,args))
    if(action==='save')return Response.json(await ctx.runMutation(internal.admin.save,args))
    if(action==='status'){
      await ctx.runMutation(internal.admin.changeStatus,args)
      return Response.json({ok:true})
    }
    return new Response(null,{status:400})
}

for(const operation of ['login','logout','api']){
  const path='/studio/'+operation
  for(const method of ['POST','OPTIONS']){
    http.route({path,method,handler:httpAction(async(ctx,request)=>{
      const headers=cors(request)
      if(!headers)return new Response(null,{status:403})
      headers['Access-Control-Allow-Headers']='Authorization, Content-Type'
      if(method==='OPTIONS')return new Response(null,{status:204,headers})
      const reply=(data,status=200)=>Response.json(data,{status,headers})
      const denied=()=>reply({error:'Code or session expired. Generate a new production code.'},401)
      const key=request.headers.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
      if(!key)return denied()
      const hash=await digest(key)
      if(operation==='login'){
        const session=token()
        const ok=await ctx.runMutation(internal.studio.exchange,{hash,next:await digest(session)})
        return ok?reply({session}):denied()
      }
      if(operation==='logout'){
        await ctx.runMutation(internal.studio.logout,{hash})
        return reply({ok:true})
      }
      if(!await ctx.runQuery(internal.studio.valid,{hash}))return denied()
      try{
        const response=await adminRequest(ctx,request)
        if(!response.ok)return reply({error:'Check your request or file size.'},response.status)
        return reply(await response.json())
      }catch{return reply({error:'Could not complete this action. Refresh and try again.'},400)}
    })})
  }
}
export default http
