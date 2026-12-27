import * as T from 'three'
import {paint,random,pi,tau,sin,cos,at,plane,halo,group,mat,rod} from './form.js'
import {circle,line,polygon,sparkle,grain} from './surfaces.js'

const rand=random(104)
function mountainNight(){
  return paint(2048,2048,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#051134');g.addColorStop(.24,'#0e3271');g.addColorStop(.56,'#357eb0');g.addColorStop(.72,'#95cde5');g.addColorStop(1,'#36699b')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    function haze(x,y,r,col){
      const f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,col);f.addColorStop(1,'transparent')
      c.globalCompositeOperation='lighter';circle(c,x,y,r,f);c.globalCompositeOperation='source-over'
    }
    for(let i=0;i<1300;i++){
      const x=rand(0,w),y=rand(0,h*.65),r=rand(.3,2.4)
      circle(c,x,y,r,'#cdecff')
      if(i%18===0){sparkle(c,x,y,rand(6,16),'white');haze(x,y,r*10,'#4e8daf')}
    }
    const mx=1360,my=516
    haze(mx,my,730,'#3d75b6');haze(mx,my,281,'#63bce9')
    circle(c,mx,my,101,'#edffff')
    for(let i=0;i<32;i++) {
      const a=rand(0,tau),r=rand(8,78)
      circle(c,mx+cos(a)*r,my+sin(a)*r,rand(5,20),'#85aadd1a')
    }
    function pine(x,y,size,body,snow){
      const root=rand(.56,1)
      line(c,x,y,x,y-size,Math.max(1,size*.021),body)
      for(let j=25;j>=0;j--){
        const dy=j/28,b=y-size+dy*size,k=(.013+dy*.2)*size*root
        for(const s of [-1,1]){
          const len=k*rand(.55,1.12),drop=len*rand(.3,.69),end=x+s*len
          const a=[[x,b-size*.045],[end,b+drop],[end-s*.28*len,b+.99*drop],[end-s*.18*len,b+1.27*drop],[x,b+size*.088]]
          polygon(c,a,body)
          if(snow&&rand()>.21)polygon(c,[[x,b-size*.04],[end,b+drop],[end-s*.43*len,b+drop*.85],[x+s*.21*len,b]],snow)
          if(size>240)for(let k=0;k<8;k++){
            const t=k/8
            line(c,x+s*len*t,b+t*drop,x+s*len*(t+.14),b+drop*(t+rand(.2,.8)),size*.009,body)
          }
        }
      }
    }
    for(let i=0;i<4;i++){
      const col=['#487daf','#2b578f','#174580','#132f60'][i]
      const path=[[0,h]]
      for(let x=0;x<w+10;x+=8){
        const y=935+147*i+145*sin(i*1.72+x*.004)+74*cos(x*.011+i)+rand(-15,15)
        path.push([x,y])
        if(i>0&&x%16===0)pine(x,y+30,rand(48,175),col,i>2?'#5086af':null)
      }
      polygon(c,[...path,[w,h]],col)
    }
    polygon(c,[[0,1520],[840,1410],[1500,1420],[2048,1230],[2048,h],[0,h]],'#629cca')
    for(let j=0;j<20;j++){
      const x=rand(0,w),y=rand(1300,1680),r=rand(24,92)
      c.fillStyle='#192e50';c.fillRect(x-r,y-r,2*r,r)
      polygon(c,[[x-r*1.28,y-r],[x,y-r*1.98],[x+r*1.28,y-r]],'#bae8ff')
      for(let s=-1;s<2;s++){
        const a=x+s*r*.61
        haze(a,y-r*.46,r*.65,'#ef7a36')
        c.fillStyle='#ffcb70';c.fillRect(a-r*.135,y-r*.69,r*.27,r*.41)
        line(c,a,y-r*.27,a,y-r*.71,r*.035,'#5b402c')
      }
    }
    for(let i=0;i<42;i++){
      const x=rand(-100,2148),y=rand(1630,1940)
      pine(x,y,rand(214,645),'#102e5d','#6ca9d8')
    }
    for(const [x,y,r] of [[120,2030,1670],[400,1920,1140],[615,2130,870],[1760,2000,1290],[2000,2110,1740],[1390,2160,590]])pine(x,y,r,'#071c40','#7dc0ed')
    grain(c,12)
  })
}

