import {renderJournal} from './journal-view.js'

const main=document.querySelector('main.journal')
const slug=new URLSearchParams(location.search).get('article')
const year=document.querySelector('[data-year]')
if(year)year.textContent=new Date().getFullYear()
async function load(){
  try{
    const response=await fetch('https://precious-grouse-682.convex.cloud/api/query',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({path:'journal:list',args:{},format:'json'}),signal:AbortSignal.timeout(12000)
    })
    const result=await response.json()
    if(!response.ok||result.status!=='success')throw Error()
    const items=result.value.filter(a=>/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug))
      .sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))
    const article=items.find(a=>a.slug===slug)
    if(slug&&!article){main.innerHTML='<p>This article is unavailable.</p><a href="journal.html">View Journal</a>';return}
    if(!items.length){main.textContent='No articles have been published yet.';return}
    document.title=(article?article.title+' | ':'')+'Journal | Benvora'
    // The shared renderer escapes all editorial fields. Keep links under the Pages project prefix.
    const markup=renderJournal(article,items)
      .replaceAll('href="/journal/','href="journal.html?article=')
      .replaceAll('href="/journal"','href="journal.html"')
      .replaceAll('href="/contact"','href="contact.html"')
      .replaceAll('src="/vendor/','src="vendor/')
    const render=()=>{main.innerHTML=markup}
    if(window.BenvoraMotion)window.BenvoraMotion.animateReorder(main,render)
    else render()
  }catch{main.textContent='Journal is temporarily unavailable. Please refresh to try again.'}
  finally{main.removeAttribute('aria-busy')}
}
load()
window.addEventListener('pageshow',event=>{if(event.persisted)load()})
