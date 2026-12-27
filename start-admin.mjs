import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {parseEnv} from 'node:util'

const config=parseEnv(readFileSync('.env.local','utf8'))
const target=config.CONVEX_DEPLOYMENT
const host=target?.slice(4)
if(!/^dev:[a-z0-9-]+$/.test(target)||process.env.CONVEX_DEPLOY_KEY||config.CONVEX_DEPLOY_KEY||
   (process.env.CONVEX_DEPLOYMENT&&process.env.CONVEX_DEPLOYMENT!==target)||
   config.CONVEX_SITE_URL!=='https://'+host+'.convex.site'||config.CONVEX_URL!=='https://'+host+'.convex.cloud')
  throw Error('Use the configured cloud development deployment only.')
const pkg=JSON.parse(readFileSync('node_modules/convex/package.json','utf8'))
function cli(...args){
  const bin=resolve('node_modules/convex',typeof pkg.bin==='string'?pkg.bin:pkg.bin.convex)
  const result=spawnSync(process.execPath,[bin,...args],{stdio:'inherit'})
  if(result.status!==0)throw Error('Convex setup failed. Check the CLI output above.')
}
const file='.env.admin'
if(!existsSync(file)||process.argv.includes('--setup')){
  cli('dev','--once')
  const key=existsSync(file)?parseEnv(readFileSync(file,'utf8')).BENVORA_ADMIN_KEY:randomBytes(32).toString('hex')
  if(!/^[a-f0-9]{64}$/.test(key))throw Error('Check .env.admin')
  const temp=file+'-'+randomBytes(6).toString('hex')
  const {unlinkSync}=await import('node:fs')
  writeFileSync(temp,'BENVORA_ADMIN_KEY='+key+'\n',{flag:'wx',mode:0o600})
  try{
    cli('env','set','--from-file',temp)
    if(!existsSync(file))writeFileSync(file,readFileSync(temp),{flag:'wx',mode:0o600})
  }finally{unlinkSync(temp)}
}
Object.assign(process.env,config,parseEnv(readFileSync(file,'utf8')),{PORT:'5210',BENVORA_ADMIN:'1'})
await import('./serve.mjs')
console.log('Open http://127.0.0.1:5210/admin in your browser. Restart this command for a new code.')
