import {T,group,f,sn,cs,pi,tau,brass,gold,hi,iron,ink,black} from './forge.js'
// A continuous, pleated velvet train. Both faces are shaded, and the two
// attached corners stay put while folds travel down to the free hem.
const cloth=new T.PlaneGeometry(1,1,96,48)
export function cloak(parent,c,type=0,trim=gold){
 const root=group(parent,0,1.61,-.42)
 const uniforms={attendant:{value:new T.Vector2(99,99)},flow:{value:new T.Vector4()},dye:{value:new T.Color(c).convertLinearToSRGB()},
  braid:{value:new T.Color(trim).convertLinearToSRGB()},style:{value:type}}
 const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:`
 varying vec2 st;varying vec3 W; varying float relief;
 uniform vec2 attendant; uniform vec4 flow; uniform float style;
 void main(){
  float time=flow.x,wind=flow.y,train=flow.z,stride=flow.w;
  st=vec2(uv.x,1.-uv.y);
  float h=st.y,u=st.x*2.-1.,v=abs(u);
  float flutter=sin(time*3.1-h*6.2+u*1.84)+.36*sin(time*4.2-h*4.-u);
  float fold=st.x*49.+.89*sin(u*13.-h*2.8)+.39*sin(st.x*9.+h*5.)+.61*h*flutter;
  float seam=sin(fold)-.26*cos(fold*2.)+.15*cos(fold*.5);
  float rough=style<1.5?.07:style<2.5?.34:.22;
  float width=1.35+(1.04+.42*wind+.43*train)*pow(h,.73);
  float side=h*(.56+.16*flutter)+h*h*(.21+.37*wind)*sin(time*2.28-h*3.);
  float y=-3.28*h+.13+.13*v*v-.15*seam*h*h+(.23*wind+.15*stride)*flutter*h*h;
  y+=rough*pow(h,8.)*sin(st.x*93.+sin(st.x*28.))+.36*wind*h;
  vec3 p=vec3(u*width-side,y,-.33-.04*h-.16*seam+.54*v*v
   -h*(1.25+wind*1.81+train*3.02)-h*h*(.52+.29*flutter)+.27*h*u);
  W=(modelMatrix*vec4(p,1.)).xyz;
  // Lift the velvet over Neil’s horns during a fast turn, including the shadow pass.
  float clearance=1.-smoothstep(1.11,2.1,distance(W.xz,attendant));
  W.y+=max(0.,2.3-W.y)*clearance;
  W.y=max(.045+.023*sin(fold),W.y);relief=seam;
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`,fragmentShader:`
 varying vec2 st; varying vec3 W;varying float relief;
 uniform vec3 dye,braid; uniform float style;
 float stripe(float x,float w){return 1.-smoothstep(w,w+fwidth(x),abs(x));}
 float noise(vec2 q){vec3 p=fract(floor(q).xyx*vec3(.104,.102,.101));p+=dot(p,p.yzx+31.72);return fract((p.x+p.y)*p.z);}
 void main(){
  vec3 norm=normalize(cross(dFdx(W),dFdy(W)));
  float lit=clamp(.39+.46*dot(norm,normalize(vec3(.52,.76,.43)))+.17*relief,.045,.98);
  vec2 p=vec2(st.x,st.y*.77);
  float edge=min(min(st.x,1.-st.x),.77-p.y);
  float along=(.77-p.y)<min(st.x,1.-st.x)?st.x:p.y;
  vec2 floret=vec2(fract(along*18.)-.5,(edge-.036)*25.);
  float ink=stripe(edge-.009,.003)+stripe(edge-.061,.002)+stripe(edge-.055,.0015);
  ink+=stripe(abs(floret.y)-.33*abs(sin(floret.x*3.142)),.04);
  ink+=stripe(abs(floret.x)+abs(floret.y)-.264,.044);
  vec2 q=(vec2(st.x-.5,p.y-.318))*vec2(1.,.916);
  float a=atan(q.y,q.x),r=length(q);
  ink+=stripe(r-.112,.005)+stripe(r-.102,.002);
  ink+=step(.111,r)*(1.-smoothstep(.116,.119,r-.105*pow(abs(sin(a*16.)),9.)*(.75+.22*sin(a*9.))));
  if(style==1.)ink+=step(.986,noise(31.*p))*(1.-smoothstep(.016,.183,length(fract(31.*p)-.5)));
  float fleck=.86+.13*noise(p*vec2(313.,141.))+.085*noise(p*vec2(487.,887.));
  vec3 c=dye*(style>2.5?.22+.63*lit:.35+.98*lit)*fleck+vec3(.018,.011,.034);
  if(r<.098)c=vec3(.042,.019,.031);
  c=mix(c,braid*(.52+.74*lit)*fleck,clamp(ink,0.,1.));
  c+=vec3(.07,.24,.26)*pow(1.-abs(dot(norm,normalize(cameraPosition-W))),4.);
  gl_FragColor=vec4(c*(.51+.49*smoothstep(0.,.83,W.y)),1.);
 }`})
 // The cloth must use its own moving vertex positions when casting shadows.
 material.allowOverride=false
 const surface=new T.Mesh(cloth,material)
 surface.frustumCulled=false;surface.userData.pooled=true;root.add(surface)
 return {root,surface,attendant:uniforms.attendant.value,flow:uniforms.flow.value}
}
// Lower edge of each overlapping plate is folded back into a dark bevel.
// Wide tapered highlights run along the ridge, rather than outlining each face.
function vane(b,pt,n,colour,trim){
 const band=(lo,hi,shade,lip=0)=>{
  for(let i=0;i<n;i++){
   const a=i/n,z=(i+1)/n
   b.quad(shade,pt(a,lo,lip),pt(z,lo,lip),pt(z,hi,lip),pt(a,hi,lip))
  }
 }
 band(0,.083,ink);band(.083,.902,colour);band(.902,.973,trim);band(.973,1,ink)
}
export function pauldron(b,s){
 for(let j=0;j<3;j++){
  const x=s*(.16-.056*j),w=.733+.063*j,d=.671+.045*j
  const pt=(t,v)=>{
   let a=t*tau,side=s*sn(a),ridge=Math.pow(Math.max(0,side),7)
   const r=(j===2?.18:.77)+(j===2?.82:.23)*Math.pow(v,.63)
   return [x+w*r*sn(a)+s*.183*ridge*v,
    -.185+.174*j+(j===2?.513:.363)*(1.-v*v)-v*(.27*ridge+.166*Math.pow(Math.max(0,cs(a)),12)),
    d*r*cs(a)]
  }
  vane(b,pt,36,j===1?0x28222d:0x383541,j===2?gold:brass)
  if(j===2){
   b.orb(iron,x,.647,0,.246,.074,.197)
   for(let q=0;q<14;q++){
    const a=q/14
    b.tri(q%2?gold:brass,pt(a-.025,.868),pt(a+.025,.868),pt(a,q%2?.23:.54))
    b.orb(hi,...pt(a,.92),.028,.026,.027,undefined,6)
   }
  }
 }
}
export function flutes(b,kind,s){
 const arm=kind==='arm',w=arm?.36:.319,h=arm?.195:.189
 for(let j=0;j<3;j++){
  const radius=w*(.82+j*.103)
  const pt=(t,v)=>{
   const a=t*tau,fold=Math.pow(Math.max(0,cs(a)),7),r=radius*(.81+.24*v)
   return [r*sn(a),-.31+j*h-.264*v-.119*fold*v,r*cs(a)+.071*v*fold]
  }
  vane(b,pt,20,j%2?0x282435:0x373440,j===2?gold:0x977149)
  b.tri(gold,pt(-.083,.85),pt(.083,.85),pt(0,.28))
 }
 if(!arm)for(let j=0;j<3;j++){
  const p=(t,v)=>[(t*2.-1.)*(.316-.032*j),-.544-j*.074-.083*v-.114*(t*2.-1.)**2,.329+j*.124+.16*v]
  vane(b,p,12,iron,j===2?gold:brass)
 }
}
export function brooch(b,s,tint){
 const x=.865*s,y=1.396
 b.sun(x,y,.754,.195,tint,11)
 for(let i=0;i<3;i++){
  let p=[x,y,.771]
  for(let j=1;j<=14;j++){
   const t=j/14,q=[x+s*(.12*i+.057*sn(t*pi*5+i))*(.22+t),y-(.56-.092*i)*t,.8+.049*cs(t*5+i)]
   b.rod(j%3?tint:brass,p,q,.026,.032,6);p=q
  }
  b.rod(tint,p,[p[0]+s*.036,p[1]-.091,p[2]],.057,.01)
 }
}
