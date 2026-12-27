import * as T from 'three'
import {compact,pi,tau,sin,cos,mix,clamp,vec,at,group,mesh,mat,cyl,lathe,rod,ring,bead,patch,paint,ribbon,shadow,halo,curve,random,basic,batch} from './form.js'
import {satin,bow} from './decor.js'

export const ROOT_X=-1.47
export const ROOT_Z=.77
export const TOP=4.168
export const TIERS=6
const socket=.23
const rise=(TOP-socket)/TIERS
const rand=random(97531)
const hero=[
  [2.41,1.162,2.16,1.293],
  [2.94,.945,2.72,.72],
  [1.916,1.49,1.61,.91],
  [1.86,-1.136,1.556,1.21],
  [2.711,.345,2.48,1.256],
  [3.451,.581,3.319,.50],
  [1.372,-.45,1.172,1.757],
  [1.341,.823,1.173,1.631],
  [2.409,-.697,2.216,1.538]
]
export const TOP_ID=hero.length
const branchDefs=()=>{
  const defs=hero.map(([h,x,y,z])=>[[[0,h,0],[x*.36,h-.093,z*.38],[x*.82,y-.057,z*.78],[x,y,z]],.228])
  defs.push([[[0,3.535,0],[.015,3.724,0],[0,3.99,0],[0,TOP,0]],.084])
  defs.push([[[0,2.76,0],[-.387,2.647,.206],[-.88,2.395,.537],[-1.126,2.51,.695]],.251])
  for(let i=0;i<9;i++){
    const h=.936+i*.355
    const radius=1.77*Math.pow(1-i*.111,.78)
    const n=14-Math.floor(i*.82)
    for(let j=0;j<n;j++){
      const a=(j+i*.447)*tau/n
      const x=sin(a)*radius*rand(.915,1.084),z=cos(a)*radius*rand(.915,1.084)
      const sag=rand(.24,.358)*Math.pow(radius,.57)
      const y=h+rand(-.073,.065)
      defs.push([[[0,h,0],[x*.36,h-sag*.24,z*.36],[x*.73,y-sag*.963,z*.746],[x,y-sag*.826,z]],mix(.154,.376,radius/2)])
    }
  }
  return defs
}

