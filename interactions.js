'use strict'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const finePointer=matchMedia('(pointer: fine)')

// Only animate content below the opening scene. The scene owns its own motion.
if('IntersectionObserver' in window&&!reduced.matches){
  const sections=[...document.querySelectorAll('.after>section,.page>section,.journal>section')]
    .filter(section=>section.getBoundingClientRect().top>innerHeight*.9)
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.add('section-entered')
      observer.unobserve(entry.target)
    }
  },{rootMargin:'0px 0px -5% 0px',threshold:0})
  for(const section of sections){
    section.classList.add('section-pending')
    observer.observe(section)
  }
  reduced.addEventListener('change',()=>{
    if(reduced.matches){
      observer.disconnect()
      sections.forEach(section=>section.classList.remove('section-pending'))
    }
  })
}

if(!reduced.matches){
  let curtain
  function removeCurtain(){
    curtain?.remove()
    curtain=null
  }
  function layer(){
    if(!curtain){
      curtain=document.createElement('div')
      curtain.className='page-curtain'
      curtain.setAttribute('aria-hidden','true')
      document.body.append(curtain)
    }
    return curtain
  }
  try{
    if(sessionStorage.getItem('benvora-page-entry')==='1'){
      sessionStorage.removeItem('benvora-page-entry')
      const overlay=layer()
      overlay.animate([{opacity:1},{opacity:0}],{duration:200,easing:'ease-out'}).finished.then(removeCurtain)
    }
  }catch{}
  addEventListener('pageshow',event=>{if(event.persisted)removeCurtain()})
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]')
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||
      link.target||link.hasAttribute('download'))return
    const url=new URL(link.href,location.href)
    if(url.origin!==location.origin||url.pathname===location.pathname||!['http:','https:'].includes(url.protocol))return
    // Navigate immediately; the destination fades in without delaying links.
    try{sessionStorage.setItem('benvora-page-entry','1')}catch{}
  })
}

const motionAllowed=()=>!reduced.matches
const precisePointer=()=>finePointer.matches&&matchMedia('(hover: hover)').matches

// Retarget animations from their current visual position when interrupted.
function moveIndicator(indicator,x,y){
  const current=getComputedStyle(indicator).transform
  indicator.getAnimations().forEach(animation=>animation.cancel())
  const target='translate3d('+x+'px,'+y+'px,0)'
  indicator.style.transform=target
  if(motionAllowed()&&current!=='none'&&current!==target){
    indicator.animate([{transform:current},{transform:target}],{
      duration:220,easing:'cubic-bezier(.2,.75,.2,1)'
    })
  }
}

// Service rows expose their expanded state through the existing aria-pressed control.
const services=document.querySelector('#services')
if(services){
  const marks=new Map()
  for(const button of services.querySelectorAll('li button[data-index]')){
    const mark=document.createElement('span')
    mark.className='expand-mark'
    mark.setAttribute('aria-hidden','true')
    button.append(mark)
    marks.set(button,mark)
  }
  function updateMarks(animate){
    for(const [button,mark] of marks){
      const expanded=button.getAttribute('aria-pressed')==='true'
      const symbol=expanded?'\u2212':'+'
      if(mark.textContent===symbol)continue
      mark.getAnimations().forEach(animation=>animation.cancel())
      mark.textContent=symbol
      if(animate&&motionAllowed()){
        // The new symbol drops into place even when a selection changes mid-animation.
        mark.animate([{opacity:0,transform:'translateY(-7px)'},{opacity:1,transform:'translateY(0)'}],
          {duration:180,easing:'cubic-bezier(.2,.75,.2,1)'})
        const panel=button.nextElementSibling
        panel?.getAnimations().forEach(animation=>animation.cancel())
        if(expanded&&panel)panel.animate([
          {opacity:0,translate:'0 -8px'},{opacity:1,translate:'0 0'}
        ],{duration:240,easing:'ease-out'})
      }
    }
  }
  updateMarks(false)
  new MutationObserver(()=>updateMarks(true)).observe(services,{
    subtree:true,attributes:true,attributeFilter:['aria-pressed']
  })
}

// Magnetic attraction is reserved for hover-capable pointers and compact controls.
const magneticSelector='button, .actions a, .detail, .prompt a, .hero-contact, .paths a, .account a, #services p a, header nav a'
for(const control of document.querySelectorAll(magneticSelector)){
  control.classList.add('motion-control')
  control.addEventListener('pointermove',event=>{
    if(!motionAllowed()||!precisePointer()||event.pointerType==='touch'||control.disabled)return
    // Wide service rows retain their position while still supporting press feedback.
    if(control.hasAttribute('data-index'))return
    const rect=control.getBoundingClientRect()
    const clamp=value=>Math.max(-6,Math.min(6,value))
    control.style.setProperty('--mag-x',clamp((event.clientX-rect.left-rect.width/2)*.12).toFixed(2)+'px')
    control.style.setProperty('--mag-y',clamp((event.clientY-rect.top-rect.height/2)*.16).toFixed(2)+'px')
  })
  function release(){
    control.style.removeProperty('--mag-x')
    control.style.removeProperty('--mag-y')
    control.classList.remove('motion-pressed')
  }
  for(const name of ['pointerleave','pointercancel','blur'])control.addEventListener(name,release)
  control.addEventListener('pointerdown',()=>control.classList.add('motion-pressed'))
  control.addEventListener('pointerup',()=>control.classList.remove('motion-pressed'))
  control.addEventListener('keydown',event=>{
    if(event.key==='Enter'||event.key===' ')control.classList.add('motion-pressed')
  })
  control.addEventListener('keyup',()=>control.classList.remove('motion-pressed'))
}
document.addEventListener('pointerup',()=>{
  document.querySelectorAll('.motion-pressed').forEach(el=>el.classList.remove('motion-pressed'))
})

