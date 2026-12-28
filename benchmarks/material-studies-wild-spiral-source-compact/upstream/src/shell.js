import * as T from 'three'
import { common, space, studio } from './common.js'

const vertex =
  common +
  space +
  `
varying vec3 vWorld,vNormal,vCoord,vView;
varying vec2 vUV;
varying float vFlower;
void main(){
 float u=uv.x,a=uv.y*TAU;
 #if STUDY==4
   u=u*.5+position.z*.5;
   if (position.z==0.)u=min(u,.499999);else u=min(u,.999999);
 #endif
 float s=follow(u);
 Axis f=frame(s,u);
 vec3 surf=radial(f,s,u,a);
 #if STUDY==2
  vec3 n=normalize(cos(a)*.23*f.n+sin(a)*f.b);
 #else
  vec3 n=normalize(surf);
 #endif
 float field=flowerZone(u);
 // The noise lives on the rest pose. Sampling the closed path again makes
 // both ends of every loop share the same material, even on the half twist.
 float restAngle=a;
 #if STUDY==2
  restAngle+=u*TAU*1.5;
 #endif
 vCoord=samplePath(u,0)+radius(s)*(cos(restAngle)*samplePath(u,2)+sin(restAngle)*samplePath(u,3));
 float r=fbm(vCoord*3.1)-.5;
 float m=fbm(vCoord*6.5+.6*sin(phase*TAU))- .5;
 float displacement;
 #if STUDY==0
  displacement=.153*r+.066*m+.019*sin(7.*a+u*TAU*11.)+.086*field*m;
 #elif STUDY==1
  displacement=.049*r+.024*sin(13.*a+u*TAU*14.+phase*TAU*5.);
 #elif STUDY==2
  displacement=.032*r+.018*m;
 #elif STUDY==3
  displacement=.027*r+.044*cos(a*6.+u*TAU*4.);
 #else
  displacement=.038*r+.025*sin(a*9.-u*TAU*8.);
 #endif
 vec3 point=f.origin+surf+n*displacement;
 vWorld=point;
 vView=(modelViewMatrix*vec4(point,1.)).xyz;
 vNormal=normalize(normalMatrix*n);
 vUV=vec2(u,a);
 vFlower=field;
 gl_Position=projectionMatrix*vec4(vView,1.);
}
`
const fragment =
  common +
  studio +
  `
uniform sampler2D under,sd;
varying vec3 vWorld,vNormal,vCoord,vView;
varying vec2 vUV;
varying float vFlower;

// Distance between the closest two Voronoi sites traces crystal fissures.
vec2 fracture(vec3 x){
 vec3 c=floor(x),f=fract(x);
 float a=9.,b=9.;
 for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int i=-1;i<=1;i++){
   vec3 g=vec3(float(i),float(y),float(z));
   vec3 d=g+hash3(g+c)-f;
   float k=dot(d,d);
   b=min(b,max(k,a));a=min(a,k);
 }
 return vec2(sqrt(b)-sqrt(a),a);
}
void main(){
 float u=vUV.x,a=vUV.y;
 vec3 local=vCoord;
 vec3 normal=normalize(vNormal);
 vec3 face=normalize(cross(dFdx(vView),dFdy(vView)));
 if(dot(face,normal)<0.)face=-face;
 vec3 n=normal;
 #if STUDY==2
   n=normalize(mix(normal,face,.21));
 #endif
 vec2 uv=gl_FragCoord.xy/resolution;
 vec3 tint=vec3(1.);
 float noise1=fbm(local*5.2);
 float j=(noise1-.5);
 vec3 off=vec3(.011,0,0);
 vec3 pp=local*vec3(1.43,1.43,1.02)+.31*cos(phase*TAU);
 float vv=noise(pp);
 vec3 gradL=(vec3(noise(pp+off.xyy),noise(pp+off.yxy),noise(pp+off.yyx))-vv)*90.;
 n=normalize(n+gradL*.167);
 float edge;
 float liquid;
 float facet=0.;
 float v=vFlower;
 #if STUDY==0
  vec2 cell=fracture(local*4.6);
  vec2 shards=fracture(local*10.9+noise1*.16);
  facet=pow(1.-sat(cell.x*9.),3.)*.67+pow(1.-sat(shards.x*20.),2.)*.35;
  liquid=sat(band(.229,.373,.046,u+.16*j)+band(.72,.947,.058,u+.176*j)+v*.97);
  vec3 bevel=hash3(floor(local*14.))-.5;
  float height=cell.x*.091+shards.x*.028+fbm(local*17.)*.034;
  vec2 grad=vec2(dFdx(height),dFdy(height))/max(.0015,length(dFdx(vView)));
  n=normalize(n+vec3(-grad*.26,0.)*(1.-liquid));
  n+=bevel*facet*(1.-liquid)*.22;
  vec3 w=local*vec3(4.73,4.73,3.6)+.184*gradL+.33*sin(phase*TAU);
  float h0=noise(w);
  vec3 ripple=(vec3(noise(w+off.xyy),noise(w+off.yxy),noise(w+off.yyx))-h0)*90.;
  n=normalize(n+.113*ripple+.027*vec3(j,noise1,h0));
  tint=vec3(.906,.891,1.);
 #elif STUDY==1
  liquid=band(.381,.593,.081,u+.11*j)+band(.841,.956,.036,u+.058*j)*smoothstep(0.,.042,1.-u);
  tint=vec3(.21,.91,.96);
  facet=.11*pow(.5+.5*sin(42.*a+u*TAU*18.+j*4.),4.);
 #elif STUDY==2
  liquid=1.;
  tint=vec3(.98,.665,.289);
 #elif STUDY==3
  liquid=1.;
  tint=vec3(1.,.966,.84);
 #else
  liquid=band(.237,.432,.064,u+j*.082)+band(.572,.81,.062,u+.082*j);
  liquid*=smoothstep(0.,.056,min(fract(2.*u),1.-fract(2.*u)));
  tint=vec3(1.,.5,.57);
  facet=pow(.5+.5*sin(130.*a-u*TAU*30.),4.)*.094;
 #endif
 n=normalize(n);
 float facing=sat(n.z);
 edge=pow(1.-facing,2.);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 vec3 refl=studio(r);
 vec3 spec=highlights(n);
 vec3 metal=refl*(.88+.12*n.y)+spec*.78;
 vec3 col;
 #if STUDY==2
   float etch=pow(.5+.5*sin(120.*a+TAU*12.*u),4.);
   vec3 gold=metal*(.87+.14*etch)*tint+vec3(.22,.091,.018);
   vec3 onyx=vec3(.055,.048,.045)+metal*.21+spec*.14;
   col=mix(gold,onyx,smoothstep(.42,.6,v+j*.47+.1*sin(a*5.)));
   col+=tint*.52*pow(sat(1.-abs(sin(7.*a+u*TAU*4.))*.94),9.);
 #elif STUDY==3
   float keylight=.46+.39*dot(key,n)+.17*n.z;
   vec3 porcelain=tint*(.53+.49*keylight)+.098*refl+spec*.4;
   col=mix(porcelain,vec3(.054,.18,.071)+refl*vec3(.16,.28,.14)+vec3(.28,.33,.13)*keylight,v*.98);
   col+=pow(.5+.5*cos(12.*a+u*TAU*8.),22.)*vec3(.27,.18,.044)*.48;
 #else
   vec3 rd=refract(vec3(0.,0.,-1.),n,.69);
   vec2 delta=rd.xy*(1.44+facing*.81)/uSpan*vec2(resolution.y/resolution.x,1.);
   vec2 refracted=uv+delta+vec2(j,-j)*.012;
   vec3 through=texture2D(under,refracted).rgb;
   through.r=mix(through.r,texture2D(under,refracted+delta*.073).r,.56);
   through.b=mix(through.b,texture2D(under,refracted-delta*.047).b,.6);
   vec3 back=studio(normalize(vec3(-r.x,r.y+.2,-r.z)));
   float fres=.082+.84*pow(1.-facing,2.55);
   float scatter=j*.082+facet*.226;
   vec3 glass=mix(through*(.85+.16*noise1),back,.16+.23*edge);
   glass=mix(glass,glass*tint,.57)+scatter*tint;
   glass+=back*.11*smoothstep(.052,.56,1.-facing);
   glass=mix(glass,refl,fres);
   glass+=spec*.56+vec3(.87,.9,1.)*facet*.26;
   glass+=.23*tint*pow(sat(1.-abs(facing-.28)*3.),3.);
   #if STUDY==0
    glass*=vec3(.936,.949,.98);
    glass+=.074*refl+vec3(.027,.031,.054);
    // Objects just below the surface bend less than distant surroundings.
    float gap=(texture2D(sd,uv).x-gl_FragCoord.z)*30.;
    float nearSurface=(1.-smoothstep(.09,.78,gap))*smoothstep(.29,.64,facing);
    vec3 submerged=texture2D(under,uv).rgb;
    glass=mix(glass,submerged*vec3(.86,.79,.85)+glass*.28+spec*.24+facet*.17,.71*nearSurface);
    metal+=vec3(.041,.032,.053);
    metal=mix(metal,metal*vec3(.369,.127,.06),v);
   #elif STUDY==1
    glass+=.079*tint+facet*tint;
    metal=metal*vec3(.63,.92,.93)*.51+vec3(.29,.48,.49)*(.81+.43*n.y);
   #else
    vec3 film=.5+.5*cos(vec3(0.,2.,4.)+18.*facing+j*7.);
    glass+=film*.17+vec3(.17,.02,.09);
    metal=metal*vec3(1.,.6,.68)+.07;
   #endif
   col=mix(glass,metal,liquid);
 #endif
 vec3 shoulder=max(col-.86,0.);
 col=min(col,.86)+.14*(1.-exp(-shoulder*6.75));
 gl_FragColor=vec4(col,1.);
}
`
export function makeShell(k, uniforms, low) {
  const mat = new T.ShaderMaterial({
    uniforms,
    defines: { STUDY: k },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
  })
  const group = new T.Group()
  for (let i = 0; i < (k === 4 ? 2 : 1); i++) {
    const geometry = new T.PlaneGeometry(1, 1, low ? 296 : 640, low ? 42 : 88)
    if (i === 1) geometry.translate(0, 0, 1)
    const mesh = new T.Mesh(geometry, mat)
    mesh.frustumCulled = false
    group.add(mesh)
  }
  return group
}
