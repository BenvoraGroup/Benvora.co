import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'

const token=()=>randomBytes(24).toString('base64url')
export function makeAdmin(key,site,announce=console.log){
  let code,session,expires
  function rotate(){
    code=token()
    session=null
    announce('Admin sign-in code (keep private): '+code)
  }
  rotate()
  return async(req,res,path)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; img-src 'self' blob: https:; base-uri 'none'; form-action 'none'")
    const reply=(status,value)=>res.writeHead(status,{'Content-Type':'application/json'}).end(JSON.stringify(value))
    const host='127.0.0.1:'+req.socket.localPort
    if(req.headers.host!==host)return reply(403,{error:'Use the local 127.0.0.1 address.'})
    try{
      const asset=new Map([['/admin',['html','text/html']],['/admin/app.js',['js','text/javascript']],['/admin/app.css',['css','text/css']]]).get(path)
      if(req.method==='GET'&&asset){
        const page=await readFile(new URL('./admin/dashboard.'+asset[0],import.meta.url))
        return res.writeHead(200,{'Content-Type':asset[1]+'; charset=utf-8'}).end(page)
      }
      if(req.method!=='POST'||req.headers.origin!=='http://'+host)return reply(403,{error:'Invalid origin.'})
      if(path==='/admin/login'){
        if(!code||req.headers.authorization!=='Bearer '+code)return reply(401,{error:'Check the code in your terminal.'})
        code=null
        session=token()
        expires=Date.now()+8*3600000
        return reply(200,{session})
      }
      if(session&&Date.now()>=expires)rotate()
      if(!session||req.headers.authorization!=='Bearer '+session)return reply(401,{error:'Sign in with the latest terminal code.'})
      if(path==='/admin/logout'){rotate();return reply(200,{ok:true})}
      if(path!=='/admin/api')return reply(404,{error:'Unknown action.'})
      const type=req.headers['content-type']
      if(!['application/json','image/jpeg','image/webp','image/png'].includes(type))return reply(415,{error:'Choose a JPEG, PNG or WebP.'})
      const chunks=[]
      let size=0
      for await(const chunk of req){
        size+=chunk.length
        if(size>(type==='application/json'?350000:4000000))return reply(413,{error:'File or article too large.'})
        chunks.push(chunk)
      }
      // Only the local session token reaches the browser. Never forward arbitrary routes.
      const upstream=await fetch(new URL('/admin',site),{method:'POST',redirect:'error',
        signal:AbortSignal.timeout(20000),body:Buffer.concat(chunks),
        headers:{Authorization:'Bearer '+key,'Content-Type':type}})
      if(!upstream.ok)throw Error()
      return reply(200,await upstream.json())
    }catch{return reply(502,{error:'Convex did not confirm the request. Check the connection and reload before retrying.'})}
  }
}
