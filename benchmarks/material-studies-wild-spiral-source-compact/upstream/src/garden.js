import * as T from 'three'
import * as shapes from './shapes.js'
import { TAU, random } from './paths.js'
import { common, space, studio } from './common.js'

const head = `
varying vec3 vN,vView,vSeed;
varying vec2 vUv;
varying vec3 pos;
varying float vPart,vKey;
`
const vertex =
  common +
  space +
  head +
  `
attribute vec4 root;
attribute vec4 traits;
attribute float part;
void main(){
 float u=root.x,angle=root.y,scale=root.z,seed=root.w;
 float s=follow(u);
 float loop=phase*TAU;
 float tick=loop*5.+seed*91.;
 Axis f=frame(s,u);
 vec3 normalDir=axisDir(f,angle);
 #if STUDY==2
  normalDir=normalize(cos(angle)*.23*f.n+sin(angle)*f.b);
 #endif
 vec3 side=cross(normalDir,f.tangent);
 vec3 base=f.origin+radial(f,s,u,angle);
 float wavefront=sin(5.*loop+u*TAU*6.+sin(angle+2.*loop)*.7+seed*1.6);
 float grow=.778+.174*wavefront+.144*sin(loop*2.+u*41.+seed*13.);
 float influence=tension(base);
 float wind=sin(4.*s*TAU+loop*11.+angle)*.19+.29*influence;
 vec3 stem=safeUnit(normalDir+(traits.y+wind)*f.tangent+traits.z*side);
 vec3 U=normalize(cross(stem,side)),V=cross(stem,U);
 float spin=seed*TAU;
 float len=traits.x*grow;
 vec3 p=position;
 vec3 n=normal;
 vec3 origin=base;
 vSeed=vec3(seed,traits.w,u);
 vPart=part;vUv=uv;
 vKey=dot(normalDir,normalize(vec3(.22,.44,.78)));
 #ifdef BALL
   // Droplets almost merge with the meniscus, then lift free of the surface.
   float wave=.043*sin(tick*1.8+s*TAU*4.);
   float lift=traits.x+wave+influence*.27;
   if(traits.w>.5)lift+=.27*sin(tick*1.6)+.4*influence;
   origin+=normalDir*lift;
   p*=scale*(.94+.09*sin(tick*2.));
 #elif defined(STALK)
   p.xy*=max(.32,scale*5.);
   p.z=p.z*(len+.127)-.127;
 #elif defined(BUD)
   p.xy*=scale;
   p.z=p.z*(len+.065)-.065;
   p.y+=.067*wavefront*sq(p.z);
 #elif defined(BLOOM)
   origin+=stem*len;
   p*=scale*(.625+.375*grow);
   p.xy*=.93+.084*wavefront;
   p.z+=length(p.xy)*(.58*(1.-grow)+.32*influence);
 #elif defined(LEAF)
   p*=scale;
   origin+=stem*len;
   p.yz=turn(.41*sin(2.*tick)+influence*.57)*p.yz;
 #elif defined(FIBER)
   float h=max(0.,p.z);
   float reach=traits.x*(.84+.16*sin(tick*1.6+s*TAU*3.));
   float a=1.37*sin(TAU*5.*s+phase*TAU*3.+1.83*h)+.22*sin(tick*2.2);
   p.xy*=scale*(1.+influence);
   p.z=p.z*reach-.035;
   p.x+=h*h*(a*.38+.22+influence)*reach;
   p.y+=h*h*(.27*cos(a*3.+s*TAU*4.+loop*8.))*reach;
   spin=0.;
 #elif defined(GEM)
   p.xy*=scale;
   p.z=p.z*traits.x*(grow+influence*.42)-.044;
 #elif defined(MOTH)
   float lift=traits.x;
   #ifdef FLY
     lift+=.367*sin(tick*1.)+.48*influence;
     origin+=f.tangent*.43*cos(tick*1.8);
     spin+=tick*.8;
   #endif
   float flap=sign(p.x)*(.55+.66*sin(tick*4.6+12.*u+sin(tick))+.3*influence);
   if(part<1.5){
     p.xz=turn(flap)*p.xz;
     n.xz=turn(flap)*n.xz;
   }
   p*=scale;
   origin+=normalDir*lift;
 #elif defined(PETAL)
   origin+=normalDir*(traits.x+.35*sin(tick*.8)+influence*.63);
   origin+=side*.32*sin(tick*1.6);
   p*=scale;
   spin+=tick;
   p.yz=turn(tick*1.4)*p.yz;
   n.yz=turn(tick*1.4)*n.yz;
 #endif
 p.xy=turn(spin)*p.xy; n.xy=turn(spin)*n.xy;
 vec3 world=origin+U*p.x+V*p.y+stem*p.z;
 vN=normalize(normalMatrix*(U*n.x+V*n.y+stem*n.z));
 pos=world;
 vView=(modelViewMatrix*vec4(world,1.)).xyz;
 gl_Position=projectionMatrix*vec4(vView,1.);
}
`
const fragment =
  common +
  studio +
  head +
  `
void main(){
 vec3 n=normalize(vN);
 if (n.z<0.) n=-n;
 vec3 col;
 float seed=vSeed.x;
 float u=vUv.x,v=vUv.y;
 float ndl=dot(n,key);
 float soft=.65+.35*ndl;
 float edge=pow(1.-sat(n.z),3.);
 #ifdef BALL
   vec3 refl=studio(reflect(vec3(0.,0.,-1.),n));
   vec3 h=highlights(n);
   #if STUDY==0
    col=.06+refl*vec3(1.,.93,1.)*.98+h;
    if(vSeed.y<.04)col=mix(col,bg2,.39);
   #elif STUDY==1
    col=vec3(.15,.74,.79)*(.52+edge)+refl*.46+h;
    col+=vec3(.31,1.,.99)*(.72+.34*sin(seed*12.+phase*TAU*4.))*smoothstep(.62,.9,seed);
   #elif STUDY==2
    col=refl*vec3(1.,.616,.22)+h+vec3(.32,.175,.04);
   #elif STUDY==3
    col=mix(vec3(.4,.53,.16),refl,.41+edge*.35)+h;
   #elif STUDY==4
    col=vec3(.55,.26,.26)+refl*vec3(.72,.58,.61)+h;
   #endif
 #elif defined(STALK)
   col=mix(vec3(.17,.086,.023),vec3(.562,.494,.11),seed)*soft;
   #if STUDY==3
    col=mix(vec3(.03,.24,.061),vec3(.44,.59,.05),seed)*soft;
   #endif
 #elif defined(BUD)
   col=mix(vec3(.18,.057,.016),vec3(.688,.514,.129),seed)*soft;
   if(vPart>.5){
    col=mix(vec3(.44,.012,.026),vec3(.956,.422,.074),seed)*(.71+.35*ndl);
    col+=highlights(n)*.51+.19*edge;
   }
 #elif defined(BLOOM) || defined(PETAL)
   vec3 dark,light;
   #if STUDY==3
    dark=vec3(.93,.64,.08);light=vec3(1.1,1.08,.963);
   #else
    dark=vec3(.26,.012,.04);
    light=mix(vec3(.97,.026,.133),vec3(1.26,.429,.067),smoothstep(.19,.79,seed));
    if(seed>.87)light=vec3(1.24,.19,.255);
   #endif
   float stria=.55+.45*sin(82.*u+sin(v*7.+seed*3.)*1.6);
   float veins=.049*stria+.031*sin(153.*u+v*5.);
   float fold=smoothstep(.07,.7,v+veins);
   col=mix(dark,light,.32+.68*fold);
   col*=.669+.43*abs(ndl)+veins;
   col+=pow(max(0.,ndl),7.)*vec3(.09,.072,.065);
   col+=.14*edge*light+.13*light*smoothstep(.89,1.,v);
   if(vPart>.5) {
    #if STUDY==3
     col=mix(vec3(1.,.52,.021),vec3(1.,.866,.1),hash(floor(pos*124.)))*soft;
    #else
     col=vPart>2.5 ? vec3(1.,.66,.12)*soft:vec3(.12,.049,.013)*soft;
    #endif
   }
 #elif defined(LEAF)
   float rib=pow(max(0.,1.-abs(u-.5)*2.),44.);
   float veins=pow(.5+.5*sin(v*61.-abs(u-.5)*12.),9.);
   vec3 leaf=mix(vec3(.04,.205,.039),vec3(.53,.753,.105),seed);
   col=leaf*(.65+.27*ndl+.15*v+veins*.12)+vec3(.12,.16,.021)*(rib+.31*veins);
   col+=.14*highlights(n);
 #elif defined(FIBER)
   float surge=.5+.5*sin(phase*TAU*10.-13.*v+vSeed.z*27.);
   vec3 teal=mix(vec3(.005,.20,.24),vec3(.08,.985,.769),pow(v,1.6));
   col=mix(teal,vec3(.57,.57,1.)*(.34+v),smoothstep(.76,.86,seed));
   col*=.65+.36*soft+.38*surge;
   if(vPart>.5)col=vec3(.41+.48*seed,1.,1.)*(.91+.28*surge);
 #elif defined(GEM)
   vec3 N=normalize(cross(dFdx(vView),dFdy(vView)));
   vec3 k=studio(reflect(vec3(0.,0.,-1.),N));
   float rim=1.-smoothstep(.006,.042,min(u,1.-u));
   col=seed<.71 ? vec3(.032,.026,.027)+k*.215 : k*vec3(1.,.65,.29)+vec3(.22,.116,.034);
   col+=mix(vec3(.14,.111,.1),vec3(.68,.37,.117),seed)*rim;
   col+=highlights(N)*.73;
 #elif defined(MOTH)
   float vein=pow(.5+.5*sin(u*42.+sin(v*6.)*.73),13.);
   float trim=smoothstep(.74,.91,v);
   vec3 silk=mix(vec3(.83,.058,.219),vec3(1.42,.83,.684),seed);
   col=mix(vec3(.179,.012,.095),silk,smoothstep(.02,.7,v));
   col=mix(col,vec3(.17,.026,.085),trim*.95);
   col=mix(col,vec3(.94,.57,.61),.41*vein+smoothstep(.966,.986,v)*.48);
   float spot=length((vec2(u,v)-vec2(.63,.68))*vec2(1.,1.4));
   if(spot<.139)col=spot<.087?vec3(.11,.015,.09):vec3(.959,.674,.343);
   if(vPart>1.5)col=vec3(.21,.048,.034);
   col=col*(.75+.48*abs(ndl))+.31*edge*silk;
 #else
   col=vec3(.5);
 #endif
 gl_FragColor=vec4(col*(.93+.12*vKey),1.);
}
`

