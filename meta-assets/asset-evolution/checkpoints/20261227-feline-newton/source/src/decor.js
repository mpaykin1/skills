import * as T from 'three'
import {cardboard} from './surfaces.js'
import {pi,tau,random,vec,mat,basic,group,mesh,box,plane,cyl,bead,lathe,ribbon,curve,shadow,halo,tube,batch,paint} from './form.js'

const rand=random(7209)
export const satin=(color)=>new T.MeshPhysicalMaterial({
  color,metalness:.28,roughness:.36,sheen:.62,sheenColor:new T.Color(color).lerp(new T.Color(0xffdead),.32),sheenRoughness:.44,side:T.DoubleSide
})

export function bow(p,m,x,y,z,s=1){
  const g=group(p,x,y,z)
  g.scale.setScalar(s)
  for(const d of [-1,1]){
    ribbon(g,m,[[0,0,0],[d*.12,.139,-.04],[d*.28,.165,-.078],[d*.327,.091,-.025],[d*.223,.039,.037],[d*.041,.031,.034]],.117,[.1,0,1],1.26*d)
    ribbon(g,m,[[0,.039,0],[d*.13,.097,.083],[d*.227,.112,.156],[d*.245,.048,.17],[d*.164,.022,.118],[d*.036,.018,.027]],.093,[0,0,1],.75*d)
    ribbon(g,m,[[0,.021,0],[d*.162,.01,-.047],[d*.31,.041,-.137],[d*.425,.023,-.113]],.114,[0,0,1],.2*d)
  }
  box(g,m,0,.057,0,.113,.108,.16,.032,3)
  return g
}

export function wrapped(p,F,x,z,w,h,d,m,r,yaw=0,opens=false){
  const body=group(p,x,.037,z)
  body.rotation.y=yaw
  const paper=opens?cardboard():null
  const seam=mat(0x653317,.67)
  const band=w*.129,t=.033
  shadow(body,0,-.013,0,w*1.65,d*1.6,.89)
  if(opens){
    const inside=paper.inside
    box(body,inside,0,.04,0,w,.08,d,.019)
    box(body,seam,0,.085,0,w-.06,.017,d-.06)
    for(const a of [-1,1]){
      box(body,inside,0,h/2,a*(d-t)/2,w,h,t,.01)
      box(body,m,0,h/2,a*(d-.002)/2,w,h,.008,.003)
      box(body,inside,a*(w-t)/2,h/2,0,t,h,d-.009,.01)
      box(body,m,a*(w-.002)/2,h/2,0,.008,h,d,.003)
      box(body,seam,0,h*.87,a*(d/2-.039),w-.07,.006,.003)
      box(body,seam,.012,.09,0,.006,.007,d-.061)
    }
  }else box(body,m,0,h/2,0,w,h,d,.018)
  for(const s of [-1,1]){
    box(body,r,0,h/2,s*(d/2+.006),band,h,.008,.002)
    box(body,r,s*(w/2+.006),h/2,0,.008,h,band,.002)
  }
  if(opens)batch(body)
  const pivot=group(body,-w/2,h,0)
  const lid=group(pivot,w/2,0,0)
  const lh=h*.16
  box(lid,m,0,0,0,w+.047,lh,d+.049,.014)
  if(opens){
    box(lid,paper.inside,0,-lh/2-.003,0,w-.016,.015,d-.016,.007)
    const imprint=plane(lid,paper.badge,0,-lh/2-.013,0,d*.95,w*.95)
    imprint.rotation.order='YXZ'
    imprint.rotation.set(pi/2,pi/2,0)
    shadow(body,0,.097,.128,w*.85,d*.65,.587)
  }
  for(const s of [-1,1]){
    box(lid,r,0,0,s*(d/2+.029),band,lh,.012,.004)
    box(lid,r,s*(w/2+.028),0,0,.012,lh,band,.004)
    box(lid,F.gold,0,lh*.357,s*(d/2+.026),w+.042,.011,.003)
    box(lid,F.gold,s*(w/2+.025),lh*.357,0,.003,.011,d+.042)
  }
  box(lid,r,0,lh/2+.007,0,w+.058,.012,band,.004)
  box(lid,r,0,lh/2+.012,0,band,.011,d+.06,.004)
  if(opens)batch(lid)
  const tie=bow(lid,r,0,lh/2+.018,0,w*.89)
  if(opens) {
    batch(tie)
    ribbon(lid,r,[[0,lh/2+.04,.07],[.23,lh/2+.06,.32],[.27,lh/2+.025,d/2],[.24,0,d/2+.062],[.18,-.22,d/2+.084],[.28,-.35,d/2+.14]],band*.64,[1,0,0],.78)
    const tag=group(lid,-.213,lh*.5+.021,.341);tag.rotation.y=.29
    const label=paint(320,512,c=>{
      c.fillStyle='#ffedb9';c.fillRect(0,0,320,512)
      c.strokeStyle='#b57332';c.lineWidth=7;c.strokeRect(13,13,294,486)
      c.lineWidth=2;c.strokeRect(25,25,270,462)
      c.fillStyle='#953123'
      for(const [x,y,r] of [[160,234,43],[92,196,17],[134,163,18],[186,163,18],[228,196,17]]){
        c.beginPath();c.arc(x,y,r,0,tau);c.fill()
      }
      c.textAlign='center';c.font='italic 53px Georgia, serif'
      c.fillText('Newton',160,381)
    })
    box(tag,F.cream,0,0,0,.144,.007,.23,.003)
    plane(tag,mat(0xfffaf0,.79,0,{map:label}),0,.0046,0,.144,.23).rotation.x=-pi/2
    cyl(tag,F.gold,0,.007,-.086,.014,.014,.005)
    tube(tag,F.rope,[[0,.01,-.086],[.055,.046,-.23],[.26,.058,-.29]],.005,13)
  }
  return {body,pivot,lid,tie,satin:r,catchPoint:vec(0,h+lh/2+.16,0).add(body.position)}
}
export function presents(p,F) {
  const parcels=group(p)
  const platforms=[]
  function parcel(parent,F,x,z,w,h,d,m,r,yaw=0,opens=false){
    platforms.push({x,z,halfX:w*.5+.019,halfZ:d*.5+.019,yaw,level:h*1.08+.049,opens})
    return wrapped(parent,F,x,z,w,h,d,m,r,yaw,opens)
  }
  const red=F.paper(0xac0d20),green=F.paper(0x136b59),cream=F.paper(0xf6d9a2),teal=F.paper(0x18446c)
  const ruby=satin(0xd21432),honey=satin(0xffbc47),silk=satin(0xffefb4)
  parcel(parcels,F,-2.612,1.51,.74,.583,.656,green,honey,-.28)
  parcel(parcels,F,-2.212,1.998,.571,.42,.504,cream,ruby,.19)
  parcel(parcels,F,3.976,2.39,.72,.854,.75,red,silk,.38)
  parcel(parcels,F,4.272,1.59,.73,.47,.53,teal,honey,-.12)
  parcel(parcels,F,3.42,2.683,.58,.38,.55,green,ruby,-.36)
  parcel(parcels,F,-1.771,1.679,.428,.44,.432,cream,honey,.15)
  parcel(parcels,F,-2.62,-2.39,.48,.41,.42,red,honey,.23)
  parcel(parcels,F,-2.17,-2.6,.41,.57,.45,green,honey,-.15)
  batch(parcels)
  const hero=parcel(p,F,-.894,1.937,1.182,.539,.935,red,honey,-.14,true)
  hero.rest=hero.body.position.clone()
  hero.platforms=platforms.sort((a,b)=>b.level-a.level)
  return hero
}