function needleField(p,branches,u,beacons,tiers) {
  const shape=new T.BufferGeometry()
  const blade=compact?[-1.147,0,0,1.147,0,0,0,1,.61]:[-.68,0,0,.68,0,0,-.96,.43,.219,.9,.42,.219,0,1,.61]
  shape.setAttribute('position',new T.Float32BufferAttribute(blade,3))
  shape.setIndex(compact?[0,2,1]:[0,2,1,1,2,3,2,4,3])
  const data=[],colors=[],bones=[]
  const bark=[],spans=[],normals=[],uvs=[]
  const tmp=new T.Object3D(),col=new T.Color(),up=vec(0,1,0),v=vec(),m=new T.Matrix4()
  function twig(a,b,r,branch,ta,tb){
    const dir=vec().subVectors(b,a).normalize()
    const radial=vec(0,0,1).cross(dir).normalize()
    const sides=compact?3:5
    for(let i=0;i<sides;i++){
      const j=radial.clone().applyAxisAngle(dir,tau/sides)
      for(const [x,s,v] of [[a,radial,ta],[a,j,ta],[b,j,tb],[a,radial,ta],[b,j,tb],[b,radial,tb]]){
        bark.push(x.x+s.x*r,x.y+s.y*r,x.z+s.z*r)
        spans.push(branch,v*v);normals.push(s.x,s.y,s.z);uvs.push(v,i/sides)
      }
      radial.copy(j)
    }
  }
  function quills(a,b,r,id,s1,s2,count,shade) {
    const dir=vec().subVectors(b,a).normalize()
    const axis=vec().crossVectors(dir,Math.abs(dir.y)>.94?vec(1,0,0):up).normalize()
    const base=vec(),needle=vec(),side=vec(),orth=vec()
    for(let k=0;k<count;k++){
      const t=(k+rand(.03,.97))/count
      base.lerpVectors(a,b,t)
      side.copy(axis).applyAxisAngle(dir,k*2.399963+rand(-.37,.37))
      needle.copy(dir).multiplyScalar(rand(.34,.99)+t*t*.737).addScaledVector(side,rand(.621,1.04))
      needle.y+=.179
      needle.normalize()
      const len=r*rand(.91,1.54)*(1-.32*t*t)
      orth.crossVectors(needle,side).normalize().applyAxisAngle(needle,rand(-.83,.83))
      v.crossVectors(orth,needle)
      m.makeBasis(orth,needle,v)
      tmp.quaternion.setFromRotationMatrix(m)
      tmp.position.copy(base)
      tmp.scale.set(rand(.0041,.0084)*(.46+9*r),len,len*rand(.12,.166))
      tmp.updateMatrix()
      col.setHSL(rand(.344,.458),rand(.41,.761),rand(.137,.306)*shade,T.SRGBColorSpace)
      if(compact&&branches[id].base.z<-.16&&k%3===0)continue
      data.push(...tmp.matrix.elements)
      colors.push(col.r,col.g,col.b)
      bones.push(id,mix(s1,s2,t)**2)
    }
  }
  branches.forEach(({path,width,id})=>{
    const near=id<hero.length
    const n=near?14:10,step=near?12:8
    for(let i=0;i<step;i++){
      const a=path.getPoint(i/step),b=path.getPoint((i+1)/step)
      twig(a,b,mix(.024,.005,i/step),id,i/step,(i+1)/step)
      quills(a,b,.079,id,i/step,(i+1)/step,near?21:10,.85)
    }
    for(let k=0;k<n;k++){
      const s=.097+.895*(k+rand(-.26,.08))/n
      const a=path.getPoint(s),direction=path.getTangent(s)
      const normal=vec().crossVectors(direction,Math.abs(direction.y)>.944?vec(0,0,1):up).normalize()
      for(const sign of [-1,1]){
        const side=normal.clone().applyAxisAngle(direction,rand(-.647,.565)).multiplyScalar(sign)
        const L=width*rand(.74,1.38)*(.51+.57*sin(pi*s))*(1-s*s*.46)
        const b=a.clone().addScaledVector(side,L*.726).addScaledVector(direction,L*.628)
        b.y+=rand(-.148,.09)*L
        const c=b.clone().addScaledVector(side,L*.274).addScaledVector(direction,L*.593)
        c.y+=L*rand(.036,.44)
        const mid=Math.min(1,s+.084),end=Math.min(1,s+.132)
        twig(a,b,.005,id,s,mid)
        twig(b,c,.0031,id,mid,end)
        quills(a,b,.074,id,s,mid,near?22:14,.84)
        quills(b,c,.079,id,mid,end,near?19:12,1.02)
        const offshoots=near?3:2
        for(let l=0;l<offshoots;l++){
          const r=.27+l/offshoots*.65
          const d=a.clone().lerp(b,r)
          const e=d.clone().addScaledVector(side,L*.455).addScaledVector(direction,L*(l%2?-.132:.676))
          e.y+=L*rand(.091,.437)
          quills(d,e,.063,id,mix(s,mid,r),end,near?13:9,1.012)
        }
      }
    }
  })
  const uniforms={time:u.time,flex:{value:branches.map(b=>b.flex)},spots:{value:beacons},tier:{value:tiers.map(s=>s.matrix)}}
  const prefix=`
    uniform vec4 flex[${branches.length}];
    uniform mat4 tier[${TIERS}];
    uniform float time;
    attribute vec2 spine;
    vec3 bend(vec3 p){
      vec4 b=flex[int(spine.x)];
      vec3 sway=vec3(sin(time*1.4+p.x*4.+p.y),cos(p.z*4.-time),.0)*.004;
      return (tier[int(b.w)]*vec4(p+(b.xyz+sway)*spine.y,1.)).xyz;
    }`
  const shader=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:prefix+`
      uniform vec3 spots[${beacons.length}];
      varying vec3 hue;
      varying vec2 bladeUV;
      void main(){
        vec3 local=bend((instanceMatrix*vec4(position,1.)).xyz);
        vec4 world=modelMatrix*vec4(local,1.);
        mat3 rotation=mat3(modelMatrix)*mat3(tier[int(flex[int(spine.x)].w)]);
        vec3 blade=normalize(rotation*instanceMatrix[1].xyz);
        vec3 eye=normalize(cameraPosition-world.xyz);
        float tip=smoothstep(.04,1.,position.y);
        float edge=pow(clamp(1.-abs(dot(eye,blade)),0.,1.),1.9);
        float moon=.56+dot(blade,normalize(vec3(.4,.96,-.41)))*.46;
        float exposure=clamp(.11+length(local.xz)*.74+.13*local.y,0.,1.42);
        hue=instanceColor*(vec3(.155,.268,.252)+vec3(.234,.572,.813)*(moon*.82+edge*.49)*exposure)*(.43+.83*tip);
        hue+=vec3(.004,.012,.017)*tip*edge;
        float warm=.0;
        for(int i=0;i<${beacons.length};i++){
          vec3 delta=spots[i]-world.xyz;
          float d2=dot(delta,delta);
          warm+=max(0.,.005386/(.008+d2)-.018);
        }
        hue+=vec3(1.,.594,.137)*warm*(.069+.878*tip)*(.385+edge*.769);
        float ice=max(0.,dot(blade,normalize(vec3(.4,.22,-.91))))*edge;
        hue+=vec3(.018,.075,.137)*tip*ice;
        vec3 side=normalize(rotation*instanceMatrix[0].xyz);
        vec3 normal=normalize(cross(blade,side));
        float glint=pow(abs(dot(normal,normalize(eye+vec3(-.69,.55,.19)))),17.);
        hue+=glint*tip*vec3(.117,.125,.08);
        bladeUV=position.xy;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 hue; varying vec2 bladeUV;
      void main(){
        float rib=1.-smoothstep(.0,.21,abs(bladeUV.x));
        float light=gl_FrontFacing?1.:.743;
        gl_FragColor=vec4(hue*(light+.143*rib+.157*bladeUV.x)+vec3(.004,.007,.003)*bladeUV.y,1.);
      }`
  })
  shape.setAttribute('spine',new T.InstancedBufferAttribute(new Float32Array(bones),2))
  const needles=at(p,new T.InstancedMesh(shape,shader,data.length/16))
  needles.instanceMatrix.array.set(data)
  needles.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3)
  needles.frustumCulled=false
  const woodGeo=new T.BufferGeometry()
  for(const [name,v,len] of [['position',bark,3],['normal',normals,3],['uv',uvs,2],['spine',spans,2]])woodGeo.setAttribute(name,new T.Float32BufferAttribute(v,len))
  const stems=mat(0x48251b)
  stems.onBeforeCompile=s=>{
    s.vertexShader=prefix+'\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=bend(position);')
    Object.assign(s.uniforms,uniforms)
  }
  mesh(p,woodGeo,stems).castShadow=false
  return needles
}

