import * as T from 'three'
import {frame} from './motion.js'
import {createCity} from './city.js'

const canvas=document.querySelector('#world')
const controls=[...document.querySelectorAll('[data-index]')]
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.1,600)
const low=innerWidth<810 || navigator.hardwareConcurrency<=4
let renderer,city,ratio=Math.min(devicePixelRatio,low?1.2:1.55)
let selected=-1,hover=-1,elapsed=0,last=0,slow=0,dirty=true
const journey=document.querySelector(".journey")
// Use the sticky stage as the shared coordinate system while phone chrome moves.
const mobileStage=matchMedia('(pointer:coarse) and (max-width:1024px)')
const stage=document.getElementById('scene')
let stageHeight=stage.clientHeight
const viewHeight=()=>mobileStage.matches?stageHeight:innerHeight
const extent=()=>Math.max(1,journey.offsetHeight-viewHeight())
const progress=()=>T.MathUtils.clamp(scrollY/extent(),0,1)
let p=progress()
let bufferWidth,bufferHeight,bufferRatio
function resize(){
  stageHeight=stage.clientHeight
  const width=document.documentElement.clientWidth,height=viewHeight()
  // Reassigning canvas dimensions clears WebGL even when the size is unchanged.
  if(!mobileStage.matches||width!==bufferWidth||height!==bufferHeight||ratio!==bufferRatio){
    renderer?.setDrawingBufferSize(width,height,ratio)
    bufferWidth=width
    bufferHeight=height
    bufferRatio=ratio
  }
  dirty=true
}
function fallback(){
  document.body.classList.add('fallback')
  renderer=null
  dirty=true
}
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  resize()
  city=createCity(scene,renderer,low)
}catch(error){
  console.warn(error)
  fallback()
}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback()})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
addEventListener('resize',resize)
document.fonts.ready.then(resize)
reduce.onchange=resize
function choose(index){
  selected=index
  for(const button of controls)button.setAttribute('aria-pressed',String(+button.dataset.index===index))
  dirty=true
}
for(const button of controls){
  button.onclick=()=>choose(selected===+button.dataset.index?-1:+button.dataset.index)
  button.onpointerenter=()=>{hover=+button.dataset.index}
  button.onpointerleave=()=>{hover=-1}
}
// A plane through the buildings lets users select the gaps inside an arcade too.
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-1)
const hit=new T.Vector3(),pointer=new T.Vector2()
function pick(event){
  if(!renderer||p*.64<.515||scrollY>extent()+viewHeight()||event.target.closest('button,a,#services,header'))return -1
  pointer.set(event.clientX/document.documentElement.clientWidth*2-1,1-event.clientY/viewHeight()*2)
  ray.setFromCamera(pointer,camera)
  if(!ray.ray.intersectPlane(plane,hit))return -1
  const radius=Math.hypot(hit.x,hit.z)
  return radius>4&&radius<10?(Math.round(Math.atan2(hit.x,hit.z)*3/Math.PI)+6)%6:-1
}
addEventListener('pointermove',e=>{
  if(!e.target.closest('[data-index]'))hover=pick(e)
  canvas.style.cursor=hover>=0?'pointer':''
})
addEventListener('click',e=>{
  const index=pick(e)
  if(index>=0)choose(index)
})
// Match the camera centre while the city contracts into the next heading’s full stop.
const landing=document.querySelector('#proofDot')
const cursor=document.createElement('i')
cursor.className='handoff'
cursor.setAttribute('aria-hidden','true')
document.body.append(cursor)
let previous=-1
function handoff(quiet){
  const distance=scrollY-extent()
  const u=quiet||distance<=1?0:distance>=viewHeight()-1?1:distance/viewHeight()
  if(previous===u&&(u===0||u===1))return
  previous=u
  const portrait=matchMedia('(max-width:800px) and (orientation:portrait)').matches
  const x=innerWidth*(portrait ? .5:.693),y=viewHeight()*(portrait ? .267:.502)
  const shrink=T.MathUtils.smoothstep(u,0,.47)
  // Offset the departing section so the shrinking city stays clear of navigation.
  const drop=viewHeight()*u*(portrait ? .93:.62)
  canvas.style.transformOrigin=x+'px '+y+'px'
  canvas.style.transform='translateY('+drop+'px) scale('+(1-.96*shrink)+')'
  const active=u>0&&u<1
  cursor.hidden=!active
  landing.style.opacity=active?'0':'1'
  landing.classList.toggle('landed',u===1||quiet)
  if(!active)return
  const rect=landing.getBoundingClientRect()
  const t=T.MathUtils.smoothstep(u,.38,.95)
  const left=T.MathUtils.lerp(x,rect.x+rect.width/2,t)
  const top=T.MathUtils.lerp(y-viewHeight()*u+drop,rect.y+rect.height/2,t)
  cursor.style.transform='translate('+left+'px,'+top+'px) translate(-50%,-50%) scale('+T.MathUtils.lerp(1.7,rect.width/20,t)+')'
  cursor.style.opacity=T.MathUtils.smoothstep(u,.21,.38)
}