// Pointer coordinates drive the About page spotlight without changing card geometry.
for(const card of document.querySelectorAll('.about .offerings .paths > div')){
  card.classList.add('spotlight-card')
  card.addEventListener('pointermove',event=>{
    if(!motionAllowed()||!precisePointer()||event.pointerType==='touch')return
    const rect=card.getBoundingClientRect()
    card.style.setProperty('--spot-x',(event.clientX-rect.left)+'px')
    card.style.setProperty('--spot-y',(event.clientY-rect.top)+'px')
    card.classList.add('spotlight-active')
  })
  card.addEventListener('pointerleave',()=>card.classList.remove('spotlight-active'))
}

// FLIP animates existing keyed entries when their order changes. Capture before
// cancelling so a second sort can continue from the in-flight visual position.
function animateReorder(container,mutate){
  const entries=()=>[...container.querySelectorAll(':scope > .entry[href]')]
  const before=entries()
  const positions=new Map(before.map(el=>[el.getAttribute('href'),el.getBoundingClientRect()]))
  const order=before.map(el=>el.getAttribute('href')).join('|')
  before.forEach(el=>el.getAnimations().forEach(animation=>animation.cancel()))
  mutate()
  const after=entries()
  if(!motionAllowed()||order===after.map(el=>el.getAttribute('href')).join('|'))return
  for(const el of after){
    const old=positions.get(el.getAttribute('href'))
    if(!old)continue
    const next=el.getBoundingClientRect(),dx=old.left-next.left,dy=old.top-next.top
    if(Math.abs(dx)+Math.abs(dy)<1)continue
    el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{
      duration:320,easing:'cubic-bezier(.2,.75,.2,1)'
    })
  }
}
window.BenvoraMotion={animateReorder}

// Finish or cancel running motion immediately when the user changes preference.
reduced.addEventListener('change',()=>{
  if(!reduced.matches)return
  document.getAnimations().forEach(animation=>animation.cancel())
  document.querySelectorAll('.motion-pressed,.spotlight-active').forEach(el=>
    el.classList.remove('motion-pressed','spotlight-active'))
})

/* Edge feedback supplements the browser's native touch overscroll. */
if(matchMedia('(pointer: coarse) and (max-width: 800px)').matches){
  const edge=document.createElement('div')
  edge.className='elastic-edge'
  edge.setAttribute('aria-hidden','true')
  document.body.append(edge)
  let start=null,releaseAnimation
  function reset(){
    start=null
    if(reduced.matches){edge.style.transform='scaleY(0)';return}
    const current=getComputedStyle(edge).transform
    releaseAnimation?.cancel()
    edge.style.transform='scaleY(0)'
    releaseAnimation=edge.animate([
      {transform:current==='none'?'scaleY(0)':current},
      {transform:'scaleY(.14)',offset:.7},
      {transform:'scaleY(0)'}
    ],{duration:380,easing:'cubic-bezier(.2,.8,.25,1)'})
  }
  addEventListener('touchstart',event=>{
    if(event.touches.length!==1||reduced.matches||event.target.closest('input,textarea,select,dialog'))return
    start={y:event.touches[0].clientY,top:scrollY}
  },{passive:true})
  addEventListener('touchmove',event=>{
    if(!start||event.touches.length!==1||reduced.matches)return
    const dy=event.touches[0].clientY-start.y
    const max=document.documentElement.scrollHeight-innerHeight
    const atTop=start.top<=1&&scrollY<=1&&dy>0
    const atBottom=start.top>=max-1&&scrollY>=max-1&&dy<0
    releaseAnimation?.cancel()
    if(!atTop&&!atBottom){edge.style.transform='scaleY(0)';return}
    edge.classList.toggle('at-bottom',atBottom)
    edge.style.transform='scaleY('+Math.min(.85,Math.abs(dy)/190)+')'
  },{passive:true})
  addEventListener('touchend',reset,{passive:true})
  addEventListener('touchcancel',reset,{passive:true})
}

// A small 3D tilt adds depth to content images without changing their layout.
for(const image of document.querySelectorAll('main img')){
  image.classList.add('floating-image')
  image.addEventListener('pointermove',event=>{
    if(!motionAllowed()||!precisePointer()||event.pointerType==='touch')return
    const box=image.getBoundingClientRect()
    if(!box.width||!box.height)return
    const x=(event.clientX-box.left)/box.width-.5
    const y=(event.clientY-box.top)/box.height-.5
    image.style.setProperty('--image-axis-x',String(-y))
    image.style.setProperty('--image-axis-y',String(x))
    image.classList.add('image-floating')
  })
  function settleImage(){
    image.classList.remove('image-floating')
    image.style.removeProperty('--image-axis-x')
    image.style.removeProperty('--image-axis-y')
  }
  image.addEventListener('pointerleave',settleImage)
  reduced.addEventListener('change',settleImage)
}

// Tilt the existing About cards gently toward the pointer.
for(const card of document.querySelectorAll('.about .offerings .paths > div')){
  card.addEventListener('pointermove',event=>{
    if(!motionAllowed()||!precisePointer()||event.pointerType==='touch')return
    const box=card.getBoundingClientRect()
    const x=(event.clientX-box.left)/box.width-.5
    const y=(event.clientY-box.top)/box.height-.5
    card.style.setProperty('--tilt-x',(-y*6)+'deg')
    card.style.setProperty('--tilt-y',(x*6)+'deg')
    card.classList.add('floating-card')
  })
  function settle(){
    card.classList.remove('floating-card')
    card.style.removeProperty('--tilt-x')
    card.style.removeProperty('--tilt-y')
  }
  card.addEventListener('pointerleave',settle)
  reduced.addEventListener('change',settle)
}
