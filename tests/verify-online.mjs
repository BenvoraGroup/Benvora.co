import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { articles } from '../articles.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PW_PATH||process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
function build(mode,withPosts=false,ga='') {
  const env={...process.env,BENVORA_JOURNAL_ENABLED:String(withPosts),BENVORA_PAGES_MODE:mode,BENVORA_GA4_ID:ga,
    BENVORA_JOURNAL_APPROVED_SLUGS:withPosts?articles.map(a=>a.slug).join(','):''}
  const args=withPosts?['--import','./tests/mock-journal-fetch.mjs','build-pages.mjs']:['build-pages.mjs']
  const result=spawnSync(process.execPath,args,{env,encoding:'utf8'})
  assert.equal(result.status,0,result.stderr)
}
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
  for(const mode of ['project','domain']) {
    build(mode)
    const prefix=mode==='project'?'/soemthing/':'/'
    const base='https://audit.test'+prefix
    assert.ok(!existsSync('pages-site/journal.html'))
    assert.equal(existsSync('pages-site/CNAME'),false)
    assert.match(readFileSync('pages-site/sitemap.xml','utf8'),/https:\/\/www\.benvora\.co\.in\//)
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    let success=false
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url())
      if(url.hostname.endsWith('.convex.site'))
        return route.fulfill({status:success?201:503,json:{success,message:success?'Thank you. Your enquiry has been received.':'Delivery unavailable.'}})
      if(url.hostname!=='audit.test')return route.abort()
      if(!url.pathname.startsWith(prefix))return route.fulfill({status:404,body:'Not found'})
      const rel=decodeURIComponent(url.pathname.slice(prefix.length))||'index.html'
      const file=resolve('pages-site',rel)
      if(!file.startsWith(resolve('pages-site')+'\\')||!existsSync(file)||statSync(file).isDirectory())
        return route.fulfill({status:404,body:'Not found'})
      const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png',
        '.webp':'image/webp','.jpg':'image/jpeg','.xml':'application/xml'}
      return route.fulfill({path:file,contentType:types[extname(file)]||'application/octet-stream'})
    })
    for(const width of [390,1440]) {
      await page.setViewportSize({width,height:850})
      for(const name of ['index','work','about','contact','privacy','terms','cookies']) {
        await page.goto(base+name+'.html',{waitUntil:'domcontentloaded'})
        assert.equal(await page.locator('h1').count(),1,mode+' '+name)
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),
          'https://www.benvora.co.in/'+(name==='index'?'':name+'.html'))
        assert.equal(await page.locator('meta[name=description]').count(),1)
        assert.equal(await page.locator('script[src*=analytics]').count(),1)
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,mode+' '+name+' overflow')
        const refs=await page.evaluate(()=>[...document.querySelectorAll('[href],[src]')]
          .map(el=>el.href?.baseVal||el.getAttribute('href')||el.getAttribute('src'))
          .filter(Boolean).map(value=>new URL(value,location.href).href)
          .filter(value=>value.startsWith('https://audit.test/')))
        for(const ref of refs) {
          const path=new URL(ref).pathname
          assert.ok(path.startsWith(prefix),name+' escapes base: '+ref)
          const file=resolve('pages-site',decodeURIComponent(path.slice(prefix.length))||'index.html')
          assert.ok(existsSync(file),name+' missing reference: '+ref)
        }
      }
    }
    await page.goto(base+'contact.html')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.tagName),'A')
    await page.getByRole('navigation',{name:'Main'}).getByRole('link',{name:'Work'}).click()
    assert.ok(page.url().endsWith('work.html'))
    await page.getByRole('navigation',{name:'Main'}).getByRole('link',{name:"Let's talk"}).click()
    await page.fill('[name=name]','Local test')
    await page.fill('[name=email]','test@example.com')
    await page.selectOption('[name=project_type]','Other')
    await page.fill('textarea','Local test')
    await page.click('form button')
    await page.getByText('Delivery unavailable.').waitFor()
    success=true
    await page.click('form button')
    await page.getByText('Thank you. Your enquiry has been received.').waitFor()
    assert.equal(await page.inputValue('[name=name]'),'')
    assert.deepEqual(errors,[])
    await page.close()
    build(mode,true)
    for(const a of articles) {
      const html=readFileSync('pages-site/journal/'+a.slug+'.html','utf8')
      assert.ok(html.includes('Article'))
      assert.ok(html.includes('<h1>'))
    }
    assert.ok(existsSync('pages-site/journal.html'))
    console.log(mode+' build, static metadata, responsive pages, simulated form and Journal passed.')
  }
  build('domain',false,'G-TEST123456')
  const consent=await browser.newPage()
  let googleRequests=0
  const googleUrls=[]
  await consent.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.hostname==='www.googletagmanager.com'){
      googleRequests++
      googleUrls.push(url.href)
      return route.fulfill({body:'',contentType:'text/javascript'})
    }
    if(url.hostname!=='audit.test')return route.abort()
    const file=resolve('pages-site',url.pathname.slice(1)||'index.html')
    const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'}
    if(!existsSync(file))return route.fulfill({status:404})
    return route.fulfill({path:file,contentType:types[extname(file)]||'application/octet-stream'})
  })
  await consent.goto('https://audit.test/contact.html')
  await consent.getByRole('button',{name:'Decline'}).click()
  assert.equal(googleRequests,0)
  await consent.getByRole('button',{name:'Cookie choices'}).click()
  await consent.getByRole('button',{name:'Allow analytics'}).click()
  await consent.waitForFunction(()=>!!window.dataLayer)
  await consent.waitForTimeout(100)
  assert.deepEqual(googleUrls,['https://www.googletagmanager.com/gtm.js?id=GTM-KZWSQC5Z'])
  await consent.evaluate(()=>document.dispatchEvent(new Event('benvora:enquiry-success')))
  const events=await consent.evaluate(()=>window.dataLayer.map(x=>Array.isArray(x)||typeof x?.length==='number'?Array.from(x):x))
  assert.ok(events.some(x=>x.event==='enquiry_success'))
  assert.equal(events.filter(x=>x.event==='generate_lead').length,1)
  assert.ok(!JSON.stringify(events).includes('test@example.com'))
  await consent.close()
  console.log('Optional analytics consent and event checks passed with a mock Google script.')
} finally {
  await browser.close()
  build('project')
}
