import * as T from 'three'
import {pi,tau,sin,cos,mix,random,vec,at,mesh,mat,group,paint,box,ball,plane,tube,bead,lathe,shadow,halo,lamp,rod,ring,patch} from './form.js'
import {circle,line,polygon,sparkle,snowflake,mottled,grain} from './surfaces.js'
import {candle,festoon} from './decor.js'

const rand=random(32473)
function woodland() {
  return paint(1536,932,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#1e2b50');g.addColorStop(.31,'#af6366');g.addColorStop(.55,'#ffb96a');g.addColorStop(1,'#ffdd9c')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    circle(c,898,367,151,'#ffe9a8')
    for(let i=0;i<5;i++){
      const color=['#9d5a5f','#633951','#402740','#23243a','#15172e'][i]
      const path=[[0,h]]
      for(let x=0;x<w+10;x+=8){
        const y=341+i*100+123*sin(x*.006+i)+rand(-18,18)
        path.push([x,y])
        if(i>2&&rand()>.42) {
          const s=rand(47,179)
          for(let k=0;k<6;k++){
            const offset=y-s+k*s*.19,d=s*(.11+k*.019)
            polygon(c,[[x,offset],[x+d,offset+s*.344],[x-d,offset+s*.344]],color)
          }
        }
      }
      polygon(c,[...path,[w,h]],color)
    }
    for(let i=0;i<3300;i++){
      circle(c,rand(0,w),rand(0,h),rand(.5,2.4),'#fbeedb91')
    }
    const ink='#0b1425'
    c.save();c.translate(361,461);c.rotate(-.07)
    c.fillStyle=ink;c.beginPath();c.ellipse(0,0,134,88,0,0,tau);c.fill()
    circle(c,113,-79,74,ink)
    polygon(c,[[43,-89],[37,-181],[117,-129],[161,-176],[177,-79]],ink)
    c.beginPath();c.moveTo(-109,-14);c.bezierCurveTo(-427,-21,-142,297,-332,202);c.strokeStyle=ink;c.lineWidth=35;c.lineCap='round';c.stroke()
    for(const x of [-92,-57,66,103])line(c,x,29,x-13,188,30,ink)
    c.restore()
    for(let i=0;i<15;i++)sparkle(c,rand(0,w),rand(0,250),rand(6,23),'#f5db88')
    grain(c,47)
  })
}
export function sideboard(p,F,root){
  const g=group(p,6.136,0,2.487)
  g.rotation.y=-pi/2
  const ebony=F.wood(0x865b43),oak=F.wood(0xe6a16c,true)
  const painting=mat(0xffe6c6,.49,.108,{map:woodland(),emissive:0x1e0e06,emissiveIntensity:.13})
  plane(g,painting,0,3.073,.134,3.29,1.98)
  box(g,ebony,0,3.073,.047,3.664,2.359,.163,.025)
  for(const d of [-1,1]){
    for(const [w,z,t,m] of [[.013,.145,.057,F.gold],[.083,.177,.093,oak],[.138,.19,.035,F.darkGold],[.17,.145,.041,F.gold]]){
      box(g,m,d*(1.646+w),3.073,z,t,2.04+2*w,.058,.011,1)
      box(g,m,0,3.073+d*(.991+w),z,3.32+2*w,t,.058,.011,1)
    }
    box(g,oak,d*1.697,.672,.627,.172,1.161,.179,.037)
    shadow(g,d*1.694,.009,.627,.576,.731)
    for(const x of [.892,1.35])box(g,ebony,d*x,1.255,.382,.37,.056,.581,.011)
    const sconce=group(g,2.582*d,2.344,.176)
    ball(sconce,F.gold,0,0,0,.137,.261,.083)
    tube(sconce,F.darkGold,[[0,-.076,.038],[0,-.178,.201],[0,-.129,.374],[0,.124,.391]],.041,23,9)
    candle(sconce,F,0,.075,.382,.458,.091)
    halo(sconce,0xff9637,0,.592,.39,1.924,1.917,.561)
    lamp(root,0xffb363,3.61,4.158,5.193,2.92,2.487+2.431*d)
  }
  box(g,ebony,0,.697,.341,3.594,.856,.605,.057)
  box(g,oak,0,1.162,.387,3.912,.118,.864,.031)
  box(g,F.darkGold,0,1.086,.744,3.75,.033,.052)
  for(let i=-1;i<=1;i++){
    box(g,oak,i*1.138,.682,.657,1.064,.617,.096,.03)
    box(g,ebony,i*1.138,.682,.716,.944,.52,.044,.026)
    bead(g,F.gold,i*1.138,.794,.774,.071)
    ring(g,F.gold,i*1.138,.726,.828,.079,.014)
  }
  const lampShade=group(g,1.186,1.218,.524)
  lathe(lampShade,F.gold,0,0,0,[[.168,0],[.191,.046],[.059,.123],[.043,.457],[.116,.563],[.051,.674]])
  const linen=new T.MeshStandardMaterial({emissive:0xff8222,emissiveIntensity:.653,color:0xdfa457,side:T.DoubleSide})
  patch(lampShade,linen,(u,v,o)=>{
    const r=.367-.136*v+.013*cos(32*tau*u)
    o.set(cos(u*tau)*r,.562+v*.441,sin(u*tau)*r)
  },128,4)
  halo(lampShade,0xff952f,0,.782,.351,1.638,1.546,.447)
  for(let i=0;i<3;i++)candle(g,F,-1.34+.278*i,1.223,.362,.162+i*.131,.089)
  festoon(g,F,[[-1.88,1.242,.799],[-.844,.941,.839],[0,1.253,.822],[.967,.947,.807],[1.867,1.236,.811]],.091,91)
  shadow(g,0,.009,.386,5.43,1.692,.809)
}
export function driftingGlow(scene,u) {
  const geo=new T.BufferGeometry(),p=[],s=[]
  for(let i=0;i<193;i++){
    const fireside=i<65
    p.push(fireside?rand(-4.81,-2.337):rand(-3.1,3.7),rand(.256,3.958),fireside?rand(-3.051,-1.22):rand(-1.532,2.36))
    s.push(rand(.004,.024),rand(0,tau),fireside?1:0)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('seed',new T.Float32BufferAttribute(s,3))
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    uniform float time;
    uniform float pixels;
    attribute vec3 seed;
    varying float alpha;
    void main(){
      vec3 pos=position;
      float w=time*(.317+seed.z*.351)+seed.y;
      pos.x+=sin(w+pos.z*.78)*.19;
      pos.y=.14+mod(pos.y+time*(.063+seed.z*.134)+.163*cos(w*.97),4.67);
      pos.z+=.13*sin(w);
      alpha=pow(max(0.,cos(w*2.14+seed.y)),3.)*.586*(1.-smoothstep(3.43,4.51,pos.y));
      vec4 mv=modelViewMatrix*vec4(pos,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(seed.x*pixels*2.65/-mv.z,1.,27.);
    }`,
    fragmentShader:`
    varying float alpha;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      gl_FragColor=vec4(1.,.693,.25,alpha*pow(1.-clamp(r,0.,1.),2.));
    }`
  })
  const dust=at(scene,new T.Points(geo,material));dust.frustumCulled=false
}
