import {f,group,pi,tau,sn,cs,gold,brass,hi,iron,ink,black,red,silver,bone,blue,ember,cyan} from './forge.js'
const flat=[pi/2,0,0]
export function blade(b,y,width,len,c,trim){
 const u=y+len*.15,t=y+len*.82,k=y+len
 for(let s of [-1,1])for(let side of [-1,1]){
  let h=s*width,a=[0,y,.105*side],m=[0,t,.085*side],e=[h*.72,y,0],r=[h,u,0],g=[h*.81,t,0],p=[0,k,0]
  b.tri(c,a,e,r).quad(s===1?c:trim,a,r,g,m).tri(c,m,g,p)
  b.rod(trim,e,r,.018).rod(silver,r,g,.018).rod(trim,g,p,.018,.004)
 }
 b.rod(gold,[0,y,.12],[0,t,.095],.016,.007)
}
export function relic(id,coat=0){
 const obj=group(),b=f(),shine=[hi,0xff7a22,0xbc74ff,0xb5ecff][coat],steel=[iron,0x952b12,0x713bb9,0x64b1db][coat]
 let length=[3.8,2.65,2.25,.99,1.6,1.14,2.35,3.22,.6,2.75,1.36,.95][id]
 let min=[-.52,-.45,-1.05,-.24,-1.55,-.24,-1.2,-1.28,-.25,-.9,-.18,-.24][id],r=id===11?.042:id===3?.052:.085
 if(id!==8){
  const shaft=id===0?.44:id===3?.23:length
  b.rod(id===11?silver:id===7?0x94eaff:0x701620,[0,min,0],[0,shaft,0],r,r,9)
  for(let y=min;y<Math.min(shaft,1.9);y+=.17)if(id!==11)b.tube(y>0&&y<.2?gold:brass,0,y,0,r*1.08,r*1.08,.026,9,[0,0,.16])
  if(id!==11)b.orb(gold,0,min,0,r*1.45)
 }
 if(id===0||id===3){
  let big=id===0,w=big?.43:.13,y=big?.44:.23
  for(let s of [-1,1]){
   b.rod(gold,[0,y,0],[s*w*1.75,y-.1,0],w*.35,w*.17).rod(hi,[s*w*1.75,y-.1,0],[s*w*2,y+.16,0],w*.19,.002)
   b.rod(iron,[0,y+.14,0],[s*w*2,y,0],w*.19,.005)
  }
  blade(b,y,w,length-y,big?steel:silver,big?0x535469:hi)
  if(big)for(let s of [-1,1])for(let side of [-1,1]){
   const edge=(h,r)=>[s*(.43-.031*(h-.94)-r),h,side*(r*.23+.008)]
   for(let i=0;i<11;i++){
    let h=.955+i*.197
    b.quad(i%3===0?0xc4cce1:0x8d94aa,edge(h,.01),edge(h+.199,.01),edge(h+.199,.069),edge(h,.077))
    b.tri(shine,edge(h,.074),edge(h+.107,.069),edge(h+.142,.136))
   }
   for(let j=0;j<7;j++){
    const h=1.03+j*.299,z=side*(.124-j*.003)
    b.rod(shine,[0,h,z],[s*(j%2?.141:.071),h+.126,.109*side],.014)
    b.rod(gold,[s*(j%2?.141:.071),h+.126,.109*side],[0,h+.24,z],.009)
   }
   b.tri(gold,[s*.11,.461,side*.14],[s*.653,.382,side*.095],[s*.46,.882,side*.055])
   b.tri(ink,[s*.21,.483,side*.145],[s*.552,.448,side*.106],[s*.425,.746,side*.085])
   for(let i=0;i<3;i++)b.orb(hi,s*(.29+.134*i),.416-.016*i,side*.132,.038)
  }
  b.sun(0,y+.19,.139,big?.31:.105,shine,16).rim(hi,0,min-.06,0,r*1.8,r*.35)
 }else if(id===1){
  b.tube(gold,0,1.92,0,.16,.16,.32).box(brass,0,2.47,0,1.05,.34,.4)
  let bell=f()
  bell.loft(0x824417,[[-.7,.7,.7],[-.58,.69,.69],[-.35,.56,.56],[.3,.46,.46],[.52,.37,.37],[.58,.08,.08]],20)
  bell.tube(ink,0,-.66,0,.69,.69,.05,20).tube(black,0,.02,0,.424,.546,.86,18)
  for(const [y,r] of [[-.69,.72],[-.59,.678],[-.43,.597],[-.35,.56],[.39,.444],[.49,.405],[.56,.32]])bell.rim(y===-.69?hi:gold,0,y,0,r,.034,flat)
  for(let i=0;i<14;i++){
   let a=tau*i/14,pt=(k,h,R)=>[R*sn(a+k),h,R*cs(a+k)]
   bell.rod(gold,pt(0,-.36,.57),pt(0,.19,.5),.021)
   bell.rod(hi,pt(0,.19,.5),pt(.224,.37,.465),.018)
   bell.rod(hi,pt(0,.19,.5),pt(-.224,.37,.465),.018)
   bell.orb(gold,...pt(0,-.53,.65),.042)
  }
  bell.sun(0,0,.6,.35,shine,14)
  bell.tube(brass,0,.68,0,.13,.18,.26)
  obj.head=bell.mesh(obj,.12,2.38,0);obj.head.rotation.z=-pi/2
  obj.clapper=f().rod(brass,[0,-.36,0],[0,-.77,0],.05).orb(hi,0,-.8,0,.142).mesh(obj.head)
 }else if(id===2||id===6){
  const c=id===2?gold:bone
  b.rim(c,0,length,0,.49,.059).rim(gold,0,length,0,.42,.012).orb(id===2?ink:cyan,0,length,0,.27)
  if(id===2){
   const orbs=f()
   for(let i=0;i<9;i++){let a=i*tau/9;orbs.orb(shine,.56*sn(a),.56*cs(a),.025,.104)}
   obj.halo=orbs.mesh(obj,0,length,0);b.sun(0,length,.28,.23)
  }else b.rod(gold,[0,length+.48,0],[.13,length+.93,0],.088,.005).rim(iron,0,length,.17,.21,.035)
 }else if(id===4){
  for(let s of [-1,1]){
   let a=[0,0,0]
   for(let i=1;i<=8;i++){
    let next=[-.48*(1-cs(i*.35)),s*(i*.215),0]
    b.rod(i%3===0?gold:steel,a,next,.135-i*.012,.12-i*.012);a=next
   }
   b.rod(hi,a,[-1.1,0,0],.012)
  }
  b.rod(bone,[-1.1,0,0],[.7,0,0],.03).rod(silver,[.7,0,0],[1,0,0],.1,.003)
 }else if(id===5){
  const chain=f()
  for(let i=0;i<11;i++)chain.rim(gold,0,-.122*i,0,.077,.019,[0,i%2,0],9)
  chain.orb(steel,0,-1.61,0,.48,.45,.48).rim(gold,0,-1.6,0,.49,.044,flat)
  for(let a=0;a<tau;a+=tau/9)chain.rod(hi,[0,-1.23,0],[.48*sn(a),-1.61,.48*cs(a)],.026)
  chain.sun(0,-1.59,.47,.235,shine)
  obj.chain=chain.mesh(obj,0,length,0)
 }else if(id===7){
  blade(b,length-.68,.23,.74,cyan,bone)
  for(let s of [-1,1])for(let j=0;j<3;j++)b.rod(silver,[0,length-1.32+.26*j,0],[s*(.45-.085*j),length-.26+.13*j,0],.069,.005)
 }else if(id===8){
  b.box(steel,0,.04,0,.72,.85,.63).sun(0,.03,.335,.34).rim(hi,0,0,.34,.32,.032)
  for(let k=0;k<4;k++)b.orb(gold,k*.165-.247,.43,0,.098,.176,.26)
 }else if(id===9){
  b.rod(gold,[-.88,length,0],[.88,length,0],.054).tube(hi,0,length+.14,0,.008,.104,.32)
  const cloth=f().box(red,0,-.83,0,1.44,1.65,.034).sun(0,-.74,.032,.5)
  for(let k=-3;k<=3;k++)cloth.tri(red,[k*.2-.1,-1.65,0],[k*.2+.1,-1.65,0],[k*.2,-2+.11*cs(k),0])
  obj.banner=cloth.mesh(obj,0,length,0)
 }else if(id===10){
  b.box(0x5a2815,0,.5,0,.32,1.5,.34).box(gold,0,.46,0,.36,.1,.36)
  for(let s of [-1,1])b.rod(steel,[0,1.05,0],[s*1.19,.69,0],.13,.046).rod(hi,[s*1.19,.69,0],[0,.11,.17],.014)
  b.rim(gold,0,.78,.37,.24,.05,[pi/2,0,0])
 }else{
  b.orb(silver,0,1,0,.27,.28,.14).orb(iron,0,1,.06,.235,.232,.094).rim(bone,0,1,.1,.255,.026).rim(iron,0,-.25,0,.072,.024)
 }
 b.mesh(obj)
 if(coat){
  // Tint the entire relic, including separate animated parts and banners.
  const hue=[[1,.25,.035],[.58,.23,1],[.24,.87,1]][coat-1]
  obj.traverse(m=>{
   if(!m.isMesh)return
   const c=m.geometry.attributes.pigment.array
   for(let i=0;i<c.length;i+=3){
    const light=.25+.84*Math.max(c[i],c[i+1],c[i+2])
    for(let j=0;j<3;j++)c[i+j]=c[i+j]*.56+.72*light*hue[j]
   }
  })
 }
 return obj
}
export function shield(big=false){
 const b=f(),r=big?.87:.54
 b.tube(big?silver:blue,0,0,0,r,r,.134,22,flat).rim(hi,0,0,.082,r,.044)
 b.sun(0,0,.087,r*.65,big?gold:silver)
 for(let i=0;i<12;i++)b.orb(gold,r*.87*sn(tau*i/12),r*.87*cs(tau*i/12),.07,.027)
 return b
}
