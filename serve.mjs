import {createServer} from 'node:http'
import {readFile,cp} from 'node:fs/promises'
import {extname} from 'node:path'
import {intake,inbox} from './intake.mjs'
import {journal, withJournal} from './journal.mjs'
import {getArticles} from './backend.mjs'
import {makeAdmin} from './admin.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'

// Loading the entry point directly must use the same inbox as launch.cmd.
// Imported test servers and the admin launcher supply their own configuration.
const direct=process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)
if(direct&&process.argv[2]!=='build'){
  if(existsSync('.env.local'))process.loadEnvFile('.env.local')
  if(process.env.BENVORA_INTAKE!=='convex' && process.env.BENVORA_INTAKE!=='local' && !process.env.RESEND_API_KEY)
    throw Error('Missing inbox configuration. Check .env.local before starting the website.')
}
export let server
const files=['index.html','privacy.html','terms.html','cookies.html','scroll.js','work.html','about.html','contact.html','contact.js','main.js','city.js','motion.js','style.css','mark.png','wordmark.png','vendor']
if(process.argv[2]==='build'){
  for(const file of files)await cp(file,'dist/'+file,{recursive:true})
  await import('./standalone.mjs')
}else{
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'}
  const pages=new Map([['/','index.html'],['/privacy','privacy.html'],['/terms','terms.html'],['/cookies','cookies.html'],['/work','work.html'],['/about','about.html'],['/contact','contact.html']])
  const port=Number(process.env.PORT||5208)
  const admin=process.env.BENVORA_ADMIN==='1'&&process.env.BENVORA_ADMIN_KEY&&makeAdmin(process.env.BENVORA_ADMIN_KEY,process.env.CONVEX_SITE_URL)
  server=createServer(async(req,res)=>{
    const path=req.url.split('?')[0].replace(/\/$/,'')||'/'
    if(admin&&(path==='/admin'||path.startsWith('/admin/')))return admin(req,res,path)
    if(['GET','HEAD'].includes(req.method) && path.startsWith('/journal')){
      let page
      try{page=await journal(path,await getArticles())}
      catch{return res.writeHead(503).end('Journal temporarily unavailable.')}
      if(page)return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(page)
    }
    if(req.method==='POST'&&path==='/api/intake')return intake(req,res)
    const file=pages.get(path)||path.slice(1)
    if(['GET','HEAD'].includes(req.method)&&(files.includes(file)||/^vendor\/[\w.-]+$/.test(file))){
      try{
        const data=await readFile(file)
        let body=data
        if(file.endsWith('.html')){
          // An outage should never block Contact or expose stale local posts.
          body=withJournal(data.toString(),await getArticles().catch(()=>[]))
        }
        res.writeHead(200,{'Content-Type':types[extname(file).toLowerCase()]||'text/plain'}).end(body)
        return
      }catch{}
    }
    res.writeHead(404).end()
  })
  server.on('error',error=>{
    if(error.code!=='EADDRINUSE')throw error
    console.error('Port '+port+' is already in use. Close the previous Benvora server and restart.')
    process.exitCode=1
  })
  server.listen(port,'127.0.0.1',()=>{
    const base='http://127.0.0.1:'+server.address().port
    console.log(base,process.env.BENVORA_INTAKE==='convex'?'Convex inbox '+process.env.CONVEX_DEPLOYMENT:process.env.RESEND_API_KEY?'Email delivery enabled':inbox)
    // Never open an older process when the port is already occupied.
    if(process.argv.includes('--launch')&&process.platform==='win32')
      spawn('explorer.exe',[base+'/'],{detached:true,stdio:'ignore'}).unref()
  })
}

