import {spawnSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,unlinkSync,appendFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {resolve} from 'node:path'

const config='.env.local'
function settings(){return existsSync(config)?parseEnv(readFileSync(config,'utf8')):{}}
function devOnly(){
  const target=process.env.CONVEX_DEPLOYMENT||settings().CONVEX_DEPLOYMENT
  if(process.env.CONVEX_DEPLOY_KEY||settings().CONVEX_DEPLOY_KEY||(target&&!target.startsWith('dev:')))
    throw Error('Setup is limited to a signed-in cloud development deployment.')
}
function cli(...args){
  const pkg=JSON.parse(readFileSync('node_modules/convex/package.json','utf8'))
  const executable=resolve('node_modules/convex',typeof pkg.bin==='string'?pkg.bin:pkg.bin.convex)
  const result=spawnSync(process.execPath,[executable,...args],{stdio:'inherit'})
  if(result.status!==0)throw Error('Convex setup stopped. Check the CLI output above.')
}
devOnly()
cli('dev','--once')
devOnly()
const env=settings()
const deployment=env.CONVEX_DEPLOYMENT
if(!/^dev:[a-z0-9-]+$/.test(deployment))throw Error('Select a cloud development deployment in .env.local.')
const host=deployment.slice(4)
const url='https://'+host+'.convex.cloud'
const site='https://'+host+'.convex.site'
if((env.CONVEX_URL&&env.CONVEX_URL!==url)||(env.CONVEX_SITE_URL&&env.CONVEX_SITE_URL!==site))
  throw Error('Check that the URLs in .env.local match your dev deployment.')
cli('run','journal:seed')
const key=env.BENVORA_INTAKE_KEY||randomBytes(32).toString('hex')
if(!/^[a-f0-9]{64}$/.test(key))throw Error('Expected a 32-byte hex intake key.')
// Pass only the intake key, never the full local environment or CLI arguments.
const temp='.env.intake-'+randomBytes(8).toString('hex')
if(!env.BENVORA_INTAKE_KEY)appendFileSync(config,'\nBENVORA_INTAKE_KEY='+key+'\n')
writeFileSync(temp,'BENVORA_INTAKE_KEY='+key+'\n',{flag:'wx',mode:0o600})
try{cli('env','set','--from-file',temp)}finally{unlinkSync(temp)}
const defaults={CONVEX_URL:url,CONVEX_SITE_URL:site,BENVORA_JOURNAL:'convex',BENVORA_INTAKE:'convex'}
for(const [name,value] of Object.entries(defaults)){
  if(!(name in env))appendFileSync(config,name+'='+value+'\n')
}
console.log('Development setup finished. Existing mode overrides were preserved. Restart launch.cmd.')
