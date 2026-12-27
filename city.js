import * as T from './vendor/three.module.min.js'

const { sin, cos, PI } = Math
const tau = PI * 2
const chalk = 0xEFE6D2, blush = 0xDBB797, clay = 0xBE7856, lilac = 0xE49D77
const shadow = 0x0F3436, coral = 0xFF8A3D, brass = 0xBE7856

export function createCity(scene, renderer, low = false) {
  const size = low ? 1024 : 2048
  const sun = new T.DirectionalLight(0xF7F1E3, 1.72)
  sun.position.set(6, 9, -5)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left:-11, right:11, bottom:-11, top:11, near:.1, far:30 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(size, size)
  sun.shadow.normalBias = .018
  sun.shadow.bias = -.00018
  sun.shadow.radius = 3
  const edge = new T.DirectionalLight(0xEFE6D2, .45)
  edge.position.set(-6, 4, -5)
  scene.add(sun, edge, new T.HemisphereLight(0xF7F1E3, 0x0F3436, 1.51))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true

  // Author in radial local coordinates, then batch repeated parts by their mould.
  const porcelain = new T.MeshStandardMaterial({ roughness:.86 })
  const box = new T.BoxGeometry()
  const drum = new T.CylinderGeometry(1,1,1,low?32:64)
  const pin = new T.CylinderGeometry(1,1,1,12)
  const ball = new T.SphereGeometry(1,low?12:20,low?8:14)
  const tree = new T.OctahedronGeometry(1, 0)
  const model = new T.Group()
  const anim = []
  // Shift the unlit faces toward deep teal without tinting the sunlit oat roofs.
  porcelain.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', [
      'float lightLevel = dot(outgoingLight, vec3(.2126,.7152,.0722)) / max(.001,dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));',
      'outgoingLight = mix(vec3(.00478,.03434,.03689),outgoingLight,smoothstep(.12,.60,lightLevel));',
      '#include <opaque_fragment>'
    ].join('\n'))
  }
  const bays = []
  const moulds = new Map()
  function place(parent,x,y,z,rotation=0){
    const o = new T.Object3D()
    parent.add(o)
    o.position.set(x,y,z)
    o.rotation.y = rotation
    return o
  }
  function part(g,geo,c,x,y,z,w,h,d,angle=0){
    const o = place(g,x,y,z,angle)
    o.scale.set(w,h,d)
    o.geo = geo
    o.tint = c
    return o
  }
  const block = (g,c,x,y,z,w,h,d,a) => part(g,box,c,x,y,z,w,h,d,a)
  const disc = (g,c,x,y,z,r,h) => part(g,r<.25?pin:drum,c,x,y,z,r,h,r)
  const bead = (g,x,y,z,r,c=coral) => part(g,ball,c,x,y,z,r,r,r)
  function radial(g,r,a,y=0){return place(g,r*sin(a),y,r*cos(a),a)}
  function ring(g,c,y,r,w,h,start=0,length=tau){
    const key = ['ring',r,w,h,start,length].join()
    if(!moulds.has(key)){
      const shape = new T.Shape()
      shape.absarc(0,0,r,start,start+length,false)
      shape.absarc(0,0,r-w,start+length,start,true)
      moulds.set(key,new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:low?32:64}))
    }
    const o = part(g,moulds.get(key),c,0,y,0,1,1,1)
    o.rotation.x=-PI/2
    return o
  }
  function arch(g,x,y,z,w,h,d,c=blush,a=0){
    const key = [w,h,d].join()
    if(!moulds.has(key)){
      const s = new T.Shape(), r=w*.377
      s.moveTo(-w/2,0)
      s.lineTo(-r,0)
      s.absarc(0,h-r-w*.12,r,PI,0,true)
      s.lineTo(r,0)
      s.lineTo(w/2,0)
      s.lineTo(w/2,h)
      s.lineTo(-w/2,h)
      s.closePath()
      const geo = new T.ExtrudeGeometry(s,{depth:d,bevelSegments:1,bevelSize:.009,bevelThickness:.009,curveSegments:low?5:9})
      geo.translate(0,0,-d/2)
      moulds.set(key,geo)
    }
    return part(g,moulds.get(key),c,x,y,z,1,1,1,a)
  }
  function steps(g,x,z,width,count,rise,run){
    for(let i=0;i<count;i++){
      const h=rise*(i+1)
      block(g,i%2?chalk:blush,x,h/2,z+i*run,width,h,run+.002)
    }
  }
  function garden(g,x,z,h){
    disc(g,clay,x,.045,z,.23,.09)
    disc(g,shadow,x,.2,z,.043,.33)
    const stem=part(g,tree,lilac,x,.2+h*.46,z,h*.116,h*.54,h*.116,PI/4)
    stem.rotation.y+=x
  }
  // Flat occlusion at contact points remains legible even with low shadow resolution.
  const n=64, rgba=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const r=Math.hypot((i%n-32)/32, (Math.floor(i/n)-32)/32)
    rgba.set([255,255,255,r<.64?255:0],i*4)
  }
  const texture=new T.DataTexture(rgba,n,n)
  texture.magFilter=T.NearestFilter
  texture.needsUpdate=true
  const shadeGeo = new T.PlaneGeometry()
  shadeGeo.rotateX(-PI/2)
  const shadeMat = new T.MeshBasicMaterial({map:texture,transparent:true,opacity:.48,depthWrite:false})
  const shade=(g,x,y,z,w,d)=>part(g,shadeGeo,0x0F3436,x,y+.007,z,w,1,d)
  disc(model,shadow,0,-.55,0,9.79,.19)
  disc(model,coral,0,-.31,0,10,.39)
  disc(model,blush,0,-.084,0,9.94,.168)
  ring(model,chalk,0,9.92,.17,.07)
  ring(model,coral,.07,9.91,.068,.025)
  ring(model,clay,0,4.27,.044,.017)
  ring(model,chalk,0,4.21,.12,.028)

  // A continuous arcade follows the far edge. The galleries have a double cornice.
  for(let j=-9;j<=9;j++){
    const bay=radial(model,9.28,PI+j*.147)
    const h=Math.abs(j)<6?2.45:1.75
    arch(bay,0,0,0,1.37,h,.295)
    block(bay,chalk,0,h+.062,0,1.405,.126,.41)
    block(bay,coral,0,h+.128,0,1.377,.028,.088)
  }
  for(let j=0;j<24;j++){
    const bay=radial(model,3.35,j*tau/24)
    arch(bay,0,0,0,.883,2.13,.28,j%4?blush:chalk)
    const post=radial(model,3.48,(j+.5)*tau/24)
    disc(post,chalk,0,.83,0,.084,1.66)
    disc(post,blush,0,.105,0,.122,.21)
    disc(post,chalk,0,1.64,0,.12,.12)
    shade(post,0,0,0,1.2,1.55)
  }
  ring(model,clay,2.11,3.56,.43,.075)
  ring(model,chalk,2.185,3.64,.59,.131)
  ring(model,blush,2.316,3.58,.425,.148)
  ring(model,chalk,2.464,3.62,.50,.051)
  ring(model,brass,2.515,3.39,.044,.007)
  disc(model,clay,0,.19,0,1.55,.38)
  disc(model,chalk,0,.405,0,1.38,.05)
  ring(model,brass,.431,1.18,.041,.016)
  const lever=place(model,0,.55,0)
  block(lever,blush,0,0,0,.39,.148,2.18)
  for(const z of [-1.09,1.09]){
    disc(lever,chalk,0,0,z,.195,.149)
    disc(lever,coral,0,.077,z,.079,.018)
  }
  disc(lever,chalk,0,.097,0,.36,.19)
  disc(lever,brass,0,.22,0,.16,.065)
  anim.push(t=>{
    const f=t/2.5
    lever.rotation.y=PI/3*(Math.floor(f)+T.MathUtils.smootherstep(f%1,.08,.28))
  })
  // Sweep a slab and two guards along each spine. Paths stay horizontal in cross-section.
  function rail(g,curve,width){
    const samples=low?42:72
    const points=curve.getSpacedPoints(samples)
    const profile=[[-1,-.15],[-1,.085],[-.77,.085],[-.77,0],[-.34,0],[.34,0],[.77,0],[.77,.085],[1,.085],[1,-.15]]
    const pos=[],colors=[]
    for(let i=0;i<samples;i++){
      const ends=[i,i+1].map(k=>{
        const dir=curve.getTangentAt(k/samples)
        const side=new T.Vector3(dir.z,0,-dir.x).normalize()
        return profile.map(([a,b])=>{
          const p=points[k].clone().addScaledVector(side,a*width*.5)
          return [p.x,p.y+b,p.z]
        })
      })
      for(let j=0;j<profile.length;j++){
        const k=(j+1)%profile.length
        const c=new T.Color(j===4?coral:j===1||j===7?chalk:blush)
        pos.push(...ends[0][j],...ends[1][j],...ends[0][k],...ends[0][k],...ends[1][j],...ends[1][k])
        for(let v=0;v<6;v++)colors.push(c.r,c.g,c.b)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const o=part(g,geo,0xffffff,0,0,0,1,1,1)
    o.route=true
    return curve
  }
  const tracks=[]
  for(let i=0;i<6;i++){
    const g=radial(model,0,i*tau/6)
    bays.push(g)
    const s=i%2?-1:1
    const track=rail(g,new T.CatmullRomCurve3([
      [0,.45,.96],[.17*s,.48,2],[0,.51,3.35],[-.29*s,.71,4.54],
      [0,.87,5.93],[0,.87,7.36],[0,.84,8.35]
    ].map(p=>new T.Vector3(...p))),.68)
    tracks.push(track)
    for(let j=0;j<4;j++){
      const p=track.getPointAt(.19+j*.119)
      disc(g,clay,p.x,p.y*.46,p.z,.12,p.y*.92)
    }
    shade(g,0,0,6.65,7,5.6)
    block(g,clay,0,.36,7,4.47,.72,3.18)
    block(g,chalk,0,.753,7,4.59,.074,3.27)
    for(const s of [-1,1]){
      steps(g,1.62*s,4.19,.86,8,.098,.159)
      block(g,blush,2.11*s,.423,4.804,.16,.846,1.35)
      garden(g,2.57*s,6.42,1.3+i*.14)
      garden(g,2.56*s,7.03,.96)
      garden(g,2.19*s,5.04,.83)
    }
    for(let n=0;n<3;n++) {
      const p=track.getPointAt(.506+n*.087)
      block(g,blush,p.x,.312,p.z,.54,.615,.12)
    }
    shade(g,0,.792,7.23,6,2.7)
  }
  // Alternate sunken theatres and narrow aqueducts to stitch the six courts together.
  for(let i=0;i<6;i++){
    const court=radial(model,7.81,(i+.5)*tau/6)
    shade(court,0,0,0,4.4,4.3)
    if(i%2===0){
      for(let j=0;j<4;j++){
        const r=1.48-j*.246
        ring(court,j%2?chalk:blush,.008,r,.25,.49-j*.11,-.51,PI+1.02)
      }
      disc(court,clay,0,.045,0,.48,.09)
      disc(court,chalk,0,.106,0,.39,.061)
      garden(court,0,0,1.35)
      for(const s of [-1,1]){
        arch(court,.96*s,0,.84,.668,1.59,.195,chalk,s*.51)
        garden(court,s*.57,.93,.91)
      }
    }else{
      for(let j=-2;j<=2;j++){
        arch(court,j*.702,0,0,.702,1.35,.36)
        block(court,chalk,j*.702,1.409,0,.703,.129,.45)
        block(court,coral,j*.702,1.48,0,.703,.022,.092)
        if(j!==0)garden(court,j*.49,-.71,1.1+.19*(j+2))
      }
      for(let j=-2;j<=2;j++){
        block(court,chalk,j*.443,.119,.92,.123,.238,1.66)
        if(j!==2)block(court,brass,j*.443+.22,.013,.92,.061,.026,1.65)
      }
    }
  }
  // Gateway: nested lintels with a responding pair of folding leaves.
  const gate=bays[0]
  for(let j=0;j<4;j++){
    const z=5.81+j*.73, w=1.61-j*.29, h=2.1-j*.24
    for(const s of [-1,1]){
      block(gate,blush,s*w,.79+h/2,z,.24,h,.28)
      block(gate,chalk,s*w,.89,z,.33,.2,.39)
      block(gate,brass,s*(w-.125),.79+h/2,z,.022,h,.08)
    }
    block(gate,chalk,0,.79+h,z,w*2+.24,.2,.28)
  }
  for(const s of [-1,1]){
    const hinge=place(gate,s*.56,.8,8.28)
    block(hinge,clay,-s*.245,.46,0,.49,.92,.07)
    anim.push((t,i)=>hinge.rotation.y=s*(.88+.67*sin(t*1.6)+.25*(i===0)))
  }

  // Interface: fluted vertical shutters arranged around a rising signal.
  for(const s of [-1,1])for(let j=0;j<4;j++){
    const g=bays[1], h=1.27+j*.42+s*.39, z=5.88+j*.71
    const blade=place(g,s*(1.44-j*.16),.79,z)
    block(blade,j%2?lilac:blush,0,h/2,0,1.22,h,.36)
    const cap=disc(blade,chalk,0,h,0,.61,.36)
    cap.rotation.x=PI/2
    for(const k of [-1,1])block(blade,chalk,k*.54,h/2,0,.075,h,.425)
    const indicator=bead(blade,0,h,.195,.112,coral)
    anim.push((t,i)=>{
      blade.scale.y=.94+(.055+.045*(i===1))*cos(t*2-j*.86)
      indicator.position.y=h*(.57+.39*sin(t*1.8-j))
    })
  }
  function gear(g,x,y,z,r,dir){
    const o=place(g,x,y,z)
    disc(o,blush,0,0,0,r,.22)
    disc(o,brass,0,.124,0,r*.75,.04)
    disc(o,chalk,0,.157,0,r*.62,.07)
    disc(o,coral,0,.21,0,r*.185,.085)
    for(let j=0;j<16;j++){
      const tooth=radial(o,r,j*tau/16)
      block(tooth,blush,0,0,0,.151,.21,.23)
      if(j%2===0)disc(tooth,clay,0,.196,-r*.55,.075,.016)
    }
    anim.push(t=>o.rotation.y=dir*t*.41+(dir<0?PI/16:0))
  }
  for(const s of [-1,1]){
    const g=bays[2]
    for(const j of [0,1]){
      const z=6.22+j*1.54
      disc(g,clay,1.25*s,1.26,z,.62,.94)
      for(let k=0;k<12;k++){
        const a=k*tau/12
        disc(g,chalk,1.25*s+.62*sin(a),1.26,z+.62*cos(a),.089,.94)
      }
      gear(g,s*1.25,1.84,z,.702,s*(j?1:-1))
    }
    arch(g,s*1.25,.8,8.38,1.82,1.76,.24)
  }
  const ai=bays[3], pivot=place(ai,0,1.06,5.91)
  block(pivot,chalk,0,0,.64,.21,.11,1.38)
  disc(pivot,brass,0,.075,0,.19,.16)
  for(const s of [-1,1]){
    const route=rail(ai,new T.CatmullRomCurve3([
      new T.Vector3(0,.886,5.98),new T.Vector3(s*.7,.9,6.83),
      new T.Vector3(s*1.37,.93,7.56),new T.Vector3(s*1.37,.94,8.55)
    ]),.63)
    const orb=bead(ai,0,0,0,.144)
    anim.push(t=>{
      const f=(t+(s<0?2:0))%4
      // Instanced parts share visibility, so retract the sphere inside the receiver.
      orb.scale.setScalar(Math.max(.0001,.144*Math.min(1,f*7,(2-f)*6)))
      route.getPointAt(Math.min(f*.5,1),orb.position)
      orb.position.y+=.148
    })
  }
  anim.push(t=>pivot.rotation.y=.78*Math.tanh(5*sin(PI*t*.5)))
  for(let k=-1;k<=1;k++){
    arch(ai,k*1.36,.79,7.82,1.37,1.85,.56)
    arch(ai,k*1.36,2.64,7.82,1.37,1.04,.56,chalk)
  }
  block(ai,chalk,0,3.73,7.82,4.23,.16,.74)
  // Assembly terraces are carried on a spine, with a portal at ground level.
  for(let j=0;j<4;j++){
    const tier=place(bays[4],0,.79+j*.683,7.28)
    const n=7-2*j
    for(let k=0;k<n;k++){
      const x=(k-(n-1)*.5)*.53
      arch(tier,x,0,0,.53,.588,2.21-j*.44,j%2?lilac:blush)
    }
    block(tier,chalk,0,.635,0,n*.53+.21,.097,2.34-j*.44)
    anim.push((t,i)=>tier.position.y=.79+j*(.683+(.095+.08*(i===4))*(1+sin(t*1.77))))
  }
  for(const [x,z,r,h] of [[-1.22,6.48,.91,1.57],[1.22,6.45,.82,1.06],[.77,7.9,.94,2.12],[-1.12,8,.59,1.88]]){
    const silo=place(bays[5],x,.79,z)
    disc(silo,shadow,0,h/2,0,r*.72,h)
    for(let j=0;j<22;j++){
      const a=j*tau/22
      disc(silo,blush,r*.91*sin(a),h/2,r*.91*cos(a),r*.072,h)
    }
    for(const y of [.055,h*.5,h])disc(silo,chalk,0,y,0,r,.105)
    const lid=place(silo,0,h+.1,0)
    disc(lid,coral,0,.109,0,r*.68,.22)
    disc(lid,blush,0,.25,0,r*.83,.143)
    disc(lid,chalk,0,.344,0,r*.72,.055)
    anim.push((t,i)=>lid.position.y=h+.06+(.09+.2*(i===5))*(1+cos(t*1.32+x)))
  }

  // Pin queued spheres briefly before they clear the central switching plate.
  tracks.forEach((track,i)=>{
    const g=bays[i]
    for(let j=0;j<3;j++){
      const orb=bead(g,0,0,0,.149)
      const contact=shade(g,0,0,0,.54,.54)
      anim.push(t=>{
        const f=(t/(7.2+i*.35)+j/3+.167*i)%1
        const u=f<.11?0:(f-.11)/.89
        track.getPointAt(i===0?1-u:u,orb.position)
        contact.position.copy(orb.position)
        contact.position.y+=.012
        const r=.149*Math.min(1,f*16,(1-f)*16)
        orb.scale.setScalar(Math.max(.0001,r))
        orb.position.y+=r
      })
    }
  })
  // Keep the static shadow map independent of moving components.
  const routeMat = new T.MeshBasicMaterial({vertexColors:true})
  // Tint only the secondary surfaces, preserving the shared oat trim and route color.
  const walls=[0xE8CFAC,0xC58160,0xEFC5A9,0xB56D50,0xDDA67A,0xDBB797]
  bays.forEach((bay,i)=>bay.traverse(o=>{if(o.tint===blush)o.tint=walls[i]}))
  const batches=new Map()
  model.updateMatrixWorld(true)
  model.traverse(o=>{
    if(!o.geo)return
    if(!batches.has(o.geo))batches.set(o.geo,[])
    batches.get(o.geo).push(o)
  })
  const moving=[]
  const color=new T.Color()
  for(const [geo,items] of batches){
    const mat=geo===shadeGeo?shadeMat:items[0].route?routeMat:porcelain
    const mesh=new T.InstancedMesh(geo,mat,items.length)
    mesh.castShadow=geo!==shadeGeo && geo!==ball
    mesh.receiveShadow=geo!==shadeGeo
    mesh.frustumCulled=false
    items.forEach((o,j)=>{
      mesh.setMatrixAt(j,o.matrixWorld)
      mesh.setColorAt(j,color.set(o.tint))
      o.batch=mesh
      o.index=j
    })
    scene.add(mesh)
    if(!items[0].route && geo!==tree)moving.push([mesh,items])
  }
  const dim=new T.Color(0x0F3436),accent=new T.Color(0xFF8A3D)
  let previous=-2
  return {
    update(t,selected=-1,hover=-1){
      for(const fn of anim)fn(t,selected)
      model.updateMatrixWorld(true)
      for(const [mesh,items] of moving){
        for(let i=0;i<items.length;i++)mesh.setMatrixAt(i,items[i].matrixWorld)
        mesh.instanceMatrix.needsUpdate=true
      }
      const active=selected>=0?selected:hover
      if(previous!==active){
        previous=active
        bays.forEach((g,i)=>g.traverse(o=>{
          if(!o.batch||o.geo===shadeGeo||o.route)return
          color.set(o.tint)
          if(active===i)color.lerp(accent,.42)
          else if(active>=0)color.lerp(dim,.89)
          o.batch.setColorAt(o.index,color)
          o.batch.instanceColor.needsUpdate=true
        }))
      }
    }
  }
}