function trimming(root,tiers,F){
  const brocade=paint(64,256,(c,w,h)=>{
    const dye=c.createLinearGradient(0,0,0,h)
    for(const [x,color] of [[0,'#631221'],[.11,'#aa0f26'],[.32,'#de2731'],[.73,'#921125'],[1,'#750520']])dye.addColorStop(x,color)
    c.fillStyle=dye;c.fillRect(0,0,w,h)
    for(let i=0;i<256;i+=4){
      c.fillStyle='#ff997112';c.fillRect(0,i,w,1.5)
    }
    for(const sign of [-1,1]){
      const y=128+sign*104
      c.fillStyle='#fab448';c.fillRect(0,y-3,w,7)
      c.fillStyle='#ffedab';c.fillRect(0,y-1,w,2)
      c.fillStyle='#ffbf5d';c.fillRect(0,y-sign*11,w,2)
    }
  })
  const fabric=satin(0xffffff)
  fabric.map=brocade
  fabric.emissive.set(0x711021)
  fabric.emissiveIntensity=.093
  fabric.roughness=.384
  fabric.sheenColor.set(0xff724e)
  const transform={value:tiers.map(s=>s.matrix)}
  fabric.onBeforeCompile=shader=>{
    shader.uniforms.frames=transform
    shader.vertexShader=`
      uniform mat4 frames[${TIERS}];
      mat4 trunkFrame(float h){
        float f=clamp((h-.23)/.65633-.11,0.,4.999);
        int i=int(f);
        return frames[i]+(frames[i+1]-frames[i])*fract(f);
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      objectNormal=mat3(trunkFrame(position.y))*objectNormal;
    `).replace('#include <begin_vertex>','vec3 transformed=(trunkFrame(position.y)*vec4(position,1.)).xyz;')
  }
  const braid=patch(root,fabric,(u,v,o)=>{
    const a=19.47*u-2.71
    const h=3.672-u*2.821+.139*cos(a*2.79-.691)+.032*sin(5*a)
    const r=.337+(3.63-h)*.543+.037*sin(a*2.4)+.047*cos(a*2.06)-.049*sin(a)**2
    const shift=v-.5,tilt=.423*sin(4.01*a)+.192*sin(7*a)
    const x=r+.011*sin(2*pi*v)+.109*shift*tilt
    o.set(x*sin(a),h+shift*(.093+u*.039),x*cos(a))
  },429,6)
  braid.frustumCulled=false;braid.castShadow=false
  const velvet=satin(0xe3142d)
  velvet.emissive.set(0xa8061c);velvet.emissiveIntensity=.317
  const knot=group(root)
  bow(knot,velvet,0,0,0,1.034).rotation.x=.941
  for(const d of [-1,1]){
    ribbon(knot,velvet,[[0,.039,0],[d*.091,-.068,.059],[d*.11,-.21,.084],[d*.196,-.342,.221],[d*.249,-.492,.28]],.116,[1,0,0],.67*d)
  }
  bead(knot,F.gold,0,.041,.134,.045)
  batch(knot)
  knot.traverse(o=>{o.castShadow=false})
  return ()=>{
    knot.position.set(-.041,3.727,.433).applyMatrix4(tiers[5].matrix)
    knot.rotation.copy(tiers[5].rotation)
  }
}