const greens=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide})
const ruby=mat(0xb90a20,.22,.33),wheat=basic(0xffb750,4.6)
export function festoon(p,F,path,r,count,loops=false) {
  const spine=curve(path,loops)
  const v=[],colors=[],col=new T.Color(),front=vec(0,0,1)
  tube(p,mat(0x1e2b16,.8),path,r*.38,count,6,loops)
  for(let i=0;i<count*13;i++){
    const u=i/(count*13),a=i*2.399963,origin=spine.getPoint(u),t=spine.getTangent(u)
    const side=vec().crossVectors(t,front).normalize().applyAxisAngle(t,a)
    const dir=side.multiplyScalar(rand(.61,1.29)).addScaledVector(t,.87).normalize()
    const mid=origin.clone().addScaledVector(dir,r*rand(.84,1.47))
    const across=vec().crossVectors(dir,t).normalize().multiplyScalar(r*.096)
    col.setHSL(rand(.31,.44),rand(.29,.65),rand(.094,.255),T.SRGBColorSpace)
    for(const [q,b,k] of [[origin,-1,.69],[origin,1,.71],[mid,0,1.5]]){
      v.push(q.x+across.x*b,q.y+across.y*b,q.z+across.z*b)
      colors.push(col.r*k,col.g*k,col.b*k)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  mesh(p,geo,greens)
  for(let i=0;i<count/4;i++){
    const a=spine.getPointAt((i+.12)/Math.ceil(count/4))
    a.z+=r*.86
    if(i%3===0){
      bead(p,wheat,a.x,a.y,a.z,.024)
      halo(p,0xffac43,a.x,a.y,a.z+.018,.46,.42,.48)
    }else{
      const k=i%2===0?F.gold:ruby
      bead(p,k,a.x,a.y,a.z,r*.32)
      bead(p,ruby,a.x+.045,a.y-.044,a.z+.012,r*.2)
    }
  }
}
export function candle(p,F,x,y,z,h,r=.044) {
  const g=group(p,x,y,z)
  lathe(g,F.gold,0,0,0,[[.001,0],[r*1.5,0],[r*1.5,.018],[r*.7,.04],[r*1.26,.053],[r*1.21,.067],[.001,.067]],16)
  cyl(g,F.cream,0,h*.5+.059,0,r*.98,r,h,18)
  const wick=bead(g,wheat,0,h+.098,0,.019,.053,.019)
  const glow=halo(g,0xff9428,0,h+.102,0,.64,.76,.53)
  wick.userData.dynamic=true
  g.userData.wick={wick,glow,phase:x*7.9+z*2.35+h*14}
  halo(g,0xffd484,0,h+.099,.01,.208,.27,.68)
}