export function makeGarden(k, uniforms, low) {
  const group = new T.Group(),
    r = random(4923 + k),
    rows = {}
  function add(type, u, a, scale, seed, h, lean = 0, tilt = 0, t = 0) {
    const row = rows[type] ?? (rows[type] = [[], []])
    row[0].push(u, a, scale, seed)
    row[1].push(h, lean, tilt, t)
  }
  function instances(type, g) {
    const [roots, traits] = rows[type]
    const geo = new T.InstancedBufferGeometry()
    geo.index = g.index
    for (const key in g.attributes) geo.setAttribute(key, g.attributes[key])
    if (!g.attributes.part)
      geo.setAttribute('part', new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1))
    geo.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(roots), 4))
    geo.setAttribute('traits', new T.InstancedBufferAttribute(new Float32Array(traits), 4))
    const defs = { STUDY: k, [type]: 1 }
    if (type === 'FLY') defs.MOTH = 1
    const mat = new T.ShaderMaterial({
      uniforms,
      defines: defs,
      vertexShader: vertex,
      fragmentShader: fragment,
      side: T.DoubleSide,
    })
    const m = new T.Mesh(geo, mat)
    m.frustumCulled = false
    group.add(m)
  }
  const zones = [
    [[0.488, 0.757]],
    [
      [0.052, 0.414],
      [0.62, 0.847],
    ],
    [
      [0.275, 0.562],
      [0.793, 0.938],
    ],
    [
      [0.04, 0.455],
      [0.621, 0.859],
    ],
    [
      [0.026, 0.306],
      [0.638, 0.873],
    ],
  ][k]
  const zone = () => {
    const [x, y] = zones[Math.floor(r(0, zones.length))]
    return r(x, y)
  }
  if (k === 0 || k === 3) {
    const count = k === 0 ? (low ? 610 : 810) : 360
    for (let i = 0; i < count; i++) {
      const u = zone(),
        angle = ((i * 2.39996) % TAU) + r(-0.31, 0.31)
      const big = i < count * 0.325
      const scale = big ? r(0.091, 0.181) : r(0.037, 0.106)
      const h = (big ? r(0.177, 0.37) : r(0.053, 0.219)) + (k === 3 ? 0.092 : 0)
      const seed = r(),
        lean = r(-0.53, 0.53),
        tilt = r(-0.56, 0.56)
      add('BLOOM', u, angle, scale, seed, h, lean, tilt)
      add('STALK', u, angle, scale, seed, h, lean, tilt)
    }
    if (k === 0)
      for (let i = 0; i < 47; i++) {
        const u = r(0.06, 0.232),
          angle = r(0, TAU),
          h = r(0.18, 0.405)
        add('BLOOM', u, angle, r(0.062, 0.126), r(), -h, 0.24, 0.3)
        add('STALK', u, angle, 0.065, r(), -h, 0.24, 0.3)
      }
    for (let i = 0; i < (k === 0 ? 51 : 69); i++)
      add('PETAL', r() < 0.55 ? zone() : r(), r(0, TAU), r(0.037, 0.127), r(), r(0.35, 1.19))
    if (k === 0) {
      const bud = random(2917)
      for (let i = 0; i < (low ? 910 : 1630); i++) {
        const u = bud(0.495, 0.759),
          a = bud(0, TAU)
        add('BUD', u, a, bud(0.08, 0.242), bud(), bud(0.051, 0.293), bud(-0.79, 0.79), bud(-0.45, 0.45))
      }
      instances('BUD', shapes.sprig())
      for (let i = 0; i < 10; i++) {
        const u = 0.063 + i * 0.0178,
          angle = -1.5 + 0.31 * Math.sin(u * 25) + bud(-0.43, 0.43)
        const h = bud(-0.345, -0.228),
          size = bud(0.126, 0.187),
          color = bud(0.17, 0.805)
        add('BLOOM', u, angle, size, color, h, 0.19, 0.06)
        add('STALK', u, angle, 0.061, color, h, 0.19, 0.06)
      }
    }
    instances('BLOOM', shapes.corolla(k === 3, low))
    instances('STALK', shapes.filament())
    instances('PETAL', shapes.petal())
  }
  if (k === 3) {
    for (let i = 0; i < 1330; i++)
      add('LEAF', zone(), i * 2.399, r(0.182, 0.576), r(), r(0, 0.11), r(-0.8, 0.8), r(-0.3, 0.4))
    instances('LEAF', shapes.leaf())
  }
  if (k === 1) {
    for (let i = 0; i < (low ? 1640 : 2980); i++) {
      let u = zone(),
        a = i * 2.39996
      const h = (0.72 + 0.29 * Math.sin(81 * u + a * 2)) * r(0.23, 1.18)
      add('FIBER', u, a, r(0.37, 0.79), r(), h, r(-0.21, 0.21), r(-0.14, 0.14))
    }
    instances('FIBER', shapes.antenna())
  }
  if (k === 2) {
    for (let i = 0; i < 1620; i++) {
      const u = zone(),
        s = r() ** 3
      add('GEM', u, i * 2.399, 0.169 + s * 0.48, r(), 0.127 + s * 0.731, r(-0.61, 0.61), r(-0.79, 0.79))
    }
    instances('GEM', shapes.crystal())
  }
  if (k === 4) {
    for (let i = 0; i < 273; i++)
      add('MOTH', zone(), i * 2.4, r(0.105, 0.308), r(), r(0.051, 0.23), r(-0.53, 0.53), r(-0.39, 0.39))
    for (let i = 0; i < 39; i++)
      add('FLY', r(), r(0, TAU), r(0.114, 0.321), r(), r(0.59, 1.14), 0.36, 0.15)
    instances('MOTH', shapes.moth(low))
    instances('FLY', shapes.moth(low))
  }
  if (k === 0) {
    for (let i = 0; i < (low ? 860 : 1930); i++) {
      const u = r() < 0.66 ? r(0.704, 0.852) : r(0.48, 0.754)
      const a = r(0, TAU),
        s = 0.012 + r() ** 4.2 * 0.093
      add('BALL', u, a, s, r(), r(-0.029, 0.172) - s * 0.32, 0, 0, 0.3)
    }
  }
  for (let i = 0; i < (low ? 870 : 1800); i++) {
    const u = k === 0 && r() < 0.63 ? r(0.636, 0.941) : r()
    const float = i % 11 === 0,
      inside = i % 3 === 0
    const h = float ? r(0.13, 0.918) : inside ? r(-0.48, -0.03) : r(-0.074, 0.093)
    const scale = 0.007 + Math.pow(r(), 4.3) * (float ? 0.081 : inside ? 0.049 : 0.08)
    add('BALL', u, TAU * r(), scale, r(), h, 0, 0, float ? 1 : inside ? 0 : 0.21)
  }
  instances('BALL', new T.SphereGeometry(1, low ? 7 : 10, low ? 5 : 7))
  return group
}