function star(g,F){
  const k=group(g,0,TOP,0)
  const hot=basic(0xffce6b,2.47)
  const foil=mat(0xffd26d,.293,.51,{emissive:0xffb03a,emissiveIntensity:.322,side:T.DoubleSide,flatShading:true})
  const vertices=[]
  for(let i=0;i<10;i++){
    const point=j=>{
      const a=pi*.5+pi*j/5,r=j%2?.146:.343
      return [cos(a)*r,sin(a)*r,0]
    }
    vertices.push(...point(i),...point(i+1),0,0,.134,...point(i+1),...point(i),0,0,-.134)
    rod(k,hot,point(i),point(i+1),.009,.009,6)
    if(i%2===0)rod(k,F.gold,[0,0,.135],point(i),.006,.003,6)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals();mesh(k,geo,foil)
  cyl(k,F.gold,0,-.248,0,.048,.077,.241,14)
  bead(k,hot,0,0,.14,.024)
  halo(k,0xffbc41,0,0,.149,2.08,2.08,.586)
  halo(k,0xffdb71,0,0,-.129,2.29,2.29,.552)
  batch(k)
  return k
}

export function spruce(scene,F,u,beacons){
  const root=group(scene,ROOT_X,0,ROOT_Z)
  const foot=group(scene,ROOT_X,0,ROOT_Z)
  const stand=mat(0x961629,.3,.38)
  const brass=mat(0xcf8b39,.29,.71)
  const plinth=group(foot)
  lathe(plinth,stand,0,0,0,[[.75,.143],[.81,.161],[.824,.218],[.77,.269],[.51,.287],[.48,.318],[0,.318]],52)
  for(const height of [.175,.24])ring(plinth,brass,0,height,0,.81,.018).rotation.x=pi*.5
  for(const side of [-1,1])for(const front of [-1,1]){
    const x=side*.525,z=front*.413
    cyl(plinth,F.iron,x,.124,z,.103,.103,.074,28).rotation.x=pi*.5
    cyl(plinth,brass,x,.124,z,.076,.076,.093,28).rotation.x=pi*.5
    bead(plinth,F.gold,x,.124,z+front*.05,.03)
  }
  for(let i=0;i<36;i++)bead(plinth,F.gold,.818*sin(i*tau/36),.209,.818*cos(i*tau/36),.013)
  batch(plinth)
  lathe(foot,stand,0,.058,0,[[.555,.034],[.601,.091],[.607,.158],[.425,.166],[.231,.361],[.227,.393],[.263,.421],[.135,.478],[0,.478]])
  for(const [r,h] of [[.596,.145],[.239,.431]])cyl(foot,F.gold,0,h+.058,0,r+.011,r,.035)
  shadow(foot,0,.03,0,4.19,3.69,.86)
  shadow(foot,0,.035,0,2.7,2.16,.94)
  foot.traverse(o=>{o.castShadow=false})
  const tiers=Array.from({length:TIERS},(_,i)=>({
    base:socket+i*rise,matrix:new T.Matrix4(),rotation:new T.Euler(0,0,0,'ZXY'),
    tilt:0,omega:0,twist:0,spin:0,pitch:0,rate:0
  }))
  const trunk=new T.CylinderGeometry(.024,.141,rise*TIERS,12,TIERS,true)
  const bark=mesh(root,trunk,F.wood(0x805242,true))
  bark.castShadow=false
  const rest=trunk.attributes.position.clone()
  const defs=branchDefs()
  const branches=defs.map(([path,width],id)=>{
    const segment=id===TOP_ID?TIERS-1:clamp(Math.floor((path[0][1]-socket)/rise),0,TIERS-1)
    return {id,path:curve(path),base:vec(...path.at(-1)),width,segment,flex:new T.Vector4(0,0,0,segment),
      bend:vec(),velocity:vec(),tip:vec(),world:vec(),load:0}
  })
  const needles=needleField(root,branches,u,beacons,tiers)
  const topper=star(root,F)
  const dress=trimming(root,tiers,F)
  const pivot=vec(),v=vec()
  function pose(){
    pivot.set(0,socket,0)
    for(const s of tiers){
      const m=s.matrix.makeRotationFromEuler(s.rotation.set(s.pitch,s.twist,-s.tilt))
      v.set(0,s.base,0).applyMatrix4(m)
      m.setPosition(v.subVectors(pivot,v))
      pivot.set(0,s.base+rise,0).applyMatrix4(m)
    }
    const position=trunk.attributes.position
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(rest,i)
      v.y+=socket+rise*TIERS*.5
      const level=clamp(Math.round((v.y-socket)/rise),0,TIERS-1)
      v.applyMatrix4(tiers[level].matrix)
      position.setXYZ(i,v.x,v.y,v.z)
    }
    position.needsUpdate=true
    for(const b of branches){
      b.flex.set(b.bend.x,b.bend.y,b.bend.z,b.segment)
      b.tip.copy(b.base).add(b.bend).applyMatrix4(tiers[b.segment].matrix)
      b.world.copy(b.tip).add(root.position)
    }
    dress()
    topper.position.copy(branches[TOP_ID].tip)
    topper.rotation.copy(tiers.at(-1).rotation)
  }
  pose()
  return {root,foot,branches,topper,needles,tiers,pose}
}
