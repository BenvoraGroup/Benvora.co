'use strict'
const $=id=>document.getElementById(id)
// The static public site only uses the production inbox.
const online=document.body.hasAttribute('data-online')
const production=location.port==='5211'
const initialTable=production?'enquiries':'articles'
if(production){
  document.querySelector('#login small').textContent='Private workspace · Production'
  document.querySelector('header em').textContent='Live inbox'
  $('articles').hidden=true
}
const form=$('story'), fields=form.elements
let session=online?null:sessionStorage.getItem('studio'),table,current,cursor,dirty=false,pending,localUrl,busy=false
function element(tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}
function show(id){
  for(const panel of ['login','library','editor'])$(panel).hidden=panel!==id
  document.querySelector('nav').hidden=id==='login'
  $('message').textContent=''
  window.scrollTo(0,0)
}
function clear(){
  session=null
  if(!online)sessionStorage.removeItem('studio')
  $('rows').replaceChildren()
  $('reading').replaceChildren()
  form.reset()
  current=null
  dirty=false
  if(localUrl)URL.revokeObjectURL(localUrl)
  $('cover').removeAttribute('src')
  show('login')
}
async function run(fn){
  if(busy)return
  busy=true
  $('message').textContent='Working…'
  try{await fn();if($('message').textContent==='Working…')$('message').textContent=''}
  catch(error){$('message').textContent=error.message}
  finally{busy=false}
}
async function request(path,body,auth=session){
  const response=await fetch((online?'https://precious-grouse-682.convex.site/studio/':'/admin/')+path,{method:'POST',headers:{Authorization:'Bearer '+auth,
    'Content-Type':body instanceof Blob?body.type:'application/json'},body:body instanceof Blob?body:JSON.stringify(body)})
  const result=await response.json()
  if(response.status===401)clear()
  if(!response.ok||result.error)throw Error(result.error||'Request failed.')
  return result
}
const api=(action,args)=>request('api',{action,args})
function confirmAction(title,message,label){
  const dialog=$('confirmAction')
  $('confirmTitle').textContent=title
  $('confirmText').textContent=message
  $('acceptAction').textContent=label
  dialog.returnValue=''
  $('cancelAction').onclick=()=>dialog.close('cancel')
  $('acceptAction').onclick=()=>dialog.close('confirm')
  return new Promise(resolve=>{
    dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'),{once:true})
    dialog.showModal()
  })
}
function navigate(fn){
  if(busy)return
  if(!dirty)return run(fn)
  pending=fn
  $('discard').hidden=false
  $('stay').focus()
}
$('stay').onclick=()=>{$('discard').hidden=true}
$('leave').onclick=()=>{$('discard').hidden=true;dirty=false;run(pending)}
$('login').onsubmit=e=>{
  e.preventDefault()
  run(async()=>{
    const code=$('code').value.trim()
    $('code').value=''
    session=(await request('login',{},code)).session
    if(!online)sessionStorage.setItem('studio',session)
    await browse(initialTable)
  })
}
$('logout').onclick=()=>navigate(async()=>{
  if(!await confirmAction('Sign out?','Your Studio session will end.','Sign out'))return
  await request('logout',{});clear()
})
$('articles').onclick=$('back').onclick=()=>navigate(()=>browse('articles'))
$('enquiries').onclick=()=>navigate(()=>browse('enquiries'))
$('refresh').onclick=()=>run(()=>browse('enquiries'))
// Refresh the first page when returning from the contact form.
window.addEventListener('focus',()=>{
  if(!busy && table==='enquiries' && !$('library').hidden && !document.querySelector('#rows select:focus'))
    run(()=>browse('enquiries'))
})
$('more').onclick=()=>run(()=>browse(table,true))
$('create').onclick=()=>edit()
async function browse(name,more=false){
  const articles=name==='articles'
  document.querySelector('nav').hidden=false
  const result=await api('browse',{table:name,paginationOpts:{numItems:12,cursor:more?cursor:null}})
  table=name
  if(!more){
    show('library')
    $('rows').replaceChildren()
  }
  $('heading').textContent=articles?'Journal.':'Enquiries.'
  $('refresh').hidden=articles
  $('create').hidden=!articles
  for(const id of ['articles','enquiries'])$(id).setAttribute('aria-pressed',String(name===id))
  cursor=result.continueCursor
  $('more').hidden=result.isDone
  if(!more&&!result.page.length)$('rows').textContent=articles?'No articles yet.':'No enquiries yet.'
  for(const row of result.page){
    const card=element('div','')
    if(articles){
      const status=row.published?(row.hasDraft?'Published · Draft changes':'Published'):'Draft'
      const button=element('button','Edit article')
      button.onclick=()=>edit(row)
      card.append(element('small',status+' · '+row.category),element('h2',row.title),element('p',row.author+' · '+row.date),button)
    }else{
      const select=element('select','')
      select.setAttribute('aria-label','Status for '+row.name)
      for(const value of ['new','in progress','closed'])select.add(new Option(value,value))
      select.value=row.status
      select.onchange=()=>{
        if(busy){select.value=row.status;return}
        run(async()=>{
          select.disabled=true
          try{await api('status',{id:row._id,status:select.value});row.status=select.value}
          finally{select.value=row.status;select.disabled=false}
        })
      }
      card.append(element('small',row.project_type+' · '+new Date(row._creationTime).toLocaleString()),
        element('h2',row.name),element('p',row.email),element('p',row.project_description),select)
    }
    $('rows').append(card)
  }
}
function cover(src){
  $('cover').hidden=!src
  if(src)$('cover').src=online&&src.startsWith('/vendor/')?'..'+src:src
  else $('cover').removeAttribute('src')
}
function edit(row={revision:-1}){
  if(busy)return
  current={...row,revision:row.revision??0}
  if(localUrl)URL.revokeObjectURL(localUrl)
  localUrl=null
  form.reset()
  for(const name of ['slug','title','category','summary','author','label','alt'])if(row[name])fields[name].value=row[name]
  fields.slug.readOnly=!!row.slug
  fields.body.value=row.paragraphs?.join('\n\n')||''
  const date=row.date?new Date(row.date):new Date()
  fields.date.valueAsDate=Number.isFinite(date.valueOf())?date:new Date()
  cover(row.previewUrl||row.image)
  $('unpublish').hidden=!row.published
  $('deleteDraft').hidden=!row._id||!!row.published
  $('fields').hidden=false
  $('reading').hidden=true
  $('preview').textContent='Preview'
  $('discard').hidden=true
  dirty=false
  show('editor')
}
form.oninput=()=>{dirty=true;$('message').textContent=''}
fields.title.onblur=()=>{
  if(!fields.slug.value)fields.slug.value=fields.title.value.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,120).replace(/^-|-$/g,'')
}
$('file').onchange=()=>{
  if(localUrl)URL.revokeObjectURL(localUrl)
  localUrl=null
  const file=$('file').files[0]
  if(file){
    if(file.size>4000000||!['image/jpeg','image/png','image/webp'].includes(file.type)){
      $('file').value=''
      $('message').textContent='Choose a JPEG, PNG or WebP up to 4 MB.'
    }else localUrl=URL.createObjectURL(file)
  }
  cover(localUrl||current.previewUrl||current.image)
}
function article(){
  const data={}
  for(const name of ['title','label','author','category','summary','alt'])data[name]=fields[name].value.trim()
  data.label||=data.category.toUpperCase()
  data.date=fields.date.valueAsDate?.toLocaleDateString('en-US',{dateStyle:'long',timeZone:'UTC'})||''
  data.paragraphs=fields.body.value.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean)
  if(current.coverId)data.coverId=current.coverId
  else if(current.image)data.image=current.image
  return data
}
$('preview').onclick=()=>{
  const data=article(),reading=$('reading')
  reading.hidden=!reading.hidden
  $('fields').hidden=!reading.hidden
  $('preview').textContent=reading.hidden?'Preview':'Edit'
  reading.replaceChildren(element('small',data.label+' · Preview'),element('h1',data.title),element('p',data.author+' · '+data.date))
  if(!$('cover').hidden){const img=$('cover').cloneNode();img.removeAttribute('id');img.alt=data.alt;reading.append(img)}
  for(const p of data.paragraphs)reading.append(element('p',p))
}
function approveMissingCover(hasImage){
  const dialog=$('coverWarning')
  $('warningTitle').textContent=hasImage?'Publish without an image description?':'Publish without a cover image?'
  $('warningText').textContent=hasImage
    ?'A description helps readers who use screen readers understand your image.'
    :'A cover image helps your article stand out. You can publish now and add one later.'
  // Reset approval so Escape never reuses a previous decision.
  dialog.returnValue=''
  $('editCover').onclick=()=>dialog.close('edit')
  $('approveCover').onclick=()=>dialog.close('publish')
  return new Promise(resolve=>{
    dialog.addEventListener('close',()=>resolve(dialog.returnValue==='publish'),{once:true})
    dialog.showModal()
  })
}
async function save(mode){
  const data=article(),slug=fields.slug.value
  const file=$('file').files[0]
  const hasImage=Boolean(file||data.image||data.coverId)
  const confirmMissingCover=mode==='publish'&&(!hasImage||!data.alt)
  if(confirmMissingCover){
    if(!data.summary||!data.author||!data.date||!data.paragraphs.length)
      throw Error('Add the summary, author, date and article body before publishing.')
    $('message').textContent=''
    if(!await approveMissingCover(hasImage))return
  }
  if(mode==='publish'||mode==='unpublish'){
    const publishing=mode==='publish'
    if(!await confirmAction(publishing?'Publish article?':'Unpublish article?',
      publishing?'This article will be visible in the public Journal.':'This article will be removed from the public Journal.',
      publishing?'Publish':'Unpublish'))return
  }
  form.querySelector('fieldset').disabled=true
  try{
    if(file&&mode!=='unpublish'){
      await $('cover').decode()
      const upload=await request('api',file)
      current.coverId=data.coverId=upload.coverId
      current.previewUrl=upload.url
      delete data.image
      $('file').value=''
    }
    const result=await api('save',{mode,slug,revision:current.revision,data,...(confirmMissingCover?{confirmMissingCover}: {})})
    current.revision=result.revision
    fields.slug.readOnly=true
    if(mode!=='draft')current.published=mode==='publish'
    $('unpublish').hidden=!current.published
    $('deleteDraft').hidden=!current._id||!!current.published
    $('discard').hidden=true
    if(mode!=='unpublish')dirty=false
    $('message').textContent=mode==='draft'?'Draft saved.':mode==='publish'?(online?'Published to the Journal.':'Published to the development Journal.'):'Unpublished. The article is now private.'
  }finally{form.querySelector('fieldset').disabled=false}
}
form.onsubmit=e=>{e.preventDefault();run(()=>save(e.submitter?.value||'draft'))}
$('deleteDraft').onclick=()=>run(async()=>{
  if(!current?._id||current.published)return
  if(!await confirmAction('Delete draft?','This permanently deletes the saved draft. This cannot be undone.','Delete draft'))return
  await api('deleteDraft',{id:current._id,revision:current.revision})
  dirty=false
  await browse('articles')
  $('message').textContent='Draft deleted.'
})
$('unpublish').onclick=()=>run(()=>save('unpublish'))
if(session)run(()=>browse(initialTable))
