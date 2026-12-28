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

export default http
