import {articles} from './articles.mjs'

// No account or network required for the original preview.
export async function getArticles(){
  if(process.env.BENVORA_JOURNAL!=='convex')return articles
  const response=await fetch(new URL('/api/query',process.env.CONVEX_URL),{
    method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(5000),
    body:JSON.stringify({path:'journal:list',args:{},format:'json'})
  })
  if(!response.ok)throw Error('Journal unavailable')
  const result=await response.json()
  if(result.status!=='success'||!Array.isArray(result.value))throw Error('Journal query failed')
  return result.value.filter(a=>/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug))
    .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
}

export async function saveEnquiry(data){
  const key=process.env.BENVORA_INTAKE_KEY
  const url=new URL('/enquiries',process.env.CONVEX_SITE_URL)
  if(!key || (url.protocol!=='https:' && !['localhost','127.0.0.1'].includes(url.hostname)))throw Error('Check intake configuration')
  const response=await fetch(url,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
    body:JSON.stringify(data)
  })
  if(response.status!==201)throw Object.assign(Error('Enquiry storage unconfirmed'),{code:'HTTP '+response.status})
}
