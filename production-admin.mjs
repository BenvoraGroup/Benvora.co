import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {parseEnv} from 'node:util'

const deployment='precious-grouse-682'
// Keep the production credential outside Git, the Pages output and OneDrive.
const folder=join(homedir(),'.benvora')
const file=join(folder,deployment+'.env')
if(process.argv.includes('--setup')){
  mkdirSync(folder,{recursive:true,mode:0o700})
  if(!existsSync(file))writeFileSync(file,'BENVORA_ADMIN_KEY='+randomBytes(32).toString('hex')+'\n',{flag:'wx',mode:0o600})
  const pkg=JSON.parse(readFileSync('node_modules/convex/package.json','utf8'))
  const bin=resolve('node_modules/convex',typeof pkg.bin==='string'?pkg.bin:pkg.bin.convex)
  const result=spawnSync(process.execPath,[bin,'env','set','--deployment',deployment,'--from-file',file],{stdio:'inherit'})
  if(result.status!==0)throw Error('Production setup failed. Retry from this same Windows account.')
  console.log('Production key configured. Run admin-production.cmd to sign in.')
}else{
  if(!existsSync(file))throw Error('Production key missing. See README.md before setting up this computer.')
  const {BENVORA_ADMIN_KEY:key}=parseEnv(readFileSync(file,'utf8'))
  if(!/^[0-9a-f]{64}$/.test(key))throw Error('Invalid production key file.')
  Object.assign(process.env,{BENVORA_ADMIN_KEY:key,CONVEX_SITE_URL:'https://'+deployment+'.convex.site',
    CONVEX_DEPLOYMENT:'prod:'+deployment,PORT:'5211',BENVORA_ADMIN:'1'})
  await import('./serve.mjs')
  console.log('Production inbox: http://127.0.0.1:5211/admin')
}
