import * as T from 'three'
import {compact,pi,tau,cos,sin,vec,mat,basic,mesh,group,ball,bead,patch,tube,batch,clamp,smooth,random,curve} from './form.js'
import {fibers} from './fur.js'
import {starburst} from './sparkle.js'

const rand=random(8244)
const dark=mat(0x29121a,.39,.07),brow=mat(0x772213,.66),white=basic(0xfff7dc,1.56)
const blush=mat(0xef7861,.47,.02)
function whisker(p,m,points,r,n=13){
  const path=curve(points),g=new T.TubeGeometry(path,n,1,5,false)
  const pos=g.attributes.position
  const a=vec(),q=vec()
  for(let i=0;i<=n;i++){
    path.getPointAt(i/n,a)
    for(let j=0;j<=5;j++){
      const index=i*6+j
      q.fromBufferAttribute(pos,index).sub(a).multiplyScalar(r*(1-.935*(i/n)**1.43)).add(a)
      pos.setXYZ(index,q.x,q.y,q.z)
    }
  }
  g.computeVertexNormals()
  return mesh(p,g,m)
}

function fineHair(parent){
  const vertices=[],along=[],widths=[],indices=[]
  function strand(points,width,n){
    const path=curve(points)
    const p=vec(),dir=vec()
    const base=vertices.length/3
    for(let i=0;i<=n;i++){
      const t=i/n
      path.getPoint(t,p)
      path.getTangent(t,dir)
      for(const side of [-1,1]){
        vertices.push(p.x,p.y,p.z)
        along.push(dir.x,dir.y,dir.z)
        widths.push(side*(1-.944*t**1.53)*width,side)
      }
      const j=base+i*2
      if(i<n)indices.push(j,j+1,j+2,j+2,j+1,j+3)
    }
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geo.setAttribute('along',new T.Float32BufferAttribute(along,3))
    geo.setAttribute('breadth',new T.Float32BufferAttribute(widths,2))
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{height:{value:1080}},
      vertexShader:`
        uniform float height;
        attribute vec3 along;
        attribute vec2 breadth;
        varying vec2 mask;
        void main(){
          vec3 pos=(modelViewMatrix*vec4(position,1.)).xyz;
          vec3 tang=mat3(modelViewMatrix)*along;
          vec2 offset=normalize(vec2(-tang.y,tang.x)+vec2(.0001));
          float pixel=max(.00001,-2.*pos.z/(height*projectionMatrix[1][1]));
          float thickness=abs(breadth.x)*length(tang);
          float extent=thickness+pixel*.82;
          pos.xy+=offset*breadth.y*extent;
          mask=vec2(breadth.y,clamp(1.61*thickness/extent,0.,1.));
          gl_Position=projectionMatrix*vec4(pos,1.);
        }`,
      fragmentShader:`
        varying vec2 mask;
        void main(){
          gl_FragColor=vec4(1.31,1.016,.724,(1.-smoothstep(.064,1.,abs(mask.x)))*mask.y);
        }`
    })
    const groom=mesh(parent,geo,material)
    groom.renderOrder=5
    groom.layers.set(1)
    const buffer=new T.Vector2()
    groom.onBeforeRender=renderer=>{
      material.uniforms.height.value=renderer.getRenderTarget()?.height??renderer.getDrawingBufferSize(buffer).y
    }
  }
  return {strand,finish}
}

