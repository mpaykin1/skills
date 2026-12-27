import {brooch} from './regalia.js'
import {f,pi,tau,cs,sn,gold,brass,hi,iron,ink,black,red,silver,bone,ember,cyan,discard} from './forge.js'
const S=[-1,1],flat=[pi/2,0,0]
export const silk=[0xb31127,0x3c209c,0x170f27,0xd9faff]
export const thread=[gold,0xa9adff,0xa765bd,0x79e7ff]
function skull(b,x,y,z,r,tint=bone){
 b.orb(tint,x,y,z,r,.93*r,.87*r).box(tint,x,y-r*.7,z+r*.43,r*1.12,r*.74,r*.67)
 for(let s of S){
  b.orb(ink,x+s*.38*r,y-r*.1,z+r*.79,r*.27,r*.25,.13*r)
  b.rod(ink,[x+s*.13*r,y-.69*r,z+.78*r],[x+s*.13*r,y-1.08*r,z+.78*r],.049*r)
 }
}
function coronet(id){
 const b=f()
 if(id===3){
  b.sun(0,.25,-.85,1.81,gold,28)
  for(let r of [1.288,1.38,1.91])b.rim(hi,0,.25,-.81,r,.021,undefined,84)
  for(let i=0;i<12;i++)b.orb(ember,1.38*sn(i*pi/6),.25+1.38*cs(i*pi/6),-.8,.086)
 }
 if(id===2)for(const s of S){
  const pt=t=>[s*(.6+1.06*t+.54*sn(t*6.6)),.245+.754*cs(t*6.6),-.16+.684*t]
  let last=[s*.401,.21,-.12]
  for(let j=0;j<=27;j++){
   let t=j/27,r=.364*(1-t*.97),next=pt(t)
   b.rod(j%4===1?brass:j%2?0x9b5541:0x572631,last,next,r+.027,r,12)
   if(j%3===0)b.rod(gold,last,pt(t+.009),r+.041,r+.04,12)
   last=next
  }
 }
 if(id===1){
  b.rim(gold,0,.45,0,.7,.091,flat)
  for(let i=0;i<17;i++){
   let a=i*tau/17,h=1.49+.42*sn(a*3)+.23*cs(a*4)
   const base=[sn(a)*.648,.428,cs(a)*.648],mid=[sn(a+.23)*.894,h*.63,cs(a+.23)*.894],tip=[sn(a)*1.133,h,cs(a)*1.133]
   b.rod(0x9e1a34,base,mid,.123,.093,7).rod(gold,mid,tip,.11,0,6)
   b.rod(brass,mid,[sn(a+.59)*1.24,h*.89,cs(a+.59)*1.24],.074,0)
   b.orb(ember,...base,.109)
  }
 }
 return b
}
function cathedral(b,s){
 for(let i=-1;i<=1;i++){
  let h=i===0?1.73:1.08+i*.22,x=s*(.26+.39*i),z=i===0?-.06:.14
  b.tube(black,x,h*.5+.25,z,.209,.23,h,8)
  b.tube(iron,x,h+.58,z,.013,.338,.876,8)
  b.rod(gold,[x,h+.96,z],[x,h+1.32,z],.052,0)
  for(let i=0;i<8;i++){
   let a=i*tau/8
   b.box(i%2?gold:ember,x+.21*sn(a),h*.51+.34,z+.21*cs(a),.065,h*.49,.045,[0,a,0])
  }
  for(let y of [.52,h+.081,h+.22])b.tube(gold,x,y,z,.257,.257,.062,8)
 }
 b.sun(s*.26,.45,.542,.33)
}
function beast(b,s){
 const x=.225*s
 b.orb(iron,x,.84,0,.474,.534,.412)
 b.orb(0x4f4551,x,1.21,.209,.467,.441,.432)
 b.orb(ink,x,1.097,.572,.323,.172,.254)
 for(const j of S){
  b.orb(ember,x+j*.184,1.27,.603,.119,.053,.07,[0,0,.34*j])
  b.rod(bone,[x+j*.197,1,.72],[x+j*.201,.809,.8],.054,0)
  b.rod(brass,[x+j*.31,1.45,.17],[x+j*.553,1.93,-.03],.164,.013)
  b.orb(iron,x+j*.316,.48,.418,.186,.232,.269)
  for(let k=-1;k<=1;k++)b.rod(silver,[x+j*.32+k*.108,.51,.615],[x+j*.32+k*.115,.3,.79],.053,0)
 }
 const base=[x,.621,-.23],peak=[s*1.69,2.02,-.67]
 b.rod(brass,base,peak,.116,.026)
 for(let j=0;j<5;j++){
  const wing=k=>[s*(.77+k*.285),.72+.079*k+.029*k*k,-.68-.1*sn(k)]
  b.tri(j%2?0x972132:0x531628,peak,wing(j),wing(j+1))
  b.rod(iron,peak,wing(j),.076,.008)
 }
}
export function clothe(m,k){
 const tint=silk[k.cape],stitch=thread[k.cape]
 discard(m.mantle);discard(m.crown)
 const b=f()
 for(let side of S){
  if(k.cape<2)brooch(b,side,stitch)
  for(let j=0;j<5;j++){
   const x=side*(.39+j*.16),h=1.58-.058*j
   b.rod(tint,[x,h,.64-j*.052],[side*(1.46+j*.056),h-.2,.088],.165,.201)
   if(k.cape===3)for(let j=0;j<8;j++)b.orb(bone,side*(.36+j*.147),1.58+.063*cs(j),.69-.034*j,.229,.213,.185)
  }
  // A single split over-skirt keeps the fluted knees visible.
  for(let j=0;j<10;j++){
   const pt=(i,t)=>{
    const w=i/10
    return [side*(.112+.486*w+(.061+.423*w)*t),.128-(1.416-.454*w)*t,.703-.14*w+.202*t+.037*sn(13*w+t)]
   }
   const hue=j===0||j===9?stitch:j===3||j===7?0x531a28:tint
   for(let row=0;row<6;row++)b.quad(hue,pt(j,row/6),pt(j+1,row/6),pt(j+1,(row+1)/6),pt(j,(row+1)/6))
   b.rod(stitch,pt(j,.95),pt(j+1,.95),.016)
  }
  if(k.cape===1)for(let i=0;i<11;i++){
   const t=i/10
   b.orb(i%3?cyan:hi,side*(.08+t*.961),1.216+t*t*.28,.858-t*.29,.037+i%3*.022)
  }
  if(k.cape===2){
   skull(b,side*.82,1.39,.668,.264)
   for(let j=0;j<5;j++)b.rod(0x171223,[side*(.83+j*.113),1.58,.12],[side*(.948+j*.19),2.8-j*.196,-.98],.237,0,5)
  }
  if(k.cape===3)for(let j=0;j<8;j++)b.rod(cyan,[side*(.36+.106*j),1.52,.72-.026*j],[side*(.39+.11*j),.91-.26*sn(j),.801-.025*j],.12,0,5)
  if(k.cape!==0)for(let i=0;i<22;i++){
   const w=i/21
   b.rim(i%2?brass:stitch,side*(.027+w*.947),1.172+w*w*.296,.903-.31*w*w,.044,.012,[0,i%2,0],9)
  }
 }
 if(k.cape===2)skull(b,0,.96,.844,.342)
 else if(k.cape===1)b.rim(cyan,0,.94,.91,.374,.044).orb(0x502091,0,.94,.9,.33)
 else b.sun(0,1,.86,.46,stitch,20)
 m.mantle=b.mesh(m.body)
 m.crown=k.crown?coronet(k.crown).mesh(m.head):null
 for(const [i,a] of m.arms.entries()){
  const s=i?1:-1;discard(a.tower);discard(a.ring)
  let pad=f()
  if(k.shoulder===1)cathedral(pad,s)
  if(k.shoulder===2)beast(pad,s)
  a.tower=pad.mesh(a.pad)
  if(k.rings.length){
   const rb=f()
   k.rings.forEach((n,j)=>rb.rim(hi,0,.189-j*.071,.02,.31,.025,flat).orb([ember,cyan,gold,red,silver,bone][n],0,.189-j*.071,.325,.057))
   a.ring=rb.mesh(a.fist)
  }else a.ring=null
 }
}
