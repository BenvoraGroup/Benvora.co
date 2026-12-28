import {internal} from './_generated/api'

const origins=new Set(['https://benvora.co.in','https://www.benvora.co.in','https://muzzy-7.github.io'])
// Explicit origins only. Configure separately in the development deployment.
for (const value of (process.env.BENVORA_ALLOWED_ORIGINS || '').split(',').map(s=>s.trim()).filter(Boolean)) {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.origin !== value) throw Error('Invalid allowed origin')
  origins.add(value)
}
const services=new Set(['Website development','Mobile applications','Custom software','AI and automation','Product engineering','Cloud and infrastructure','Other','Not sure yet'])

export function cors(request){
  const origin=request.headers.get('Origin')
  if(!origins.has(origin))return null
  return {'Access-Control-Allow-Origin':origin,'Vary':'Origin','Cache-Control':'no-store',
    'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}
}
export async function preflight(ctx,request){
  const headers=cors(request)
  return headers?new Response(null,{status:204,headers}):new Response(null,{status:403})
}

export async function submit(ctx,request){
  const headers=cors(request)
  if(!headers)return new Response(null,{status:403})
  const reply=(status,message)=>Response.json({success:status===201,message},{status,headers})
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return reply(415,'Invalid submission.')
  if(Number(request.headers.get('content-length'))>20000)return reply(413,'Please shorten your message.')
  const data={}
  try{
    const bytes=await request.arrayBuffer()
    if(bytes.byteLength>20000)return reply(413,'Please shorten your message.')
    const input=JSON.parse(new TextDecoder().decode(bytes))
    if(input.website_url)return reply(400,"Invalid submission.")
    if(!services.has(input.project_type))return reply(400,'Choose a project type.')
    data.project_type=input.project_type
    for(const [field,max] of Object.entries({name:100,email:254,project_description:4000})){
      const value=input[field]?.trim()
      if(!value||value.length>max)throw Error()
      data[field]=value
    }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)||/[\r\n]/.test(data.name))throw Error()
    data.email=data.email.toLowerCase()
  }catch{return reply(400,'Check your name, email and project details.')}
  try{
    const accepted=await ctx.runMutation(internal.enquiries.submitPublic,data)
    return accepted?reply(201,'Thank you. Your enquiry has been received.'):
      reply(429,'Please wait a minute before trying again.')
  }catch{return reply(503,'We could not confirm delivery. Please try again or email hello@benvora.com.')}
}
