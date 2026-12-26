import {createServer} from 'node:http'
import {readFile,cp} from 'node:fs/promises'
import {extname} from 'node:path'
import {intake,inbox} from './intake.mjs'
export let server
const files=['index.html','privacy.html','terms.html','cookies.html','scroll.js','work.html','about.html','contact.html','contact.js','main.js','city.js','motion.js','style.css','mark.png','wordmark.png','vendor']
if(process.argv[2]==='build'){
  for(const file of files)await cp(file,'dist/'+file,{recursive:true})
  await import('./standalone.mjs')
}else{
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'}
  const pages=new Map([['/','index.html'],['/privacy','privacy.html'],['/terms','terms.html'],['/cookies','cookies.html'],['/work','work.html'],['/about','about.html'],['/contact','contact.html']])
  const port=Number(process.env.PORT||5208)
  server=createServer(async(req,res)=>{
    const path=req.url.split('?')[0].replace(/\/$/,'')||'/'
    if(req.method==='POST'&&path==='/api/intake')return intake(req,res)
    const file=pages.get(path)||path.slice(1)
    if(['GET','HEAD'].includes(req.method)&&(files.includes(file)||/^vendor\/[\w.-]+$/.test(file))){
      try{
        const data=await readFile(file)
        res.writeHead(200,{'Content-Type':types[extname(file)]||'text/plain'}).end(data)
        return
      }catch{}
    }
    res.writeHead(404).end()
  })
  server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port,process.env.RESEND_API_KEY?'Email delivery enabled':inbox))
}