let showingServices=false
function tick(now){
  requestAnimationFrame(tick)
  const dt=Math.min(.12,(now-last)/1000)
  last=now
  const goal=progress(),quiet=reduce.matches||!renderer
  handoff(quiet)
  if(!dirty&&goal===p&&(quiet||p<.09||scrollY>extent()+viewHeight()))return
  dirty=false
  p=quiet||Math.abs(goal-p)<.00015?goal:T.MathUtils.lerp(p,goal,1-Math.exp(-dt*(goal>p&&p<.68?3.5:17)))
  // Choose only on entry so an explicit Overview selection stays open.
  const visible=p*.64>=.49
  if(visible!==showingServices){
    showingServices=visible
    choose(visible?0:-1)
  }
  frame(renderer?camera:null,p,dt,selected,quiet,previous)
  if(!renderer||canvas.style.visibility==='hidden')return
  if(!quiet)elapsed+=dt
  city.update(elapsed,selected,hover)
  renderer.render(scene,camera)
  // Lower resolution only after sustained pressure, ignoring startup spikes.
  slow=dt>.038?slow+1:Math.max(0,slow-2)
  if(slow>18&&ratio>.76){
    ratio=Math.max(.75,ratio*.8)
    slow=0
    resize()
  }
}
requestAnimationFrame(tick)

const rails=document.querySelector('#technologies')
const pause=document.querySelector('#pause-stack')
for(const group of rails.querySelectorAll('.group')){
  // Repeat the exact width for a seamless loop without duplicate announcements.
  const copy=group.cloneNode(true)
  copy.setAttribute('aria-hidden','true')
  group.after(copy)
}
function toggleRails(){
  if(reduce.matches)return
  const paused=rails.classList.toggle('paused')
  pause.title=paused?'Resume motion':'Pause motion'
  pause.setAttribute('aria-label',pause.title)
  pause.querySelector('path').setAttribute('d',paused?'M6 3v18l15-9z':'M6 4h4v16H6zm8 0h4v16h-4z')
}
pause.addEventListener('click',toggleRails)
rails.addEventListener('click',toggleRails)

const rope=document.querySelector('.method svg')
const thread=rope.querySelector('path')
const current=thread.cloneNode()
current.classList.add('current')
thread.after(current)
// Backtracking curves make a single tangled strand with a quieter exit.
const loops=[
  [88,47,181,9,204,36],[242,83,79,99,102,43],
  [117,5,280,8,232,64],[201,99,120,14,165,11],
  [210,8,197,88,138,76],[67,61,243,9,262,42],
  [283,81,138,89,145,38],[153,-4,227,30,183,66],
  [123,115,77,5,151,27],[202,42,247,99,257,55],
  [269,1,152,5,169,50],[184,96,301,82,293,39],
  [284,-2,196,48,222,72],[243,98,317,5,335,35],
  [351,68,269,82,280,49],[292,15,350,47,383,47]
]
const knots=[...rope.querySelectorAll('circle')]
knots.forEach(dot=>dot.setAttribute('cy',47))
let ropeVisible=false,ropeFrame
function drawRope(ms){
  const t=ms/1800
  let d='M5 47'
  // Move controls and joins continuously, keeping the outer endpoints fixed.
  loops.forEach((curve,i)=>{
    d+='C'
    for(let j=0;j<6;j+=2){
      const phase=i*2.39+j*.82
      const fixed=i===loops.length-1&&j===4
      const x=curve[j]+(fixed?0:16*Math.sin(t+phase))
      const y=curve[j+1]+(fixed?0:6*Math.cos(t*1.3+phase))
      d+=x.toFixed(1)+' '+y.toFixed(1)+' '
    }
  })
  const pull=12*Math.sin(t)
  d+='C445 47 483 '+(12+pull)+' 448 30 S442 92 510 57 S566 42 608 49 S686 47 762 47 H1095'
  thread.setAttribute('d',d)
  current.setAttribute('d',d)
  if(ropeVisible&&!reduce.matches)ropeFrame=requestAnimationFrame(drawRope)
}
function syncRope(){
  cancelAnimationFrame(ropeFrame)
  drawRope(reduce.matches?0:performance.now())
}
new IntersectionObserver(([entry])=>{
  ropeVisible=entry.isIntersecting
  syncRope()
}).observe(rope)
reduce.addEventListener('change',syncRope)
rope.setAttribute('preserveAspectRatio','none')
