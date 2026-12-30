// A lightweight mesh workshop. One indexed draw per moving part.
import {shadowUniforms,shadowCode} from './shadows.js'
import * as T from 'three'
export {T}
export const pi=Math.PI, tau=2*pi, sn=Math.sin, cs=Math.cos
export const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const clamp=(a,l=0,h=1)=>Math.min(h,Math.max(l,a)),lerp=(a,b,k)=>a+(b-a)*k
export const smooth=t=>(t=clamp(t),t*t*(3-2*t)),rise=(a,b,x)=>smooth((x-a)/(b-a))
export const gold=0xf5ae43,hi=0xffda87,brass=0xa65a1c,iron=0x303345,ink=0x100f18,black=0x171827,red=0xa81023,silver=0xb7c4d1,bone=0xffefd1,blue=0x104493,ember=0xff4123,cyan=0x65edec
export function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p?.add(g);return g}
export const radiance={value:v(0,1,0)}
const paint=new T.ShaderMaterial({
 uniforms:{lit:radiance,...shadowUniforms},
 side:T.DoubleSide,
 vertexShader:`attribute vec3 pigment;
 varying vec3 c,N,P,W;
 void main(){c=pigment;N=normalMatrix*normal;P=position;W=(modelMatrix*vec4(P,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`${shadowCode}
varying vec3 c,N,P,W;uniform vec3 lit;
 float grain(vec3 q){vec3 a=fract(q*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 void main(){
 vec3 n=normalize(N); if(n.z<0.)n=-n;
 vec3 l=normalize(vec3(-.55,.85,.48));
 float k=dot(n,l);
 float s=.262+.215*smoothstep(-.34,.11,k)+.246*smoothstep(.02,.38,k)+.26*smoothstep(.26,.95,k);
 float spec=max(0.,dot(n,normalize(vec3(-.31,.58,1.))));
 float e=pow(1.-n.z,3.);
 float rim=max(0.,dot(n,vec3(.90,.64,.04)));
 float gilt=smoothstep(.12,.325,c.r-c.b)*smoothstep(.23,.42,c.g);
 float darkSteel=(1.-smoothstep(.01,.16,abs(c.r-c.g)))*step(c.g,c.b);
 float metal=max(gilt,darkSteel);
 vec3 wn=normalize(n*mat3(viewMatrix)),eye=normalize(cameraPosition-W);
 vec3 reflectDir=reflect(-eye,wn);
 float streak=smoothstep(.34,.46,reflectDir.y)*(1.-smoothstep(.45,.57,reflectDir.y));
 float sky=pow(max(0.,reflectDir.y),2.);
 float flicker=sin(7.*lit.x+W.x*.16)+sin(lit.x*11.+W.z*.35)*.63;
 // Nearest bowl in the octagonal hall.
 vec2 halfBay=vec2(abs(W.x),abs(W.z));
 vec2 corner=halfBay.x>halfBay.y?vec2(12.65,5.23):vec2(5.23,12.65);
 vec3 lightDir=vec3(corner.x*sign(W.x)-W.x,2.82-W.y,corner.y*sign(W.z)-W.z);
 float warmth=(.78+.27*lit.y+.09*flicker)/(1.+.29*dot(lightDir,lightDir));
 vec3 fireDir=normalize(lightDir);
 float amber=max(0.,dot(wn,fireDir));
 float fireSpec=pow(max(0.,dot(reflectDir,fireDir)),21.);
 float molten=exp(-1.5*abs(length(W.xz)-11.92)-.65*abs(W.y));
 float grain1=grain(floor(P*vec3(96.,150.,120.)));
 float g=grain(floor(P*vec3(33.,17.,29.)));
 vec3 a=c*vec3(1.06,.98,.93)*s+vec3(.002,.008,.022);
 a+=vec3(1.,.83,.53)*(.20*pow(spec,22.)+.45*pow(spec,160.))*(.11+metal*.89);
 a+=e*(.1+.64*rim)*vec3(.36,.79,.83)+vec3(1.,.39,.10)*smoothstep(.76,1.,-n.y)*.18;
 a+=.216*smoothstep(.81,1.15,rim)*vec3(1.,.85,.46);
 vec3 sheen=mix(vec3(.46,.65,1.),vec3(1.,.704,.257),gilt);
 a*=1.-.187*metal;
 a+=sheen*metal*(.075*sky+.11*streak+.087*pow(abs(n.x),6.));
 a+=vec3(1.,.449,.118)*warmth*(.64*amber*(.18+c)+.56*fireSpec+.058);
 a+=molten*(lit.z<.5?vec3(1.,.39,.12):lit.z<1.5?vec3(.94,.062,.006):vec3(.03,1.,.47))*(.29-.17*wn.y);
 a*=.72+.28*smoothstep(.03,.51,W.y);
 a*=.923+.062*grain1+.081*g;
 a+=.09*step(.84,g)*smoothstep(.34,.9,k)*c;
 if(c.r>.49&&c.g<.24) a*=vec3(1.11,1.16,1.17);
 a+=step(.975,grain1)*step(.82,g)*.022;
 // Broken strokes stay in the mesh's own coordinate system as it moves.
 vec3 mark=vec3(P.x+.42*P.y,P.y-.32*P.x,P.z+.17*P.y);
 float broad=grain(floor(mark*vec3(17.,5.,13.)));
 float dry=grain(floor(mark*vec3(58.,21.,32.)+broad*.41));
 float cut=grain(floor(mark*vec3(165.,15.,51.)+dry*.29));
 float warm=clamp((broad-.34)*.6+dry*.55,0.,1.);
 float visible=1.-smoothstep(.012,.046,length(fwidth(P)));
 float stroke=.28*dry+.25*broad+.21*cut-.37;
 a*=1.+visible*stroke*(.28+.43*metal);
 // Warm umber in the planes of blackened plate, cold light at the edges.
 float armour=darkSteel*(1.-smoothstep(.26,.43,c.b));
 a=mix(a,vec3(dot(a,vec3(.37,.42,.21)))*vec3(1.06,.955,.992),armour*.58);
 float paintEdge=smoothstep(.63,.68,broad+dry*.12);
 a+=armour*vec3(.074,.055,.04)*paintEdge*smoothstep(.24,.92,k)*visible;
 a+=.67*visible*metal*(.053*step(.71,warm)*dry+.12*smoothstep(.941,.986,cut)*warm)*mix(vec3(.84,.93,1.),vec3(1.,.83,.49),gilt);
 // Reflected blue daylight and warm bevels near the silhouette.
 float facing=clamp(dot(wn,eye),0.,1.);
 float trace=pow(1.-facing,2.2);
 float windowKey=smoothstep(.24,.88,dot(wn,normalize(vec3(.78,.52,-.36))));
 a+=metal*trace*vec3(.16,.59,.62)*(.35+.88*windowKey);
 a+=vec3(.04,.145,.15)*windowKey*(.19+.75*metal);
 a+=metal*vec3(.42,.19,.012)*smoothstep(.88,.96,dot(n,normalize(vec3(-.72,.44,.46))));
 a*=1.-.19*darkSteel*(1.-warm);
 // Subtle figuring on wood, engraved metal, and cross-hatched velvet.
 float wood=step(.11,c.r-c.g)*(1.-step(.19,c.g))*(1.-step(.42,c.r));
 a*=1.+wood*(.07*cos(120.*P.x+3.*sin(P.y+P.x*6.))+.043*cos(235.*P.x+.38*P.y));
 a+=metal*sheen*.046*pow(abs(sin(P.y*215.+P.x*.17+g)),21.);
 if(c.r>.25&&c.r>c.g*3.&&c.b>c.g){
  vec2 cell=abs(fract(mat2(1.,1.,-1.,1.)*P.xy*3.)-.5);
  float seam=1.-smoothstep(.012,.047,abs(cell.x+cell.y-.31));
  a+=seam*vec3(.067,.013,.009);
 }
 a=mix(a,vec3(.024,.02,.047),.78*(1.-smoothstep(.019,.09,n.z)));
 // Cold stained-glass light at the vault and low orange firelight.
 float farWall=smoothstep(10.,16.,length(W.xz));
 float high=smoothstep(.4,6.,W.y);
 if(max(abs(W.x),abs(W.z))<12.5){
  float penumbra=inShade(W+wn*.023,.0011);
  a*=mix(vec3(1.),vec3(.53,.63,.77),penumbra);
 }
 a*=mix(vec3(1.,.97,.99),vec3(.67,.82,1.02),high*farWall);
 a+=vec3(.086,.036,.008)*farWall*(1.-high)*(1.-s);
 float haze=.45*smoothstep(10.,33.,distance(cameraPosition,W));
 a=mix(a,vec3(.059,.134,.163),haze);
 a+=farWall*(.025+.092*high)*vec3(.06,.42,.49);
 gl_FragColor=vec4(a,1.);
 }`
})
const cache=new Map()
function prim(k,fn){if(!cache.has(k))cache.set(k,fn());return cache.get(k)}
const boxG=new T.BoxGeometry(1,1,1)
const colors=new Map()
function col(h){if(!colors.has(h))colors.set(h,[(h>>16)/255,((h>>8)&255)/255,(h&255)/255]);return colors.get(h)}
export class Forge{
 constructor(){this.pos=[];this.rgb=[];this.norm=[]}
 tri(c,a,b,d){this.pos.push(...a,...b,...d);const r=col(c);this.rgb.push(...r,...r,...r);return this}
 quad(c,a,b,d,e){this.tri(c,a,b,d);this.tri(c,a,d,e);return this}
 geom(c,g,x,y,z,w,h,d,rot){
  let q=rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0])))
  let m=new T.Matrix4().compose(v(x,y,z),q,v(w,h,d)),t=v(),p=g.getAttribute('position'),ix=g.index,C=col(c)
  // Keep angular hand-cut plates, but curve polished metal and rounded faces.
  const src=g.attributes.normal,round=g.type==='SphereGeometry'||g.type==='TorusGeometry'||g.type==='CylinderGeometry'&&g.parameters.radialSegments>=10
  const matrix=round&&new T.Matrix3().getNormalMatrix(m)
  for(let i=0,len=ix?.count??p.count;i<len;i++){
   if(round){
    t.fromBufferAttribute(src,ix?ix.getX(i):i).applyNormalMatrix(matrix)
    this.norm.push(this.pos.length,t.x,t.y,t.z)
   }
   t.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(m)
   this.pos.push(t.x,t.y,t.z);this.rgb.push(...C)
  }
  return this
 }
 box(c,x,y,z,w,h,d,r){return this.geom(c,boxG,x,y,z,w,h,d,r)}
 orb(c,x,y,z,w,h=w,d=w,r,n=10){return this.geom(c,prim('o'+n,()=>new T.SphereGeometry(1,n,Math.max(5,Math.round(n*.65)))),x,y,z,w,h,d,r)}
 tube(c,x,y,z,rt,rb,h,n=12,r){return this.geom(c,prim('t'+n+':'+rt+':'+rb,()=>new T.CylinderGeometry(rt,rb,1,n)),x,y,z,1,h,1,r)}
 rim(c,x,y,z,R,t,r=[0,0,0],n=22){return this.geom(c,prim('r'+n+':'+t+':'+R,()=>new T.TorusGeometry(R,t,5,n)),x,y,z,1,1,1,r)}
 rod(c,a,b,w=.04,tip=w,n=7){
  const start=v(...a),end=v(...b),dir=end.clone().sub(start),mid=start.lerp(end,.5)
  return this.tube(c,mid.x,mid.y,mid.z,tip,w,dir.length(),n,new T.Quaternion().setFromUnitVectors(v(0,1,0),dir.normalize()))
 }
 // An elliptical sweep with offset centres and optional scallops.
 loft(c,rings,n=10,start=0){
  let last
  for(let [y,w,d,x=0,z=0,cut=0] of rings){
   const next=Array.from({length:n},(_,i)=>[x+w*sn(i*tau/n+start),y+(i%2)*cut,z+d*cs(i*tau/n+start)])
   if(last)for(let j=0;j<n;j++){let k=(j+1)%n;this.quad(c,last[j],last[k],next[k],next[j])}
   last=next
  }return this
 }
 sun(x,y,z,r,c=gold,count=12){
  this.tube(ink,x,y,z,r*.58,r*.58,.025,16,[pi/2,0,0]);this.rim(c,x,y,z+.016,r*.57,r*.052)
  for(let i=0;i<count;i++){
   let a=i*tau/count,b=i%2?1:1.25
   this.tri(c,[x+sn(a-.13)*r*.58,y+cs(a-.13)*r*.58,z],[x+sn(a)*r*b,y+cs(a)*r*b,z+.003],[x+sn(a+.13)*r*.58,y+cs(a+.13)*r*.58,z])
  }
  return this
 }
 mesh(p,x=0,y=0,z=0){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));geo.setAttribute('pigment',new T.Float32BufferAttribute(this.rgb,3))
  geo.computeVertexNormals()
  const target=geo.attributes.normal.array
  for(let i=0;i<this.norm.length;i+=4){
   const offset=this.norm[i]
   target[offset]=this.norm[i+1];target[offset+1]=this.norm[i+2];target[offset+2]=this.norm[i+3]
  }
  const mesh=new T.Mesh(geo,paint)
  mesh.position.set(x,y,z);p?.add(mesh)
  return mesh
 }
}
export const f=()=>new Forge()
export function discard(obj){
 if(!obj)return
 obj.removeFromParent();obj.traverse(m=>{if(!m.userData.pooled){m.geometry?.dispose();if(m.material&&m.material!==paint){if(m.userData.disposeMap)m.material.map?.dispose();m.material.dispose()}}})
}
export function sprite(parent,material,size,x,y,z){
 const s=new T.Sprite(material);s.scale.set(size,size,1);s.position.set(x,y,z);s.userData.pooled=true;parent.add(s);return s
}
export function shine(color,intensity=.7,soft=1){
 const can=document.createElement('canvas');can.width=can.height=96
 const ctx=can.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
 g.addColorStop(0,'#fff');g.addColorStop(.25,soft?'#ffffff63':'#ffffffee');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(can)
 return new T.SpriteMaterial({map,color,transparent:true,opacity:intensity,depthWrite:false,blending:T.AdditiveBlending})
}
export function shadow(p,w,d){
 const a=new T.Mesh(new T.PlaneGeometry(w,d),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{strength:{value:.93}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float strength;void main(){float r=distance(u,vec2(.5));gl_FragColor=vec4(.017,.01,.035,(1.-smoothstep(.13,.5,r))*strength);}'}))
 a.rotation.x=-pi/2;p.add(a);return a
}
