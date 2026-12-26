'use strict'
// This deferred script is shared by the live pages and offline previews.
document.querySelector('[data-year]').textContent=new Date().getFullYear()
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
// Keep normal browser scrolling. A short wheel notch can otherwise snap back
// to the same section when the next scene is more than a viewport away.
const markers=[...document.querySelectorAll('.stops i,.after>section,.page>section,.site-footer')]
function snapPoints(){
  const max=document.documentElement.scrollHeight-innerHeight
  const points=[]
  for(const el of markers){
    if(!el.getClientRects().length)continue
    const box=el.getBoundingClientRect(), css=getComputedStyle(el)
    const top=box.top+scrollY-parseFloat(css.scrollMarginTop)
    const bottom=box.bottom+scrollY-innerHeight
    const pos=css.scrollSnapAlign==='center'?(top+bottom)/2:css.scrollSnapAlign==='end'?bottom:top
    // Tall chapters need overlapping reading positions so no paragraph is skipped.
    const stops=[pos]
    if(bottom>top){
      const count=Math.ceil((bottom-top)/(innerHeight*.78))
      stops.length=0
      for(let i=0;i<=count;i++)stops.push(top+(bottom-top)*i/count)
    }
    for(const value of stops){
      const stop=Math.max(0,Math.min(max,Math.round(value)))
      if(!points.length||stop-points.at(-1)>innerHeight*.14)points.push(stop)
      else if(stop===max)points[points.length-1]=max
    }
  }
  return points
}
let pending,from=null
function cancelStep(){
  clearTimeout(pending)
  from=null
}
function advance(direction){
  if(from===null)from=scrollY
  clearTimeout(pending)
  pending=setTimeout(()=>{
    const points=snapPoints()
    const target=direction>0?points.find(n=>n>from+3):points.findLast(n=>n<from-3)
    from=null
    if(target===undefined)return
    if((scrollY-target)*direction>=-1)return
    scrollTo({top:target,behavior:reduce.matches?'instant':'smooth'})
  },95)
}
addEventListener('wheel',e=>{
  if(e.target.closest('textarea,select'))return
  if(!e.ctrlKey&&!e.shiftKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX))advance(Math.sign(e.deltaY))
},{passive:true})
addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select'))return
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(['ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key))advance(e.key.endsWith('Up')?-1:1)
  else cancelStep()
})
for(const event of ['pointerdown','resize','hashchange'])addEventListener(event,cancelStep)

// Slow finger drags sometimes end before the browser's snap threshold.
let swipe
addEventListener('touchstart',e=>{
  swipe=!e.target.closest('textarea,select')&&e.touches.length===1 ? {y:e.touches[0].clientY,x:e.touches[0].clientX,top:scrollY} : null
},{passive:true})
addEventListener('touchend',e=>{
  if(!swipe)return
  const dy=swipe.y-e.changedTouches[0].clientY
  if(Math.abs(dy)>32&&Math.abs(dy)>Math.abs(swipe.x-e.changedTouches[0].clientX)){
    from=swipe.top
    advance(Math.sign(dy))
  }
  swipe=null
},{passive:true})
addEventListener('touchcancel',()=>{swipe=null},{passive:true})
