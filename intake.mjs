import {saveEnquiry} from './backend.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {homedir} from 'node:os'

// Keep private submissions out of the public build and the synced project tree.
export const inbox=process.env.BENVORA_INBOX || join(homedir(),'.benvora','inbox')
export async function deliver(data,folder=inbox,key=process.env.RESEND_API_KEY){
  if(process.env.BENVORA_INTAKE==='convex')return saveEnquiry(data)
  const id=randomUUID()
  if(key){
    const result=await fetch('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({
        from:process.env.BENVORA_FROM || 'Benvora <website@benvora.com>',
        to:['hello@benvora.com'],reply_to:data.email,
        subject:'New Benvora project enquiry',
        text:[data.name,data.email,'Project type: '+data.project_type,'',data.project_description].join('\n')
      })
    })
    if(!result.ok || !(await result.json()).id)throw Error('Delivery was not confirmed')
    return
  }
  await mkdir(folder,{recursive:true,mode:0o700})
  await writeFile(join(folder,id+'.json'),JSON.stringify({...data,received:new Date()},null,2),
    {flag:'wx',mode:0o600,flush:true})
}
const projectTypes=new Set(["Website development","Mobile applications","Custom software","AI and automation","Product engineering","Cloud and infrastructure","Other","Not sure yet"])
const attempts=new Map()
export async function intake(req,res,send=deliver){
  const reply=(code,message)=>res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({success:code===201,message}))
  if(req.headers['content-type']?.split(';')[0]!=='application/json'||req.headers['sec-fetch-site']==='cross-site')return reply(415,'Invalid submission.')
  const address=req.socket.remoteAddress
  const now=Date.now()
  for(const [ip,item] of attempts)if(item.until<=now)attempts.delete(ip)
  const limit=attempts.get(address)||{until:now+60000,count:0}
  attempts.set(address,limit)
  if(++limit.count>8)return reply(429,'Please wait a minute before trying again.')
  let data
  try{
    let raw=''
    req.setEncoding('utf8')
    for await(const part of req){
      raw+=part
      if(raw.length>20000)return reply(413,'Please shorten your message.')
    }
    const input=JSON.parse(raw)
    if(input.website_url)return reply(400,"Invalid submission.")
    if(!projectTypes.has(input.project_type))return reply(400,'Choose a project type.')
    data={project_type:input.project_type}
    for(const [field,max] of Object.entries({name:100,email:254,project_description:4000})){
      const value=input[field]?.trim()
      if(!value||value.length>max)throw Error()
      data[field]=value
    }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)||/[\r\n]/.test(data.name))throw Error()
  }catch{return reply(400,'Check your name, email and project details.')}
  try{
    await send(data)
    const destination=process.env.BENVORA_INTAKE==='convex'?'Convex':process.env.RESEND_API_KEY?'Email':'Local file'
    console.info('[Enquiry] '+destination+' confirmed at '+new Date().toISOString())
    if(destination==='Local file')return reply(201,'Saved on this computer only. Convex is disconnected.')
    return reply(201,'Thank you. Your enquiry has been received.')
  }catch(error){
    console.error('[Enquiry] Delivery unconfirmed',error.cause?.code||error.code||'Check backend configuration')
    return reply(503,'We could not confirm delivery. Please try again or email hello@benvora.com.')}
}
