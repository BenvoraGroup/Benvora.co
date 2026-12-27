import {readFile,readdir} from 'node:fs/promises'
import {join} from 'node:path'
import {inbox} from './intake.mjs'
import {saveEnquiry} from './backend.mjs'

const env=process.env
const target=env.CONVEX_DEPLOYMENT
if(!/^dev:[a-z0-9-]+$/.test(target)||env.CONVEX_SITE_URL!=='https://'+target.slice(4)+'.convex.site'||
   !env.BENVORA_ADMIN_KEY||!env.BENVORA_INTAKE_KEY)throw Error('Check your development deployment and admin setup.')

const keys=['name','email','project_type','project_description']
async function exists(data){
  let cursor=null
  do{
    const response=await fetch(new URL('/admin',env.CONVEX_SITE_URL),{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+env.BENVORA_ADMIN_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({action:'browse',args:{table:'enquiries',paginationOpts:{numItems:30,cursor}}})
    })
    if(!response.ok)throw Error('Inbox check returned HTTP '+response.status)
    const result=await response.json()
    if(result.page.some(row=>keys.every(key=>row[key]===data[key])))return true
    if(result.isDone)return false
    cursor=result.continueCursor
  }while(cursor)
  throw Error('Inbox verification incomplete')
}
async function recover(){
  // Only consider the latest complete contact form. Never forward legacy records in bulk.
  const records=[]
  for(const file of await readdir(inbox)){
    if(!/^[a-f0-9-]{36}\.json$/i.test(file))continue
    const row=JSON.parse(await readFile(join(inbox,file),'utf8'))
    if(keys.every(k=>typeof row[k]==='string'&&row[k].trim())&&Number.isFinite(Date.parse(row.received)))records.push(row)
  }
  const row=records.sort((a,b)=>Date.parse(b.received)-Date.parse(a.received))[0]
  if(!row)throw Error('No complete local enquiry found.')
  console.log('Latest complete local enquiry:',new Date(row.received).toLocaleString(),target)
  const data=Object.fromEntries(keys.map(k=>[k,row[k]]))
  if(await exists(data))return console.log('Already verified in the admin inbox. No duplicate sent.')
  await saveEnquiry(data)
  if(!await exists(data))throw Error('Write returned success but the admin inbox did not confirm it.')
  console.log('Enquiry verified in Convex and the admin inbox. Local copy retained.')
}
recover().catch(error=>{
  console.error('Recovery unconfirmed. Local copy retained.',error.cause?.code||error.message)
  process.exitCode=1
})
