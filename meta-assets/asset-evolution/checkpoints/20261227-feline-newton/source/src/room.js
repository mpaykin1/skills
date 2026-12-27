import * as T from 'three'
import {pi,tau,sin,cos,vec,at,group,mesh,mat,basic,ball,box,cyl,ring,plane,floor,bead,lathe,patch,tube,ribbon,rod,shadow,halo,lamp,paint,batch,random,starPath,curve} from './form.js'
import {fabrics,circle,line,sparkle,snowflake,grain} from './surfaces.js'
import {winter,hearthFire,dust} from './atmosphere.js'
import {sideboard,driftingGlow} from './finishing.js'
import {satin,bow,presents,festoon,candle} from './decor.js'

const rand=random(648),back=-4.5,wx=.14,wy=2.79,ww=3.56,wh=3.37
export const PERCH={x:3.472,y:2.91,z:-2.16}
export const SEAT={x:1.562,y:1.136,z:-2.172}
export const SIDE={x:2.94,y:.861,z:-.082}

function walls(p,F,u){
  const panel=F.wood(0x56332c,true),trim=F.wood(0x8c6250),pine=mat(0x233d40,.63)
  F.planks.onBeforeCompile=shader=>{
    shader.uniforms.seconds=u.time
    shader.fragmentShader='uniform float seconds;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 P=cameraPosition-mat3(transpose(viewMatrix))*vViewPosition;
      vec3 fromFire=P-vec3(-4.064,0.,-3.02);
      float ripple=sin(P.x*42.1+P.z*77.)*.18+sin(P.z*301.+.52*sin(P.x*13.))*.17;
      float spread=exp(-dot(fromFire.xz*vec2(.89,.38),fromFire.xz*vec2(.89,.38)));
      float streak=exp(-abs(fromFire.x+.072*ripple)*3.94);
      float glow=.9+.07*cos(seconds*8.7)+.035*sin(seconds*11.4+fromFire.z*1.72);
      outgoingLight+=vec3(.207,.052,.006)*spread*(.63+streak+max(.0,.19+ripple))*glow;
      #include <opaque_fragment>
    `)
  }
  box(p,F.planks,0,-.076,1.8,12.6,.15,12.6)
  floor(p,F.rug,-.589,.021,1.27,9.671,5.74)
  for(const s of [-1,1]) {
    const end=6.3*s,edge=wx+s*ww/2
    box(p,F.wall,(end+edge)/2,2.7,back-.11,Math.abs(end-edge),5.4,.22)
    const side=box(p,F.wall,end,2.7,1.75,12.6,5.4,.15);side.rotation.y=s*pi/2
    for(let i=0;i<15;i++){
      const z=back+.42+.84*i
      box(p,panel,end-s*.078,.572,z,.118,1.14,.795,.025)
      box(p,trim,end-s*.149,1.144,z,.137,.096,.84,.008)
    }
  }
  box(p,pine,0,.53,back-.064,12.6,1.09,.11)
  box(p,F.wall,wx,4.954,back-.11,ww,.96,.22)
  box(p,panel,0,2.7,8.05,12.6,5.4,.13)
  const rear=group(p,0,0,7.977)
  rear.rotation.y=pi
  box(rear,F.wall,0,3.319,.008,12.42,3.893,.028)
  for(let i=0;i<15;i++){
    const x=(i-7)*.815
    box(rear,trim,x,.686,.039,.801,1.296,.072,.022,1)
    box(rear,panel,x,.699,.079,.718,1.112,.032,.011,1)
    box(rear,F.darkGold,x,1.192,.096,.674,.011,.021)
  }
  for(const [y,h,r,m] of [[.096,.167,.141,trim],[.19,.017,.155,F.darkGold],[1.317,.077,.131,panel],[1.384,.038,.154,F.darkGold],[1.428,.052,.167,trim]])box(rear,m,0,y,.07,12.434,h,r,.009,1)
  for(const x of [-3.759,.739,4.158]){
    lathe(rear,F.darkGold,x,1.583,.279,[[.016,-.284],[.055,-.171],[.064,-.127],[.031,-.072],[.141,-.018],[.147,.025],[0,.032]],14)
    rod(rear,F.gold,[x,1.474,.084],[x,1.504,.264],.025,.028)
    candle(rear,F,x,1.61,.279,.334,.059)
    halo(rear,0xff9638,x,2.027,.276,1.997,2.248,.537)
  }
  const pineGlow=basic(0xffcb80,4.2)
  for(const x of [-4.6,-2.3,0,2.3,4.6]){
    festoon(rear,F,[[x-1.15,4.51,.19],[x,4.09,.34],[x+1.15,4.51,.19]],.105,48)
    for(let i=0;i<9;i++){
      const u=(i-4)/4
      bead(rear,pineGlow,x+1.135*u,4.037+.386*u*u,.374,.043)
    }
  }
  const runner=floor(p,F.rug,-1.137,.017,6.958,4.295,1.763)
  runner.rotation.z=.015
  box(p,pine,0,5.433,1.75,12.6,.11,12.6)
  for(let i=0;i<15;i++){
    const x=-5.88+.84*i
    box(p,panel,x,.55,back+.023,.818,1.1,.139,.018)
    box(p,trim,x,.55,back+.092,.691,.843,.045,.02)
    box(p,panel,x,.55,back+.119,.648,.795,.032,.012)
    box(p,F.darkGold,x,.99,back+.108,.69,.006,.02)
  }
  for(const [y,h,d,m] of [[.095,.19,.25,trim],[.206,.032,.222,F.darkGold],[1.046,.048,.213,trim],[1.119,.09,.239,panel],[1.183,.013,.26,F.darkGold],[5.03,.095,.16,trim],[5.11,.062,.243,F.darkGold],[5.26,.24,.31,trim],[5.36,.096,.44,F.darkGold]])box(p,m,0,y,back+.02,12.6,h,d,.01,1)
  for(let x=-5.6;x<6.2;x+=1.87)box(p,trim,x,5.31,1.67,.26,.23,12.45,.032)
  shadow(p,0,.006,back+.04,22,1.2,.878)
  const brass=F.darkGold
  for(const s of [-1,1]){
    const ax=s*6.02
    box(p,trim,ax,2.73,back+.108,.23,5.35,.24,.042)
    box(p,brass,ax,2.73,back+.23,.034,5.35,.014,.006)
  }
  for(let i=0;i<161;i++)for(const d of [-1,1]){
    const z=1.27+(i-80)*.0354
    rod(p,F.rope,[-.589+d*4.814,.018,z],[-.589+d*rand(4.863,4.93),.009,z+rand(-.018,.018)],.007,.004,4)
  }
}
function rearWindow(p,F,sky){
  const g=group(p,-1.418,2.966,7.89)
  g.rotation.y=pi
  const pine=F.wood(0xb68b5c),trim=F.darkGold
  const view=sky.clone()
  view.color.multiplyScalar(2.15)
  plane(g,view,0,0,0,3.319,2.654)
  for(const d of [-1,1]){
    box(g,pine,d*1.704,0,.053,.138,2.943,.097)
    box(g,pine,0,d*1.377,.053,3.403,.138,.145)
    box(g,trim,0,d*1.319,.148,3.405,.016,.026)
  }
  for(const x of [-.822,0,.822])box(g,F.iron,x,0,.093,.052,2.64,.068)
  for(const y of [-.443,.443])box(g,F.iron,0,y,.09,3.33,.047,.06)
  box(g,pine,0,-1.433,.103,3.72,.126,.31)
  for(const x of [-1.273,-1.05,1.226])candle(g,F,x,-1.373,.105,.393+.19*sin(9*x),.059)
}

function skylights(p,F){
  const lit=basic(0xffc269,3.64),copper=mat(0x543322,.42,.53)
  for(const [z,y,x] of [[5.47,5.331,-1.131],[.796,5.127,.37]]){
    const locations=[]
    for(let i=-16;i<=16;i++){
      const dx=i*.187
      const h=y-.178*cos(dx*2.88+.77)
      const depth=z+.137*sin(dx*2.91)
      locations.push([x+dx,h,depth])
      const r=.014+.004*sin(i*8)
      bead(p,lit,x+dx,h-r*1.3,depth,r,r*1.18,r)
      halo(p,0xffab45,x+dx,h-r*1.4,depth,.354,.354,.72)
      if(i%5!==-2&&i%5!==3)continue
      const drop=.18+.111*cos(i)
      rod(p,F.gold,[x+dx,h,depth],[x+dx,h-drop,depth],.0018,.0018,4)
      const star=mesh(p,new T.ExtrudeGeometry(starPath(5,.058,.027),{depth:.006,bevelEnabled:false}),lit,x+dx,h-drop,depth)
      star.rotation.z=dx*.373
      halo(p,0xffb345,x+dx,h-drop,depth+.012,.57,.57,.57)
    }
    tube(p,copper,locations,.0037,83,4)
  }
}

function casement(p,F,u){
  const sky=winter(p,u,wx,wy,back-.2,ww+.2,wh+.1)
  rearWindow(p,F,sky)
  skylights(p,F)
  const g=group(p,wx,wy,back)
  const wood=F.wood(0x6a4846,true),mid=mat(0x171828,.36,.25),ice=mat(0x89b6d7,.38,.27)
  for(const s of [-1,1]){
    for(const [offset,w,d,m] of [[.129,.151,.13,wood],[.047,.096,.16,F.darkGold],[-.021,.096,.178,wood],[-.065,.024,.185,ice]]){
      const vx=ww*.5+offset,vy=wh*.5+offset
      box(g,m,s*vx,0,.025,w,vy*2+w,d,.009)
      box(g,m,0,s*vy,.025,vx*2,w,d,.009)
    }
    box(g,mid,s*ww/4,0,.016,.047,wh,.069,.009)
    box(g,mid,0,s*wh/6,.016,ww,.046,.069,.008)
    box(g,ice,s*ww/4-.02,0,.051,.009,wh,.012)
    box(g,ice,0,s*wh/6+.019,.051,ww,.01,.012)
  }
  box(g,wood,0,0,.041,.086,wh,.139,.014)
  box(g,F.darkGold,0,0,.113,.013,wh,.011)
  box(g,F.wood(),0,-wh/2,.132,ww+.54,.135,.48,.03)
  const curtain=F.fabric(0x70182b)
  curtain.side=T.DoubleSide
  const drapes=group(g,0,0,.38)
  rod(drapes,F.gold,[-2.25,2,0],[2.25,2,0],.035,.035)
  for(const d of [-1,1]){
    ball(drapes,F.gold,d*2.32,2,0,.107,.079,.079)
    const fold=(u,v,q)=>{
      const tie=Math.exp(-((v-.67)**2)*44)
      const width=.94-.57*tie-.21*v
      const x=1.966-width*u+.157*sin(v*pi*1.03)+.034*sin(v*9+u*5)
      const y=1.989-4.695*v-.05*sin(pi*u)*sin(v*pi)
      const z=(.112-.056*tie)*sin(9.8*pi*u+v*1.2)+.087*u-.104*tie+.14*v+.08*sin(4*pi*v+u*1.93)
      q.set(d*x,y,z)
    }
    patch(drapes,curtain,fold,80,54)
    for(const a of [.91,.97,.995]){
      const vs=[]
      for(let i=0;i<=40;i++) {
        const pos=vec();fold(a,i/40,pos);pos.z+=.008;vs.push(pos)
      }
      tube(drapes,a>.95?F.rope:F.darkGold,vs,a===.97?.015:.007,52)
    }
    for(let i=0;i<7;i++)ring(drapes,F.darkGold,d*(1.025+i*.159),1.978,0,.046,.008,14).rotation.y=pi/2
    for(const h of [0,.054])tube(drapes,F.rope,[[d*2.122,-1.03+h,.01],[d*1.994,-1.145+h,.136],[d*1.82,-1.163+h,.17],[d*1.707,-1.141+h,.098]],.026)
    tube(drapes,F.rope,[[d*1.83,-1.141,.135],[d*1.766,-1.25,.211],[d*1.795,-1.47,.19]],.015)
    lathe(drapes,F.gold,d*1.795,-1.47,.19,[[.079,-.18],[.038,-.051],[.051,-.04],[.053,-.017],[.027,0],[.005,.014]])
  }
  const cord=mat(0x746347,.4,.32)
  const paper=basic(0xffbf5c,2.8)
  for(const [x,h,s] of [[-1.11,.79,.134],[-.77,.44,.066],[.34,.836,.086],[1.29,.53,.105]]){
    rod(g,cord,[x,1.826,.17],[x,1.83-h,.17],.004)
    const k=mesh(g,new T.ExtrudeGeometry(starPath(5,s,s*.48),{depth:.018,bevelSize:.003,bevelThickness:.003,bevelSegments:1}),paper,x,1.83-h,.17)
    k.rotation.y=x*.36
    halo(g,0xffac49,x,1.83-h,.216,s*7,s*7,.39)
  }
  candle(g,F,-1.028,-wh/2+.065,.224,.27,.055)
  candle(g,F,-.86,-wh/2+.065,.22,.173,.042)
  candle(g,F,1.043,-wh/2+.065,.226,.255,.057)
}

function faceClock(p,F,x,y,z,r){
  const matFace=mat(0xffe6bc,.56,.11,{map:paint(768,768,c=>{
    c.translate(384,384)
    const g=c.createRadialGradient(0,0,10,0,0,380)
    g.addColorStop(0,'#fff1c1');g.addColorStop(.85,'#e1c89d');g.addColorStop(1,'#946d49')
    circle(c,0,0,388,g)
    for(let i=0;i<60;i++){
      line(c,0,-357,0,i%5?-343:-327,i%5?2.3:6,'#49251b')
      c.rotate(tau/60)
    }
    c.fillStyle='#422823';c.font='bold 62px Baskerville,serif';c.textAlign='center';c.textBaseline='middle'
    const roman='XII I II III IV V VI VII VIII IX X XI'.split(' ')
    for(let i=0;i<12;i++){
      c.fillText(roman[i],0,-276);c.rotate(pi/6)
    }
    c.font='italic 31px Baskerville,serif';c.fillText('Noël',0,118)
    for(const r of [187,200,222,362]){
      c.lineWidth=3;c.strokeStyle='#936445';c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    sparkle(c,0,-120,36,'#9b6b28',8,.37)
    grain(c,15)
  }),emissive:0x64300b,emissiveIntensity:.21})
  const g=group(p,x,y,z)
  cyl(g,F.wood(0x704638),0,0,-.056,r*1.14,r*1.14,.136,72).rotation.x=pi/2
  mesh(g,new T.CircleGeometry(r,80),matFace,0,0,.031)
  for(const [s,t] of [[1.14,.041],[1.06,.02],[1,.041],[.927,.011]])ring(g,F.gold,0,0,.034,r*s,r*t,72)
  for(let i=0;i<48;i++)bead(g,F.gold,cos(i*tau/48)*r*1.098,sin(i*tau/48)*r*1.098,.041,r*.019)
  const hands=[]
  for(const [a,w,d] of [[.17,.03,.87],[.014,.055,.59],[pi,.011,.864]]){
    const hand=group(g,0,0,.048)
    hand.rotation.z=a
    hands.push(hand)
    const metal=a===pi?mat(0x9b0827,.55,.13):F.iron
    rod(hand,metal,[0,-.12*r,0],[0,d*r,0],w*r,.011*r,8).userData.dynamic=true
    ring(hand,metal,0,d*r*.68,0,r*w*1.6,r*.015,12).userData.dynamic=true
  }
  bead(g,F.darkGold,0,0,.072,r*.077)
  return elapsed=>hands.forEach((v,i)=>{v.rotation.z=tau*(90-elapsed)/[3600,43200,60][i]})
}
function stocking(p,F,x,y,z,col,flip) {
  const shape=new T.Shape()
  shape.moveTo(-.11,0);shape.lineTo(-.117,-.31);shape.bezierCurveTo(-.13,-.54,-.003,-.56,.252,-.48)
  shape.bezierCurveTo(.414,-.412,.324,-.254,.13,-.284);shape.lineTo(.11,0)
  const wool=F.fabric(col,false)
  const g=group(p,x,y,z);g.rotation.z=flip*.19
  mesh(g,new T.ExtrudeGeometry(shape,{depth:.052,bevelSize:.037,bevelThickness:.037,bevelSegments:5}),wool)
  box(g,F.cream,0,-.013,.028,.345,.148,.176,.057,4)
  for(let j=0;j<39;j++)bead(g,F.cream,rand(-.151,.151),rand(-.065,.035),rand(.091,.123),rand(.018,.031))
  const badge=mat(0xffeeb7,.78,0,{map:paint(256,256,c=>snowflake(c,128,128,116,'white')),transparent:true,depthWrite:false})
  plane(g,badge,0,-.209,.09,.146,.146)
  tube(g,F.rope,[[-.064,.024,.02],[-.001,.143,0],[.042,.034,0]],.01,12)
}
function fireplace(p,F,u,root){
  const g=group(p,-4.064,0,back)
  const granite=[0xe9c5a5,0xc0ad9d,0xcfac92,0xb79884,0xddbfae,0xc49376].map(F.stone)
  const ash=mat(0x21161b,.92),wood=F.wood(0xc78252),brick=mat(0x482222,.89)
  const stone=()=>granite[Math.floor(rand(0,6))]
  box(g,mat(0x534038,.94),0,2.63,.085,2.709,5.38,.29)
  box(g,ash,0,1.092,.27,2.844,1.968,.36)
  for(let i=0;i<11;i++)for(let j=0;j<7;j++){
    box(g,brick,-1.2+j*.37+(i%2)*.185,.222+i*.147,.477,.359,.142,.094,.013,1)
  }
  for(let i=0;i<11;i++){
    const width=2.69,n=i%2?4:5
    let x=-width/2
    for(let j=0;j<n;j++){
      const b=j===n-1?width/2-x:width/n*rand(.79,1.19)
      box(g,stone(),x+b/2,2.292+i*.296,.258,b-.008,.288,rand(.24,.284),.023)
      x+=b
    }
  }
  for(const d of [-1,1]){
    box(g,ash,d*1.242,1.055,.687,.539,1.75,.645)
    for(let i=0;i<6;i++)box(g,stone(),d*1.236,.349+i*.294,.729,.574,.284,.786,.028)
    box(g,stone(),d*1.234,.252,.708,.723,.219,.973,.024)
    box(g,F.darkGold,d*.958,.913,1.099,.044,1.345,.052,.014)
  }
  for(let i=0;i<11;i++){
    const a=pi*.049+i*pi*.0902
    const l=pipe=>[cos(a+pipe)*.944,1.431+sin(a+pipe)*.349]
    const b=pipe=>[cos(a+pipe)*1.316,1.457+sin(a+pipe)*.634]
    const shape=new T.Shape([l(-.133),b(-.133),b(.133),l(.133)].map(v=>new T.Vector2(...v)))
    mesh(g,new T.ExtrudeGeometry(shape,{depth:.397,bevelSize:.009,bevelThickness:.019,bevelSegments:2}),stone(),0,0,.727)
  }
  box(g,stone(),0,.105,.824,3.54,.21,1.646,.062)
  box(g,ash,0,.218,.818,1.986,.057,.669,.023)
  box(g,wood,0,1.999,.654,3.21,.201,1.25,.04)
  box(g,F.darkGold,0,2.102,.664,3.39,.041,1.32,.014)
  box(g,wood,0,2.193,.657,3.525,.167,1.43,.032)
  box(g,F.gold,0,2.168,1.38,3.41,.016,.021,.006)
  for(let i=0;i<16;i++)box(g,F.darkGold,(i-7.5)*.191,1.989,1.282,.095,.093,.027,.014)
  const hands=faceClock(g,F,0,3.336,.519,.567)
  const wreath=Array.from({length:20},(_,i)=>[.845*cos(i*pi*.1),3.347+.875*sin(i*pi*.1),.519])
  festoon(g,F,wreath,.192,227,true)
  const red=satin(0xb10e23)
  const tie=bow(g,red,0,4.217,.711,1.19)
  tie.rotation.x=1.17
  for(const d of [-1,1]){
    ribbon(g,red,[[0,4.218,.714],[d*.186,4.129,.743],[d*.231,4.009,.751],[d*.45,3.921,.764]],.119,[1,0,0],.39)
    for(let i=0;i<3;i++)candle(g,F,d*(.977+.196*i),2.279,1.001-i*.119,[.253,.458,.157][i],.066)
  }
  festoon(g,F,[[-1.661,2.078,1.389],[-1.32,2.257,1.405],[-.75,2.059,1.408],[0,2.247,1.414],[.71,2.068,1.42],[1.34,2.23,1.39],[1.676,2.022,1.365]],.133,178)
  for(const [x,col,a] of [[-1.367,0xc9202e,-1],[-.81,0x236148,-.45],[1.182,0xb6122a,-1]])stocking(g,F,x,1.94,1.46,col,a)
  const flame=group(root,-4.064,.237,back+.816)
  hearthFire(flame,u)
  for(let i=0;i<2;i++)rod(g,F.iron,[-.842,.303+i*.169,1.269],[.842,.303+i*.169,1.269],.023)
  for(let i=-4;i<=4;i++)rod(g,F.iron,[i*.191,.235,1.245],[i*.191,.522,1.31],.014)
  for(const x of [-.851,.851]){
    lathe(g,F.iron,x,.221,1.282,[[.12,0],[.121,.046],[.057,.072],[.034,.169],[.043,.31],[.072,.343],[.034,.409],[.026,.523]])
    ball(g,F.gold,x,.781,1.282,.068)
  }
  shadow(g,0,.009,1.08,4.5,2,.75)
  shadow(g,0,.68,.513,2.65,1.27,.91,true)
  const fire=lamp(root,0xff7629,13,6.6,-4.064,.847,-2.938)
  lamp(root,0xffb351,2.81,3.95,-3.78,2.87,-2.712)
  return {fire,hands}
}

function armoire(p,F){
  shadow(p,3.35,1.687,-4.455,4.91,4.25,.77,true)
  const g=group(p,PERCH.x,0,-2.628)
  g.rotation.y=-.194
  const walnut=F.wood(0xe4af81,true,.384),trim=F.wood(0xfac189),dark=F.wood(0x986543,true),burr=F.wood(0xc18962,true)
  const brass=F.darkGold
  shadow(g,0,.026,0,3.54,2.38,.8)
  for(const s of [-1,1])for(const x of [-.88,.88]){
    lathe(g,dark,x,0,s*.457,[[.073,0],[.087,.052],[.066,.084],[.104,.126],[.114,.193],[.084,.26]])
    shadow(g,x,.024,s*.457,.38,.42)
  }
  box(g,dark,0,1.452,0,2.078,2.51,1.136,.032)
  for(const [w,y,h,m] of [[2.27,.237,.135,trim],[2.18,.342,.085,dark],[2.121,.402,.026,brass],[2.143,.74,.042,trim],[2.135,2.573,.098,dark],[2.17,2.659,.057,brass],[2.211,2.729,.139,trim],[2.305,2.801,.049,dark],[2.36,2.863,.094,trim]]){
    box(g,m,0,y,0,w,h,w-.897,.017)
  }
  for(const d of [-1,1]){
    const x=.468*d
    box(g,walnut,x,1.639,.6,.918,1.767,.102,.018)
    box(g,dark,x,1.646,.645,.801,1.605,.06,.02)
    box(g,burr,x,1.646,.679,.744,1.537,.054,.03)
    for(const s of [-1,1]){
      box(g,trim,x+s*.387,1.642,.695,.052,1.586,.043,.018)
      box(g,brass,x+s*.346,1.642,.707,.009,1.49,.017,.004)
      box(g,trim,x,1.638+s*.776,.694,.812,.062,.047,.018)
      box(g,brass,x,1.638+s*.742,.708,.708,.008,.012)
    }
    const crown=[[x-.267,1.105,.715],[x-.267,2.116,.715],[x-.208,2.168,.715],[x,2.3,.715],[x+.208,2.168,.715],[x+.267,2.116,.715],[x+.267,1.105,.715]]
    tube(g,trim,crown,.017,64)
    box(g,walnut,x,.556,.614,.898,.28,.112,.014)
    box(g,burr,x,.553,.67,.794,.203,.049,.022)
    for(const y of [.56,1.597]){
      const dx=y<1?x:d*.142
      ball(g,brass,dx,y,.712,.055,.083,.027)
      ball(g,F.gold,dx,y,.764,.039,.039,.048)
      ring(g,F.gold,dx,y-.054,.782,.049,.009,16)
    }
    cyl(g,walnut,d*.993,1.479,.59,.071,.071,2.135,16)
    for(const y of [.457,.536,2.449,2.526])cyl(g,brass,d*.993,y,.59,.084,.085,.042,18)
    for(const y of [1.035,2.169])box(g,brass,.906*d,y,.677,.067,.135,.041,.013)
    box(g,walnut,1.044*d,1.472,0,.049,1.98,.89,.023)
    box(g,burr,1.077*d,1.472,0,.034,1.86,.753,.016)
    for(let i=0;i<5;i++){
      const a=i/4*pi
      bead(g,brass,x+cos(a)*.094,2.096+sin(a)*.083,.718,.012,.021,.009)
    }
    const emblem=mesh(g,new T.ExtrudeGeometry(starPath(8,.071,.025),{depth:.009,bevelSize:.003,bevelThickness:.004,bevelSegments:1}),brass,x,2.065,.707)
    emblem.scale.y=1.49
  }
  for(let i=0;i<27;i++)box(g,dark,(i-13)*.078,2.72,.662,.044,.086,.036,.009,1)
  return g
}

const pow=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e)
function cushion(p,m,x,y,z,w,h,d,piping,tuft=0) {
  const g=group(p,x,y,z),exp=h<.74?.63:.42
  const forms=(u,v,q)=>{
    const a=u*tau,b=(v-.5)*pi
    const px=pow(cos(a),exp)*pow(cos(b),exp),py=pow(sin(b),exp)
    let pz=pow(sin(a),exp)*pow(cos(b),exp)
    const fx=Math.abs(px)
    if(tuft>0&&pz>0) {
      let depth=0
      for(const x of [-.61,0,.61])for(const y of [-.41,.4]){
        const ds=Math.hypot((px-x)*1.3,py-y)
        depth+=Math.exp(-ds*ds*38)*.33+Math.exp(-ds*ds*7)*.09
      }
      pz-=depth
    }
    const puff=h<.74?1+.13*fx*fx*py*py:1
    q.set(px*w*.5*puff,py*h*.5*puff,pz*d*.5+.0033*sin(px*31+py*24)*(fx+py*py))
  }
  const b=patch(g,m,forms,tuft?78:39,tuft?62:28)
  b.material.side=T.DoubleSide
  if(piping){
    const path=[]
    for(let i=0;i<48;i++){
      const a=i*tau/48
      path.push([pow(cos(a),exp)*w*.494,pow(sin(a),exp)*h*.493,d*.234])
    }
    tube(g,piping,path,.009,70,6,true)
  }
  if(tuft)for(const x of [-.61,0,.61])for(const y of [-.41,.4]){
    bead(g,m,x*w*.5,y*h*.5,d*.308,.027,.027,.022)
  }
  return g
}
function couch(p,F){
  const g=group(p,-.054,0,-2.433)
  const m=F.fabric(0x227070),trim=F.fabric(0x30756a),dark=F.fabric(0x103238),leg=F.wood(0x7b4a32)
  shadow(g,0,.018,0,4.87,2.768,.94)
  for(const x of [-1.477,1.477])for(const z of [-.524,.661]){
    lathe(g,leg,x,0,z,[[.069,0],[.076,.042],[.054,.089],[.073,.115],[.093,.204],[.082,.302]],18)
    cyl(g,F.gold,x,.051,z,.074,.071,.014,16)
    shadow(g,x,.016,z,.419,.492)
  }
  box(g,leg,0,.269,.093,3.453,.098,1.532,.043)
  box(g,dark,0,.353,.054,3.547,.23,1.6,.096,3)
  box(g,m,0,.414,.068,3.562,.246,1.627,.102,4)
  tube(g,trim,[[-1.742,.34,.847],[-.655,.337,.889],[.7,.337,.887],[1.742,.34,.847]],.015)
  for(const s of [-1,1]){
    const back=cushion(g,m,s*.805,1.031,-.488,1.717,1.115,.526,trim,1)
    back.rotation.x=-.169
    const seat=cushion(g,m,s*.731,.602,.192,1.475,1.444,.284,trim)
    seat.rotation.x=-pi/2
    box(g,dark,s*1.632,.609,.129,.404,.58,1.471,.164,4)
    box(g,m,s*1.66,.934,.103,.525,.385,1.603,.173,4)
    ball(g,m,s*1.644,.926,.811,.239,.186,.126)
    const rr=ring(g,trim,s*1.644,.93,.87,.19,.012);rr.scale.y=.804
    for(let i=0;i<14;i++){
      const a=i*tau/14
      bead(g,F.darkGold,s*1.644+cos(a)*.182,.929+sin(a)*.132,.88,.012)
    }
    shadow(g,s*1.44,.751,-.098,.784,1.16,.52)
  }
  const print=new T.MeshStandardMaterial({map:paint(256,256,(c)=>snowflake(c,128,128,109,'#ffe5b1')),transparent:true,depthWrite:false,roughness:.83})
  for(const [x,col,r,k] of [[-1.071,0x972332,.272,.676],[-.594,0xc2833a,-.25,.503],[1.147,0xe4c49a,-.31,.676],[.673,0x851329,.366,.619]]){
    const pillow=cushion(g,F.fabric(col,false),x,.789+k*.438,k>.639?-.103:.158,k,k,.38,F.rope)
    pillow.rotation.set(-.263,-x*.114,-r)
    if(col===0x972332||col===0x851329)plane(pillow,print,0,0,.196,k*.657,k*.657)
    shadow(g,x,.749,-.01,.948,.806,.55)
  }
  const throwPath=curve([[0,1.217,-.265],[0,.891,-.096],[0,.808,.237],[0,.811,.759],[0,.755,.932],[0,.549,.992],[0,.209,1.027],[0,.137,1.052]])
  const cloth=(u,v,q)=>{
    const a=throwPath.getPointAt(v),normal=throwPath.getTangentAt(v).cross(vec(1,0,0))
    const fold=sin(u*8.9*pi+sin(v*4)*1.27)*.028+.014*sin(u*53+v*5)
    q.set(-1.076+.921*(u-.5)+v*.321,a.y+fold*normal.y+.017+.056*sin(u*4.2)*v*v,a.z+fold*normal.z+sin(u*7.4)*.068)
  }
  patch(g,F.plaid,cloth,72,48)
  for(let i=0;i<53;i++) {
    const v=vec();cloth(i/52,.999,v)
    tube(g,i%2?F.cream:F.rope,[v,[v.x+.01,v.y-.042,v.z+.033],[v.x+rand(-.018,.034),Math.max(.039,v.y-.088),v.z+.038]],.005,5,4)
  }
}
function ottoman(p,F){
  const g=group(p,SIDE.x,0,SIDE.z)
  const velvet=F.fabric(0x883044),cord=F.darkGold
  shadow(g,0,.03,0,2.6,2.16,.83)
  for(const x of [-.65,.65])for(const z of [-.41,.41]){
    lathe(g,F.wood(0x976444),x,0,z,[[.064,0],[.078,.073],[.057,.135],[.099,.212]],10)
    cyl(g,cord,x,.109,z,.071,.071,.042,12)
  }
  box(g,velvet,0,.405,0,1.636,.479,1.174,.105)
  box(g,F.gold,0,.25,0,1.644,.027,1.179,.012,1)
  box(g,cord,0,.588,0,1.631,.037,1.184,.015,1)
  box(g,velvet,0,.727,0,1.697,.268,1.238,.131,3)
  for(let i=0;i<13;i++)bead(g,F.gold,(i-6)*.115,.366,.591,.022)
}
function keepsakes(p,F,root){
  const g=group(p,-6.147,0,.841)
  g.rotation.y=pi/2
  const oak=F.wood(0x864127,true)
  const blue=mat(0x133348,.54)
  const trim=F.darkGold
  const velvet=satin(0xb10f27)
  for(const d of [-1,1]){
    const x=1.451*d
    ball(g,trim,x,2.447,.05,.13,.286,.059)
    tube(g,F.gold,[[x,2.461,.064],[x,2.311,.189],[x,2.263,.328],[x,2.507,.379]],.023)
    lathe(g,F.gold,x,2.512,.379,[[0,0],[.063,0],[.13,.061],[.137,.079],[0,.079]],20)
    candle(g,F,x,2.573,.379,.372,.049)
    halo(g,0xff9637,x,3.019,.378,1.183,1.643,.517)
  }
  const wreath=group(g,0,3.096,.112)
  const loop=[]
  for(let i=0;i<32;i++)loop.push([.647*cos(i*tau/32),.647*sin(i*tau/32),.037*sin(i*1.82)])
  ring(wreath,blue,0,0,0,.646,.118)
  festoon(wreath,F,loop,.186,187,true)
  bow(wreath,velvet,0,.643,.23,1.108).rotation.x=.782
  for(const d of [-1,1])ribbon(wreath,velvet,[[0,.698,.26],[d*.091,.536,.29],[d*.176,.467,.244],[d*.182,.341,.169]],.105,[1,0,0],.5*d)
  box(g,oak,0,1.155,.257,2.447,.112,.579,.032)
  box(g,F.darkGold,0,1.197,.257,2.473,.026,.598,.009)
  for(const d of [-1,1]){
    const x=.982*d
    box(g,oak,x,.567,.264,.14,1.102,.347,.023)
    for(const y of [.036,.938])box(g,trim,x,y,.264,.169,.049,.368,.016)
    for(let i=0;i<3;i++)candle(g,F,x-.187*i*d,1.215,.326,.208+.116*cos(i*4.162+d))
  }
  for(const [x,h] of [[-.267,.301],[.2,.476]]){
    const cottage=group(g,x,1.218,.239)
    box(cottage,F.cream,0,h*.5,0,.349,h,.224,.017)
    for(const d of [-1,1]){
      box(cottage,oak,d*.099,h+.073,0,.261,.052,.313,.012).rotation.z=-.66*d
      box(cottage,basic(0xffbb5b,2.67),d*.089,h*.586,.114,.065,.09,.013)
    }
    box(cottage,oak,0,.057,.118,.074,.114,.01)
  }
  lamp(root,0xffa550,5.51,4.76,-5.411,2.636,.792)
  shadow(g,0,.013,.272,3.27,1.087,.815)
}

function readingLamp(p,F,root){
  const g=group(p,-2.113,0,-2.912)
  const ebony=F.wood(0x9e6643)
  lathe(g,ebony,0,0,0,[[.26,0],[.289,.038],[.274,.077],[.121,.139],[.098,.235],[.074,.527],[.132,.64],[.257,.692],[.438,.721],[.431,.778],[0,.778]])
  cyl(g,F.gold,0,.746,0,.451,.439,.026)
  shadow(g,0,.017,0,.918,.965)
  lathe(g,F.gold,0,.777,0,[[0,0],[.174,0],[.168,.036],[.061,.072],[.033,.135],[.101,.209],[.094,.324],[.046,.404],[.024,.51],[.024,.602]])
  const linen=new T.MeshStandardMaterial({emissive:0xff8a2c,emissiveIntensity:.46,color:0xe18736,roughness:.85,side:T.DoubleSide})
  patch(g,linen,(u,v,o)=>{
    const r=.356-v*.136+.014*cos(u*34*tau)
    o.set(cos(u*tau)*r,1.277+v*.47,r*sin(u*tau))
  },136,5)
  for(const [y,r] of [[1.277,.36],[1.745,.224]])ring(g,F.gold,0,y,0,r,.014).rotation.x=pi/2
  bead(g,F.darkGold,0,1.773,0,.042,.054,.042)
  halo(g,0xff9834,0,1.468,.319,1.68,1.42,.167)
  lamp(root,0xffad5c,1.54,3.37,-2.009,1.17,-2.24)
}
function sideBooks(p,F){
  const g=group(p,5.399,0,-3.284),wood=F.wood(0xbd936e)
  const colors=[0x752231,0x134645,0xdbaf68,0x322c45,0x794622].map(c=>F.fabric(c,false))
  box(g,wood,0,1.663,-.174,1.624,3.33,.375,.039)
  for(const s of [-1,1])box(g,wood,s*.77,1.676,.09,.092,3.39,.71,.019)
  for(let i=0;i<7;i++){
    const y=.18+.513*i
    box(g,wood,0,y,.118,1.62,.064,.63,.012)
    if(i===6)break
    let x=-.721
    while(x<.55){
      const w=rand(.07,.151),h=rand(.277,.441)
      const m=colors[Math.floor(rand(0,colors.length))]
      box(g,m,x+w/2,y+.036+h/2,.249,w-.007,h,.372,.009,1)
      for(const offset of [.044,h-.057,h-.037])box(g,F.darkGold,x+w/2,y+offset+.031,.441,w*.89,.009,.006)
      x+=w
    }
  }
  box(g,wood,0,3.377,.031,1.754,.163,.757,.034)
  for(let i=0;i<3;i++)candle(g,F,-.442+i*.213,3.456,.121,[.276,.443,.187][i],.075)
}
function roomHalos(root){
  const lamps=[]
  root.updateWorldMatrix(true,true)
  root.traverse(o=>{if(o.isSprite)lamps.push(o)})
  const glow=new T.ShaderMaterial({
    uniforms:{gradient:{value:lamps[0].material.map}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 v;
      varying vec3 tint;
      void main(){
        vec4 mv=modelViewMatrix*instanceMatrix[3];
        mv.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        gl_Position=projectionMatrix*mv;
        tint=instanceColor;
        v=uv;
      }`,
    fragmentShader:`
      uniform sampler2D gradient;
      varying vec2 v;
      varying vec3 tint;
      void main(){
        vec4 t=texture2D(gradient,v);
        gl_FragColor=vec4(tint*t.rgb,t.a);
      }`
  })
  const sprites=at(root,new T.InstancedMesh(new T.PlaneGeometry(1,1),glow,lamps.length))
  sprites.frustumCulled=false
  for(const [i,lamp] of lamps.entries()){
    sprites.setMatrixAt(i,lamp.matrixWorld)
    lamp.removeFromParent()
  }
  const c=new T.Color()
  return ()=>{
    for(let i=0;i<lamps.length;i++){
      const {color,opacity}=lamps[i].material
      sprites.setColorAt(i,c.copy(color).multiplyScalar(opacity))
    }
    sprites.instanceColor.needsUpdate=true
  }
}
export function room(scene,u){
  const F=fabrics()
  const root=group(scene),fixed=group(root)
  walls(fixed,F,u)
  casement(fixed,F,u)
  const {fire:flame,hands}=fireplace(fixed,F,u,root)
  couch(fixed,F)
  ottoman(fixed,F)
  readingLamp(fixed,F,root)
  armoire(fixed,F)
  sideBooks(fixed,F)
  const side=group(root)
  sideboard(side,F,root)
  keepsakes(side,F,root)
  const targets=[]
  function receiveLight(o){
    if(!o.isMesh||o.material.transparent||o.material.isShaderMaterial)return
    const geometry=o.geometry
    if(!geometry.boundingSphere)geometry.computeBoundingSphere()
    if(geometry.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()>.24){
      if(!geometry.boundingBox)geometry.computeBoundingBox()
      targets.push(o)
    }
  }
  root.updateMatrixWorld(true)
  fixed.traverse(receiveLight)
  side.traverse(receiveLight)
  batch(side)
  const gift=presents(root,F)
  gift.body.updateWorldMatrix(true,true)
  gift.body.traverse(receiveLight)
  batch(fixed)
  const candles=[]
  root.traverse(o=>{if(o.userData.wick)candles.push(o.userData.wick)})
  dust(root,u)
  driftingGlow(root,u)
  at(root,new T.HemisphereLight(0xb3ceff,0xd18c69,.52))
  const moon=at(root,new T.DirectionalLight(0x87beff,1.24),.4,4.7,-3.79)
  moon.target=at(root,new T.Object3D(),-.3,0,1.5)
  moon.castShadow=true
  Object.assign(moon.shadow.camera,{left:-7,right:7,bottom:-5,top:5,near:.1,far:16})
  moon.shadow.mapSize.set(1024,1024)
  moon.shadow.bias=-.0002;moon.shadow.normalBias=.018;moon.shadow.radius=1.6
  at(root,new T.DirectionalLight(0xffd9a8,.68),-3,4,4)
  lamp(root,0x69beff,28.2,7.36,.62,3.232,-2.88)
  lamp(root,0xffbc70,7.3,6.1,2.678,3.281,.658)
  lamp(root,0xff993a,3.15,5.13,-.79,1.512,2.68)
  halo(root,0x327cfc,.26,2.835,-3.792,7.17,5.76,.196)
  const glows=roomHalos(root)
  const animated=new Set()
  gift.body.traverse(o=>animated.add(o))
  function partition(){
    root.updateWorldMatrix(true,true)
    root.traverse(o=>{
      if(!o.isMesh||o.material.isShaderMaterial||o.userData.dynamic||animated.has(o))return
      if(o.material===F.planks||o.material===F.rug)return
      o.layers.set(2)
      o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false
    })
  }
  return {
    root,F,gift,flame,targets,partition,
    update(t,elapsed){
      hands(elapsed)
      for(const {wick,glow,phase} of candles){
        const flame=1+.117*sin(6.11*t+phase)+.073*cos(10.47*t+phase*.6)
        wick.scale.y=.053*flame
        wick.rotation.z=.123*sin(t*5.39+phase)
        glow.material.opacity=.53*flame
      }
      glows()
      flame.intensity=10.4+1.25*sin(8.7*t)+.846*sin(18.9*t)+1.085*cos(t*5.41)
    }
  }
}