function skull(h) {
  return .49*(1+.118*Math.exp(-((h+.282)**2)*8.64)-.145*smooth(.38,.93,-h))
}
function front(x,y) {
  const h=y/.402
  const side=Math.abs(x)
  const z=Math.sqrt(Math.max(0,1-h*h-(x/skull(h))**2))
  const bump=(u,v,w,d)=>Math.exp(-(((side-u)/w)**2+((y-v)/d)**2))
  const brows=.055*bump(.219,.127,.144,.065)
  const socket=.062*bump(.197,.042,.101,.082)
  const cheeks=.065*bump(.242,-.084,.178,.124)
  const nose=.113*bump(0,-.091,.084,.162)+.032*bump(0,-.143,.211,.121)
  return .417*z+(brows-socket+cheeks+nose)*smooth(0,.44,z)
}
function eyeball(p,d,f){
  const angle=.171
  const x=d*.197,y=.042
  const pivot=group(p,x,y,front(x,y)-.004)
  pivot.rotation.order='YXZ'
  pivot.rotation.y=d*.352
  pivot.rotation.z=d*angle
  const opening=group(pivot)
  const almond=(u,v,o)=>{
    const a=2*u-1
    const cap=Math.max(0,1-a*a)**.746
    const h=(v-.45)*.141*cap
    const cornea=Math.sqrt(Math.max(.001,.0122-(a*.1)**2-h*h))
    o.set(a*.105,h,cornea-.049)
  }
  const lid=patch(opening,dark,(u,v,o)=>{
    almond(u,v,o)
    o.x*=1.073
    o.y=o.y*1.117+.001
    o.z-=.004
  },32,12)
  lid.material.side=T.DoubleSide
  const iris=new T.ShaderMaterial({
    uniforms:{pupil:{value:.56},aim:{value:new T.Vector2()},sideSign:{value:d}},
    vertexShader:`
    varying vec3 local;
    varying vec3 n;
    varying vec3 eye;
    void main(){
      local=position;
      n=normalize(normalMatrix*normal);
      vec4 mv=modelViewMatrix*vec4(position,1.);
      eye=-mv.xyz;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`
      varying vec3 local;
      varying vec3 n;
      varying vec3 eye;
      uniform float pupil;
      uniform float sideSign;
      uniform vec2 aim;
      float hash(float x){return fract(sin(x*25.7821)*4352.5589);}
      float spot(vec2 v,vec2 c,vec2 r){return 1.-smoothstep(.72,1.,length((v-c)/r));}
      void main(){
        vec2 uv=local.xy/.092;
        vec2 q=uv-aim;
        float r=length(q);
        float angle=atan(q.y,q.x);
        float striation=hash(floor(angle*81.))*.39+hash(floor(angle*54.))*.26+.23*sin(angle*132.+r*5.);
        float irisEdge=1.-smoothstep(.806,1.124,r);
        float glitter=(.37-.57*q.y+.37*striation+.12*sin(angle*32.));
        vec3 iris=mix(vec3(.051,.081,.017),vec3(.572,.699,.174),glitter+.1);
        iris=mix(iris,vec3(.779,.377,.036)*(.67+.42*striation),1.-smoothstep(.39,.69,r+.071*striation));
        iris+=vec3(.133,.27,.15)*(1.-smoothstep(.0,.149,abs(r-.76)))*(.4-.58*uv.y);
        vec2 mask=q/vec2(.074+.627*pupil*pupil,.783+.116*pupil);
        float edge=length(mask)+.13*abs(mask.y)*abs(mask.x);
        float blackEye=1.-smoothstep(.914,1.056,edge);
        vec3 black=mix(vec3(.001,.002,.003),vec3(.008,.015,.022),uv.y+.5);
        vec3 col=mix(iris,black,blackEye);
        col*=.154+.846*irisEdge;
        col*=1.-.779*smoothstep(.22,.764,uv.y+.51*uv.x*uv.x);
        float fres=pow(max(0.,1.-max(0.,dot(normalize(n),normalize(eye)))),2.);
        col+=vec3(.022,.048,.077)*smoothstep(.07,.82,uv.y);
        col+=vec3(.086,.126,.137)*fres;
        vec2 pane=(uv-vec2(-.21,.337)+aim*.19)*vec2(2.05,3.54);
        pane.y+=.21*pane.x*pane.x;
        float moon=(1.-smoothstep(.69,.98,length(pane)))*smoothstep(.021,.06,abs(pane.x))*smoothstep(.021,.084,abs(pane.y));
        col+=vec3(.057,.12,.241)*moon;
        float wet=1.-smoothstep(.004,.072,abs(length(uv*vec2(.86,1.38))-.895));
        col+=vec3(.25,.136,.038)*wet*smoothstep(.25,.652,-uv.y);
        vec2 glint=uv+vec2(.045*sideSign,0.);
        float w=spot(glint,vec2(-.321,.317),vec2(.119,.132));
        w+=spot(glint,vec2(-.128,.391),vec2(.047,.06));
        w+=spot(glint,vec2(.436,-.276),vec2(.048,.047))*.62;
        col+=vec3(1.,.945,.794)*w*1.842;
        col+=vec3(.065,.128,.21)*exp(-25.*dot(glint-vec2(-.29,.34),glint-vec2(-.29,.34)));
        col+=vec3(.56,.221,.042)*exp(-72.*dot(glint-vec2(.43,-.29),glint-vec2(.43,-.29)));
        gl_FragColor=vec4(col,1.);
      }`
  })
  const globe=patch(opening,iris,almond,compact?28:36,compact?15:19)
  globe.castShadow=false
  const fold=group(pivot)
  for(const s of [-1,1]){
    const path=[]
    for(let i=0;i<15;i++){
      const pt=vec()
      almond(i/14,s>0?1:0,pt)
      path.push([pt.x*1.105,pt.y*1.11,pt.z+.001])
    }
    whisker(fold,s>0?dark:brow,d>0?path:path.reverse(),s>0?.009:.004,22)
  }
  const closing=patch(pivot,f.honey,(u,v,o)=>{
    almond(u,v,o)
    o.x*=1.06;o.y*=1.06;o.z-=.006
  },18,9)
  const crease=group(pivot)
  whisker(crease,dark,[[-d*.097,-.006,.032],[-d*.021,-.021,.067],[d*.064,-.013,.064],[d*.142,.031,.011]],.009,19)
  return (gazeX,gazeY,size,blink,worry)=>{
    iris.uniforms.pupil.value=size
    iris.uniforms.aim.value.set(clamp(gazeX*.129-d*.039,-.202,.202),clamp(gazeY*.105,-.121,.119))
    opening.scale.y=fold.scale.y=Math.max(.008,(1-blink*.996)*(1-.131*worry))
    opening.position.y=fold.position.y=-blink*.016-.004*worry
    opening.visible=fold.visible=blink<.929
    closing.visible=blink>.063
    crease.visible=blink>.824
  }
}
function ear(p,d,f) {
  const g=group(p,d*.311,.176,-.04)
  const form=(u,v,o)=>{
    const a=-tau*u
    const width=.21*(1-v)**.773*(.811+.195*smooth(0,.207,v))+.0021
    const height=.405*v-.018*cos(a)*cos(a)*(1-v)
    o.set(cos(a)*width+d*(v*.099-.019*sin(v*pi)),height,sin(a)*width*.612-.012*v+.035-.081*Math.max(0,sin(a))**4*sin(v*pi))
  }
  const ear=patch(g,f.honey,form,compact?31:43,compact?17:23)
  ear.material.side=T.DoubleSide
  f.shells(ear,.019,compact?3:4)
  const inner=mat(0xc8644f,.817,.021,{side:T.DoubleSide,vertexColors:true})
  const pad=patch(g,inner,(u,v,o)=>{
    const width=.125*(1-v)**.739+.003,dx=(u*2-1)*width,y=v*.248+.071
    const size=.21*(1-y/.38)**.823+.0021
    const z=.043+Math.sqrt(Math.max(.000008,size*size-dx*dx))*.615+.003-y*.031-.069*sin(y/.405*pi)*(1-(dx/(width+.0001))**2)**2
    o.set(dx+d*(y*.261-.019*sin(y/.38*pi)),y,z)
  },22,22)
  const colors=[]
  for(let j=0;j<=22;j++)for(let i=0;i<=22;i++){
    const k=.287+.58*j/22+.79*(i/11-1)**2+.083*cos(i*2.761+j*.27)
    colors.push(k,k*(.61+.28*j/22),k*.812)
  }
  pad.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const tuft=group(g)
  for(const s of [-1,1]){
    const ridge=[]
    for(let i=0;i<17;i++){
      const v=i/16,y=.067+v*.266
      const x=(.125*(1-v)**.727+.009)*s
      const w=.21*(1-y/.38)**.823+.002
      const z=.042+Math.sqrt(Math.max(.00001,w*w-x*x))*.615-y*.03
      ridge.push([x+d*(y*.261-.019*sin(y/.38*pi)),y,z])
    }
    whisker(tuft,f.honey,ridge,.015,31)
    for(let i=0;i<28;i++){
      const a=ridge[Math.floor(rand(0,12))]
      whisker(tuft,i%5?f.honey:f.cream,[
        a,[a[0]-s*.013,a[1]+.027,a[2]+.014],[a[0]-s*rand(.017,.044),a[1]+rand(.029,.086),a[2]+.006]
      ],rand(.001,.0035),5)
    }
  }
  for(let i=0;i<33;i++){
    const x=rand(-.12,.112),h=rand(.081,.182)
    const z=.144-x*x*1.99
    whisker(tuft,i%4?f.cream:f.honey,[[x,.012,z],[x*.86+d*.018,.051,z+.024],[x*.66+.071*d,h,z-.003]],rand(.0012,.0038),5)
  }
  batch(tuft)
  return g
}
function faceForm(u,v,out) {
  const a=(u-.5)*tau,b=(v-.5)*pi
  const h=sin(b)
  const x=skull(h)*sin(a)*cos(b)
  const y=.402*h
  const z=cos(a)>0?front(x,y):.434*cos(a)*cos(b)
  out.set(x,y,z)
}
export function portrait(parent,f) {
  const head=group(parent)
  const face=patch(head,f.face,faceForm,compact?58:112,compact?39:72)
  f.shells(face,.021,compact?3:5)
  fibers(head,faceForm,f.face,compact?9800:32800,.023)
  const ears=[ear(head,-1,f),ear(head,1,f)]
  const eyes=[eyeball(head,-1,f),eyeball(head,1,f)]
  const features=group(head)
  const jaw=ball(head,f.cream,-.002,-.253,.322,.172,.095,.15)
  f.shells(jaw,.076,3)
  const nosePink=new T.MeshPhysicalMaterial({color:0xc06351,roughness:.478,sheen:.193,sheenColor:0xffc7ba,clearcoat:.125})
  const nose=new T.Shape()
  nose.moveTo(0,-.042);nose.bezierCurveTo(-.016,-.043,-.034,-.004,-.063,.002)
  nose.bezierCurveTo(-.083,.022,-.072,.043,0,.039);nose.bezierCurveTo(.072,.043,.083,.022,.063,.002)
  nose.bezierCurveTo(.034,-.004,.016,-.043,0,-.042)
  const n=mesh(features,new T.ExtrudeGeometry(nose,{depth:.021,bevelSize:.006,bevelThickness:.014,bevelSegments:4}),nosePink,0,-.121,.533)
  n.rotation.x=-.19
  bead(features,blush,0,-.099,.57,.031,.01,.004)
  bead(features,white,-.016,-.101,.575,.007,.002,.002)
  tube(features,dark,[[0,-.151,.553],[0,-.186,.541],[0,-.216,.515]],.0048,9)
  const whiskers=group(head)
  const groom=fineHair(whiskers)
  for(const d of [-1,1]){
    const cheek=ball(head,f.cream,d*.106,-.169,.398,.171,.112,.145)
    f.shells(cheek,.091,4)
    cheek.rotation.z=-d*.125
    bead(features,dark,d*.046,-.122,.567,.016,.009,.005).rotation.z=d*.624
    whisker(features,brow,[[d*.031,-.127,.568],[d*.045,-.118,.57],[d*.059,-.119,.566],[d*.073,-.114,.554]],.006,9)
    whisker(features,dark,[[0,-.211,.516],[d*.047,-.241,.494],[d*.109,-.256,.48],[d*.169,-.249,.465],[d*.215,-.225,.43]],.006,17)
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const x=.105+.035*i+.014*j,y=-.137-.033*j-.004*i
      const z=.41+.134*Math.sqrt(clamp(1-((x-.111)/.157)**2-((y+.172)/.109)**2))
      bead(features,brow,x*d,y,z,.005,.003,.003)
    }
    for(let k=0;k<11;k++){
      const x=d*(.159+rand(.0,.061)),y=-.124-k*.009
      const end=rand(.614,.87),lift=.14-k*.033+rand(-.026,.028)
      groom.strand([[x,y,.519],[d*.389,y+.04+lift*.38,.539],[d*.552,y+.048+lift*.74,.52],[d*end,y+lift,.384+rand(-.127,.127)]],rand(.00112,.00248),17)
    }
    for(let j=0;j<5;j++){
      groom.strand([[d*(.209+.017*j),.135,.338],[d*(.224+.023*j),.24,.367],[d*(.241+.064*j),.383+.03*sin(j*2.65),.313]],.00124,10)
    }
    const tuft=group(head)
    for(let i=0;i<53;i++){
      const y=rand(-.213,-.089),x=.499-(y+.09)**2*2
      const r=rand(.012,.049)
      whisker(tuft,i%3?f.honey:f.cream,[[d*(x-.051),y,.149],[d*(x-.023),y-.011,.128],[d*(x+r),y-r*.789,.096]],rand(.0016,.0031),6)
    }
    batch(tuft)
  }
  batch(features)
  groom.finish()
  const crest=group(head)
  for(let i=0;i<59;i++){
    const x=rand(-.173,.163),z=rand(-.128,.104)
    const top=.393-(x*x+z*z)*.92
    whisker(crest,i%3?f.honey:f.russet,[[x,top-.036,z],[x+.029,top+.014,z+.017],[x+.074,top+rand(.009,.027),z+.026]],rand(.0009,.0026),7)
  }
  batch(crest)
  const sparkle=starburst(head,2)
  const flarePoint=vec(),amber=new T.Color(0xffdb71),ice=new T.Color(0x64ffe6)
  function animate({x,y,blink,pupil,pin,time,worry,attention,glint}){
    for(let i=0;i<2;i++){
      const d=i*2-1
      eyes[i](x,y,pupil,blink,worry)
      const twitch=smooth(.914,1,cos(time*1.521+i*2.813))*sin(time*28.5)*.084
      ears[i].rotation.set(-.107-.696*pin+.218*attention+twitch,-d*(.138+pin*.58+.064*sin(time*1.19+i)),d*(-.182-.492*pin+.225*attention-.06*sin(time*1.62+i)+twitch))
      const flash=Math.max(glint,attention*.58)
      if(flash>0)sparkle.set(i,flarePoint.set(d*.202,.061,.446),.159*flash,attention>.2?ice:amber,(i?1.87:2.41)*flash)
    }
    sparkle.flush(glint>0||attention>.01?2:0)
    whiskers.rotation.x=.021*sin(time*3.07)+.18*pin
  }
  return {head,animate}
}
