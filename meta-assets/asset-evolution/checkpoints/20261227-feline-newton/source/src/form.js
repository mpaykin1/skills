import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const compact=matchMedia('(pointer:coarse)').matches&&Math.min(innerWidth,innerHeight)<900
export const pi = Math.PI, tau = pi*2, sin=Math.sin, cos=Math.cos
export const clamp = (x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const mix = (a,b,t)=>a+(b-a)*t
export const smooth = (a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const vec = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export function random(seed=2412) {
  return (a=0,b=1)=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return mix(a,b,seed/4294967296)
  }
}
export const rng = random()
export function at(parent,obj,x=0,y=0,z=0) {
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
export const group=(p,...v)=>at(p,new T.Group(),...v)
export const mat=(color,roughness=.65,metalness=0,more={})=>new T.MeshStandardMaterial({color,roughness,metalness,...more})
export const basic=(color,power=1,options={})=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),...options})
export function mesh(p,g,m,...v) {
  const o=at(p,new T.Mesh(g,m),...v)
  o.receiveShadow=!m.isMeshBasicMaterial
  o.castShadow=!m.transparent && o.receiveShadow
  return o
}
const sphere = new T.SphereGeometry(1,28,20), lowBall = new T.SphereGeometry(1,12,8), cube=new T.BoxGeometry(), quad=new T.PlaneGeometry()
export function ball(p,m,x,y,z,a,b=a,c=a,geo=sphere){
  const o=mesh(p,geo,m,x,y,z)
  o.scale.set(a,b,c)
  return o
}
export const bead=(p,m,x,y,z,a,b=a,c=a)=>ball(p,m,x,y,z,a,b,c,lowBall)
export function box(p,m,x,y,z,w,h,d,r=0,n=2){
  if(r) return mesh(p,new RoundedBoxGeometry(w,h,d,n,r),m,x,y,z)
  const o=mesh(p,cube,m,x,y,z)
  o.scale.set(w,h,d)
  return o
}
export function plane(p,m,x,y,z,w,h){
  const o=mesh(p,quad,m,x,y,z)
  o.scale.set(w,h,1)
  o.castShadow=false
  return o
}
export const floor=(...v)=>{const o=plane(...v);o.rotation.x=-pi/2;return o}
export const cyl=(p,m,x,y,z,a,b,h,n=32,open=false)=>mesh(p,new T.CylinderGeometry(a,b,h,n,1,open),m,x,y,z)
export function ring(p,m,x,y,z,r,d,n=56,b=8) {
  return mesh(p,new T.TorusGeometry(r,d,b,n),m,x,y,z)
}
export function lathe(p,m,x,y,z,profile,n=36) {
  return mesh(p,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),m,x,y,z)
}
export const pts=vs=>vs.map(v=>v.isVector3?v:vec(...v))
export const curve=(vs,closed=false)=>new T.CatmullRomCurve3(pts(vs),closed)
export function tube(p,m,vs,r=.01,n=24,b=6,closed=false) {
  return mesh(p,new T.TubeGeometry(curve(vs,closed),n,r,b,closed),m)
}
export function patch(p,m,fn,u=32,v=24){
  return mesh(p,new ParametricGeometry(fn,u,v),m)
}
export function ribbon(p,m,vs,w,axis=[0,0,1],twist=0,n=36) {
  const path=curve(vs),tangent=vec(),across=vec(),normal=vec(...axis)
  return patch(p,m,(u,v,o)=>{
    path.getTangent(u,tangent)
    across.copy(normal).addScaledVector(tangent,-normal.dot(tangent)).normalize().applyAxisAngle(tangent,twist*(u-.5))
    path.getPoint(u,o).addScaledVector(across,(v-.5)*w).addScaledVector(tangent.cross(across),sin(v*pi)*w*.09)
  },n,6)
}
export function rod(p,m,start,end,r,r2=r,n=10){
  const a=vec(...start),b=vec(...end),mid=a.clone().lerp(b,.5)
  const o=cyl(p,m,...mid.toArray(),r2,r,a.distanceTo(b),n)
  o.quaternion.setFromUnitVectors(vec(0,1,0),b.sub(a).normalize())
  return o
}
export function batch(root) {
  const groups=new Map()
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.isShaderMaterial||o.userData.dynamic)return
    const key=o.material.uuid+o.castShadow+o.receiveShadow
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(o)
  })
  for(const obs of groups.values()){
    if(obs.length<2)continue
    const geometries=obs.map(o=>{
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
      g.applyMatrix4(inverse.clone().multiply(o.matrixWorld))
      o.removeFromParent()
      return g
    })
    const g=mergeGeometries(geometries)
    const b=mesh(root,g,obs[0].material)
    b.receiveShadow=obs[0].receiveShadow
    b.castShadow=obs[0].castShadow
  }
  for(const c of [...root.children])if(c.isGroup&&!c.children.length)c.removeFromParent()
}
export function paint(w,h,draw,srgb=true) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const t=new T.CanvasTexture(canvas)
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
export function repeat(t,x=1,y=1){
  const m=t.clone()
  m.wrapS=m.wrapT=T.RepeatWrapping
  m.repeat.set(x,y)
  m.needsUpdate=true
  return m
}
export const glowTexture=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of [[0,1],[.09,.72],[.24,.301],[.46,.104],[.72,.026],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function halo(p,color,x,y,z,w,h=w,intensity=.4){
  const m=new T.SpriteMaterial({map:glowTexture,color,opacity:intensity,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  const o=at(p,new T.Sprite(m),x,y,z)
  o.scale.set(w,h,1)
  return o
}
const shadeMap=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of [[0,1],[.42,.84],[.72,.36],[1,0]])g.addColorStop(x,'rgba(0,0,0,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function shadow(p,x,y,z,w,h,opacity=.7,vertical=false) {
  const m=basic(0x140b17,1,{map:shadeMap,transparent:true,opacity,depthWrite:false})
  return (vertical?plane:floor)(p,m,x,y,z,w,h)
}
export const lamp=(p,color,power,distance,x,y,z,decay=2)=>at(p,new T.PointLight(color,power,distance,decay),x,y,z)
export function starPath(n,outer,inner,offset=pi/2) {
  const shape=new T.Shape()
  for(let i=0;i<2*n;i++){
    const a=offset+i*pi/n,r=i%2?inner:outer
    if(!i)shape.moveTo(cos(a)*r,sin(a)*r)
    else shape.lineTo(cos(a)*r,sin(a)*r)
  }
  shape.closePath()
  return shape
}
