import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'

const mode=process.env.BENVORA_PAGES_MODE||'project'
if (!['project','domain'].includes(mode)) throw Error('Unknown Pages mode')
const prefix=mode==='project'?'/soemthing/':'/'
const root=resolve('pages-site')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png',
  '.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain'}
createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname
  // Preview submissions are simulated so local testing cannot create real enquiries.
  if(req.method==='POST'&&path==='/api/intake'){
    req.resume()
    return res.writeHead(201,{'Content-Type':'application/json'}).end(JSON.stringify({success:true,message:'Preview only. No enquiry was sent.'}))
  }
  if(!['GET','HEAD'].includes(req.method)||!path.startsWith(prefix))return res.writeHead(404).end()
  const rel=decodeURIComponent(path.slice(prefix.length))||'index.html'
  const file=resolve(root,rel.endsWith('/')?rel+'index.html':rel)
  if(!file.startsWith(root+sep))return res.writeHead(403).end()
  try{
    let body=await readFile(file)
    if(rel==='contact.js')body=Buffer.from(body.toString().replace(
      'https://precious-grouse-682.convex.site/public/enquiries','/api/intake'))
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'}).end(req.method==='HEAD'?undefined:body)
  }catch{
    const body=await readFile(resolve(root,'404.html')).catch(()=>Buffer.from('Not found'))
    res.writeHead(404,{'Content-Type':'text/html'}).end(body)
  }
}).listen(5209,'127.0.0.1',()=>console.log('Preview http://127.0.0.1:5209'+prefix))
