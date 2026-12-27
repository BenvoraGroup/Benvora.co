const get = id => document.getElementById(id)
const hero = get('hero'), headline = get('headline'), support = get('support')
const dot = get('dot'), world = get('world')
const services = get('services'), statement = get('statement')
const coda = statement.querySelector('p + p')
const portrait = matchMedia('(max-width: 800px) and (orientation: portrait)')
const mix = (a,b,t) => a+(b-a)*t
const clamp = t => Math.max(0, Math.min(1,t))
function ease(a,b,p) {
  const t = clamp((p-a)/(b-a))
  return t*t*(3-2*t)
}

let dirty = true, start, width, height, mobile
const invalidate = () => { dirty = true }
window.addEventListener('resize',invalidate)
headline.addEventListener('animationend',invalidate)
document.fonts.ready.then(invalidate)
new ResizeObserver(invalidate).observe(headline)

function mark(id) {
  const box = get(id).getBoundingClientRect()
  return {x: box.left + box.width/2, y: box.top - get("scene").getBoundingClientRect().top + box.height/2, size: box.width}
}

function measure() {
  // Always measure in document coordinates, even after a mid-zoom resize.
  headline.style.transform = 'none'
  start = mark('origin')
  // The text may still be settling when the page loads or fonts arrive.
  const intro = get('origin').parentElement
  if (intro) {
    const transform = getComputedStyle(intro).transform
    if (transform !== 'none') start.y -= new DOMMatrixReadOnly(transform).m42
  }

  const box = headline.getBoundingClientRect()
  headline.style.transformOrigin = (start.x-box.left)+'px '+(start.y-box.top+get("scene").getBoundingClientRect().top)+'px'
  width = document.documentElement.clientWidth
  height = matchMedia('(pointer:coarse) and (max-width:1024px)').matches ? get('scene').clientHeight : innerHeight
  mobile = portrait.matches
  dirty = false
}

function layer(node, alpha, interactive = true) {
  node.style.opacity = alpha
  node.style.visibility = alpha > 0 ? 'visible' : 'hidden'
  const inert = !interactive || alpha < .45
  if (node.inert !== inert) node.inert = inert
}

// Use a moving focal point instead of interpolating camera matrices. This keeps
// the subject in frame during rapid changes of destination and scroll direction.
const angles = [.4,.48,.94,-.32,-.46,-.82]
let focus = 0, tx = 0, tz = 0, yaw = 0, tilt = 0
function pose(camera, selected, dt, reduced, lean, explore, x, y, diameter) {
  const i = Math.max(0,selected)
  const angle = i*Math.PI/3
  const k = reduced ? 1 : 1 - Math.exp(-5.6*dt)
  if (selected >= 0) {
    const travel = focus < .0001 ? 1 : k
    tx = mix(tx,6.6*Math.sin(angle),travel)
    tz = mix(tz,6.6*Math.cos(angle),travel)
    yaw = mix(yaw,angles[i],travel)
    // Rear viewpoints look over the elevated aqueduct.
    tilt = mix(tilt,i >= 2 && i <= 4 ? -.042 : .12,travel)
  }
  focus = mix(focus,selected < 0 ? 0 : 1,k)
  const f = focus*explore
  const azimuth = yaw*f + .14*lean*(1-explore)
  const elevation = Math.PI/2 - .0001 - lean*.84 - f*tilt
  const targetY = mix(lean*.24,1.14,f)
  const span = mix(20,8.6,f)
  camera.fov = 34
  // At the overhead keyframe a 20-unit disk projects to exactly diameter pixels.
  const distance = span*height/(2*diameter*Math.tan(camera.fov*Math.PI/360))
  const radius = distance*Math.cos(elevation)
  camera.far=Math.max(600,distance+50)
  camera.updateProjectionMatrix()
  camera.position.set(tx*f+radius*Math.sin(azimuth),targetY+distance*Math.sin(elevation),tz*f+radius*Math.cos(azimuth))
  camera.lookAt(tx*f,targetY,tz*f)
  camera.setViewOffset(width,height,width/2-x,height/2-y,width,height)
  camera.updateMatrixWorld()
}

export function frame(camera,p,dt,selected,reduced,exit=0) {
  if (dirty) measure()
  // Keep the same reading order and controls without travelling through space.
  p *= .64
  if (reduced) p = p < .25 ? 0 : p < .5 ? .44 : .61
  const approach = ease(.008,.30,p)
  const reveal = ease(.105,.30,p)
  const lean = ease(.18,.455,p)
  const explore = ease(.466,.535,p)

  const size = Math.min(width*.92,height*.856)
  const side = mobile ? Math.min(width*.91,height*mix(.65,.404,explore)) : Math.min(width*.546,height*.895)
  const diameter = mix(size,side,lean)
  const x = width*mix(.5,mobile ? .5 : .693,lean)
  const y = height*mix(.5,mobile ? mix(.39,.267,explore) : .502,lean)
  const px = mix(start.x,x,approach)
  const py = mix(start.y,y,approach)
  // The eased power curve reaches the city diameter at zero velocity.
  const d = p < .30 ? mix(start.size,diameter,approach**2.6) : diameter
  const scale = d/Math.max(1,start.size)
  layer(hero,1-ease(.127,.22,p))
  support.style.opacity = 1-ease(.01,.09,p)
  headline.style.transform = p < .225 ?
    'translate('+(px-start.x)+'px,'+(py-start.y)+'px) scale('+scale+')' : 'none'
  dot.style.transform = 'translate('+(px-50)+'px,'+(py-50)+'px) scale('+d/100+')'
  dot.style.opacity = 1-reveal
  // Uncover the mechanism from its central switch out to the coral rim.
  // A crisp opening in the 100px dot follows the same reveal progress.
  const r=50*reveal
  dot.style.clipPath=reveal>0&&reveal<1?
    'path(evenodd, "M0 0H100V100H0Z M50 '+(50-r)+'a'+r+' '+r+' 0 1 0 0 '+(2*r)+'a'+r+' '+r+' 0 1 0 0 '+(-2*r)+'Z")':'none'
  layer(statement,ease(.375,.414,p)*(1-ease(.46,.5,p)))
  if (coda) coda.style.opacity = ease(.418,.439,p)
  layer(services,ease(.493,.524,p)*(1-ease(.02,.23,exit)))
  layer(world,reveal>0 ? 1-ease(.24,.42,exit) : 0)
  if (!camera || !reveal) return

  // Clip the enlarged foreground where it meets the service typography.
  const edge = lean * (mobile ? explore : 1)
  world.style.clipPath=mobile?'inset(0 0 '+(64*edge)+'% 0)':'inset(0 0 0 '+(38*edge)+'%)'
  pose(camera,selected,dt,reduced,lean,explore,px,py,d)
}