function cloud(p,count,attributes,uniforms,body,fragment,add=true) {
  const geo=new T.BufferGeometry(),positions=new Float32Array(count*3),aux=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    const [x,y,z,s,v,w]=attributes(i)
    positions.set([x,y,z],i*3);aux.set([s,v,w],i*3)
  }
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('dataP',new T.BufferAttribute(aux,3))
  const material=new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,blending:add?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
      uniform float time;
      uniform float pixels;
      attribute vec3 dataP;
      varying float intensity;
      void main(){
        float t=time;
        vec3 pos=position;
        float sz=dataP.x;
        intensity=1.;
        ${body}
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(sz*pixels/(-mv.z),.96,34.);
      }
    `,
    fragmentShader:`
      varying float intensity;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        if(d>1.) discard;
        ${fragment}
      }`
  })
  const o=at(p,new T.Points(geo,material))
  o.frustumCulled=false
  return o
}

export function winter(p,u,x,y,z,width,height){
  const outside=group(p,x,y,z)
  const sky=new T.MeshBasicMaterial({map:mountainNight(),color:new T.Color(.81,1.04,1.41),fog:false})
  plane(outside,sky,0,0,-1.45,width*1.37,height*1.37)
  cloud(outside,1760,()=>[rand(-width*.94,width*.94),rand(0,6),rand(-1.39,-.06),rand(.012,.068),rand(.28,.92),rand(0,6)],u,`
    pos.x+=sin(t*.72+pos.y*3.+dataP.z)*.26+sin(t*.42+dataP.z)*.29+.26*sin(t*.82);
    pos.y=3.-mod(6.-pos.y+t*dataP.y,6.);
    intensity=.59+.38*sin(1.4*t+dataP.z);
  `,`gl_FragColor=vec4(.71,1.,1.4,intensity*(1.-smoothstep(.15,1.,d))); `)
  const frost=paint(1024,1024,(c,w,h)=>{
    for(let i=0;i<26000;i++){
      const x=rand(0,w),y=rand(0,h)
      const dist=Math.min(x,w-x,y,h-y)
      if(rand()<Math.exp(-dist/29))circle(c,x,y,rand(.3,4),'#a6dbff55')
    }
    for(let i=0;i<4;i++){
      let g=c.createLinearGradient(0,0,100,0)
      g.addColorStop(0,'#d7eaff8a');g.addColorStop(1,'#c4deff00')
      c.fillStyle=g;c.fillRect(0,0,100,h)
      c.translate(w,0);c.rotate(pi/2)
    }
    const lace=random(31244)
    function frostTip(x,y,len,a,b){
      const dx=cos(a),dy=sin(a)
      line(c,x,y,x+len*dx,y+len*dy,b*.58,'#def7ff87')
      if(b<=1)return
      for(let j=1;j<=6;j++){
        const k=.127*j
        const l=len*lace(.26,.65)*(1-k)
        for(const d of [-1,1])frostTip(x+k*len*dx,y+k*len*dy,l,a+.917*d,b-1)
      }
    }
    for(let i=0;i<4;i++){
      for(let j=0;j<54;j++)frostTip(lace(0,1024),lace(-13,15),lace(22,126),lace(.62,2.51),3)
      c.translate(w,0);c.rotate(pi/2)
    }
  })
  const glass=new T.MeshBasicMaterial({map:frost,opacity:.8,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  plane(outside,glass,0,0,.03,width,height)
  return sky
}

export function dust(p,u){
  cloud(p,410,()=>[rand(-6,6),rand(.2,5.1),rand(-3.9,3.55),rand(.003,.018),rand(.5,1.2),rand(0,tau)],u,`
    pos.x+=sin(dataP.y*t*.55+pos.z)*.2;
    pos.y+=cos(dataP.z+t*.61)*.28;
    pos.z+=sin(t*.4+dataP.z)*.19;
    intensity=(.36+.36*cos(dataP.y*t+dataP.z))*smoothstep(.5,2.,length(cameraPosition-pos));
  `,`gl_FragColor=vec4(1.,.61,.26,intensity*(1.-smoothstep(.05,1.,d))*.82);`)
}
const noise=`
float hash(vec2 p){
  vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float fbm(vec2 p){
  return .5*noise(p)+.25*noise(p*2.15+1.5)+.15*noise(p*4.3-7.5)+.065*noise(p*8.6)+.035*noise(p*17.);
}
`
export function hearthFire(p,u){
  const coal=mat(0x28131a,.86,.05)
  const embers=new T.ShaderMaterial({
    uniforms:u,
    vertexShader:`
    varying vec3 local;
    void main(){
      vec4 p=vec4(position,1.);
      local=position;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;
      local+=p.xyz*5.;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,
    fragmentShader:noise+`
    varying vec3 local;
    uniform float time;
    void main(){
      vec2 uv=vec2(atan(local.z,local.x)*1.3,local.y*5.);
      float stripe=fbm(uv*vec2(5.,1.7));
      float e=pow(smoothstep(.43,.88,stripe),2.)*(.44+.56*noise(uv*.82+time*.41));
      gl_FragColor=vec4(vec3(.026,.008,.01)+vec3(3.6,.33,.014)*e,1.);
    }`})
  const chips=new T.SphereGeometry(1,12,8)
  const coals=[at(p,new T.InstancedMesh(chips,coal,29)),at(p,new T.InstancedMesh(chips,embers,86))]
  const c=new T.Object3D()
  for(const set of coals)set.count=0
  for(let i=0;i<115;i++){
    const set=coals[i%4?1:0]
    c.position.set(rand(-.8,.8),rand(.012,.115),rand(-.4,.31))
    c.scale.set(rand(.049,.109),rand(.024,.068),rand(.043,.106))
    c.rotation.set(rand(-1,1),rand(-1,1),0)
    c.updateMatrix()
    set.setMatrixAt(set.count++,c.matrix)
  }
  for(let i=0;i<7;i++){
    const a=rand(-.82,-.45),b=rand(.35,.8),y=i*.056+.12
    rod(p,embers,[a,y,rand(-.24,.31)],[b,y+rand(-.14,.16),rand(-.24,.31)],rand(.052,.098),.092,16)
  }
  for(let i=0;i<4;i++){
    const material=new T.ShaderMaterial({
      depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,
      uniforms:{...u,seed:{value:i*11.37}},
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:noise+`
        varying vec2 v;uniform float time;uniform float seed;
        void main(){
          float t=time*.98+seed;
          float y=v.y,x=(v.x-.5)*2.;
          vec2 uv=vec2(x*3.1,y*3.7-t*1.9);
          float drift=fbm(uv*.84+t*.2);
          float warp=(drift-.54)*(.29+1.12*y);
          x+=warp;
          float plume=fbm(vec2(x*5.,y*3.2-t*3.6)+drift*1.23);
          float n=plume*.7+drift*.51;
          float tongue=.077*sin(16.2*x+drift*4.76+t*.91)+.109*cos(9.4*x+seed+t*.81);
          float body=1.-abs(x)*.69-y*1.09+(n-.616)*2.12+tongue*(.48+y*.85);
          float a=smoothstep(.19,.46,body)*smoothstep(0.,.107,y)*(1.-smoothstep(.79,1.,y))*(1.-smoothstep(.76,1.,abs(v.x-.5)*2.));
          vec3 col=mix(vec3(.99,.058,.004),vec3(1.46,.344,.015),smoothstep(.4,.96,body));
          col+=vec3(1.5,1.02,.16)*smoothstep(.88,1.47,body);
          float base=(y-.14)*13.;
          col+=vec3(.16,.049,.044)*exp(-base*base)*smoothstep(.43,.75,abs(x));
          gl_FragColor=vec4(col,a);
        }`
    })
    plane(p,material,0,.15+[.796,.649,.555,.394][i],-.19+i*.18,1.87,[1.47,1.21,1.07,.82][i]).rotation.y=i%2?.16:-.16
  }
  cloud(p,104,()=>[rand(-.73,.73),rand(0,1.56),rand(-.09,.36),rand(.006,.026),rand(.32,1.07),rand(0,5)],u,`
    pos.y=mod(pos.y+t*dataP.y,1.35)+.12;
    pos.x+=.088*sin(t*4.+dataP.z+pos.y*3.7);
    intensity=(1.-smoothstep(.37,1.47,pos.y))*(.62+.38*sin(t*5.+dataP.z));
  `,`gl_FragColor=vec4(5.,1.35,.17,intensity*(1.-d*d));`)
  halo(p,0xff6617,0,.75,.49,3.75,2.9,.45)
  halo(p,0xff9239,0,.43,.45,2.68,.98,.53)
}

