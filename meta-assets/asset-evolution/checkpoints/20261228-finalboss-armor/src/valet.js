// Neil. Curved, tapered strokes and a continuous sculpted face, all in model
// space so that the drawing survives a turn, a bow and the bell's report.
import {T,f,v,group,tau,sn,cs,gold,brass,hi,bone} from './forge.js'
import {shadowUniforms,shadowCode} from './shadows.js'
const sides=[-1,1],coat=0x231e24,satin=0x403438,shoe=0x14111a,
 skin=0xcd6349,blush=0xd55840,crease=0x782f29,line=0x381923,
 ivory=0xffebcf,pearl=0xe5c6aa,white=0xfff5df
const portrait=new T.ShaderMaterial({
 side:T.DoubleSide,uniforms:shadowUniforms,
 vertexShader:`attribute vec3 pigment;varying vec3 c,N,W,P;
 void main(){c=pigment;P=position;N=normalMatrix*normal;
 W=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`,
 fragmentShader:`${shadowCode}
 varying vec3 c,N,W,P;
 void main(){
  vec3 n=normalize(N);if(n.z<0.)n=-n;
  vec3 worldN=n*mat3(viewMatrix);
  float lit=dot(n,normalize(vec3(-.52,.78,.49)));
  float shape=.51+.23*smoothstep(-.26,.02,lit)+.25*smoothstep(.16,.8,lit);
  float edge=1.-abs(dot(worldN,normalize(cameraPosition-W)));
  float occlusion=inShade(W+worldN*.019,.0013);
  float warm=step(.41,c.r-c.g);
  vec3 base=c*mix(vec3(1.,.71,.81),vec3(1.02,1.,.97),shape*shape)*shape;
  base*=1.-occlusion*vec3(.19,.25,.24);
  float gloss=.69*pow(max(0.,dot(n,normalize(vec3(-.35,.49,1.)))),31.);
  base+=vec3(1.,.8,.6)*gloss*(.072+.15*warm);
  base+=vec3(.22,.14,.13)*smoothstep(.81,1.,lit)*(.29+.24*warm);
  base+=vec3(.24,.67,.7)*smoothstep(.42,.81,edge)*smoothstep(.0,.86,n.y-.55*n.x);
  base+=vec3(.97,.31,.13)*smoothstep(.64,.95,edge)*max(0.,n.x)*.5;
  base=mix(base,vec3(.081,.035,.043),.78*smoothstep(.83,.97,edge));
  gl_FragColor=vec4(base,1.);
 }`
})
function sew(b,p,...at){
 const mesh=b.mesh(p,...at);mesh.material=portrait
 return mesh
}
// Cubic interpolation of both the centreline and thickness of a stroke.
function curve(row,u){
 const k=Math.floor(u),t=u-k,a=row[Math.max(0,k-1)],b=row[k],c=row[Math.min(k+1,row.length-1)],d=row[Math.min(k+2,row.length-1)]
 return b.map((x,i)=>x+.5*t*(c[i]-a[i]+t*(2*a[i]-5*x+4*c[i]-d[i]+t*(3*(x-c[i])+d[i]-a[i]))))
}
function stroke(b,col,points,s=1,n=7,steps=3){
 let prev,axis
 const path=Array.from({length:(points.length-1)*steps+1},(_,i)=>curve(points,i/steps))
 for(let i=0;i<path.length;i++){
  const [x,y,z,r]=path[i]
  const t=v(...path[Math.min(i+1,path.length-1)]).sub(v(...path[Math.max(i-1,0)])).normalize()
  if(!axis)axis=Math.abs(t.z)<.92?v(0,0,1):v(0,1,0)
  const across=v().crossVectors(t,axis).normalize()
  axis=v().crossVectors(across,t)
  const ring=Array.from({length:n},(_,j)=>{
   const a=tau*j/n,pt=v(x,y,z).addScaledVector(axis,cs(a)*r).addScaledVector(across,sn(a)*r)
   return [s*pt.x,pt.y,pt.z]
  })
  if(prev)for(let j=0;j<n;j++){
   const k=(j+1)%n
   b.quad(col,prev[j],prev[k],ring[k],ring[j])
  }
  prev=ring
 }
}
// The jaw, jowls, cheeks, recessed temples and brow share one skin.
const skull=[
 [-.291,.01,.02,.13],[-.269,.117,.125,.119],[-.221,.217,.197,.097],
 [-.142,.291,.238,.063],[-.065,.303,.269,.025],[.019,.284,.266,.003],
 [.09,.299,.278,0],[.186,.275,.253,-.009],[.256,.223,.208,-.01],
 [.308,.14,.137,-.014],[.334,.065,.071,-.019],[.34,.002,.002,-.019]
]
const bump=(x,w)=>Math.exp(-((x/w)**2))
function relief(x,y){
 const u=Math.abs(x)
 return .042*bump(u-.19,.088)*bump(y+.093,.078)
  +.044*bump(u,.136)*bump(y+.216,.063)
  -.035*bump(u-.121,.076)*bump(y-.021,.041)
  +.025*bump(u-.108,.095)*bump(y-.082,.036)
  +.019*bump(x,.05)*bump(y-.018,.104)
}
function sculpt(b){
 const ringCount=64,m=(skull.length-1)*4
 const rings=Array.from({length:m+1},(_,i)=>{
  const [y,w,d,off]=curve(skull,i/4)
  return Array.from({length:ringCount},(_,j)=>{
   const a=tau*j/ringCount,x=w*sn(a)
   return [x,y,off+d*cs(a)+Math.max(0,cs(a))*relief(x,y)]
  })
 })
 const wrap=j=>(j+ringCount)%ringCount
 const normals=rings.map((row,i)=>row.map((pt,j)=>{
  const side=v(...row[wrap(j+1)]).sub(v(...row[wrap(j-1)]))
  const up=v(...rings[Math.min(m,i+1)][j]).sub(v(...rings[Math.max(0,i-1)][j]))
  return side.cross(up).normalize()
 }))
 for(let i=0;i<m;i++)for(let j=0;j<ringCount;j++){
  const k=wrap(j+1)
  for(const [r,q] of [[i,j],[i,k],[i+1,k],[i,j],[i+1,k],[i+1,j]]){
   const p=rings[r][q],u=Math.abs(p[0]),y=p[1]
   const cheek=bump(u-.195,.09)*bump(y+.076,.08)
   const shade=bump(u-.127,.09)*bump(y-.02,.065)
   b.norm.push(b.pos.length,...normals[r][q].toArray())
   b.pos.push(...p);b.rgb.push(.78+.11*cheek-.24*shade,.365-.076*cheek-.18*shade,.267-.031*cheek-.123*shade)
  }
 }
 // Wrinkles follow the forehead, including the centre of the frown.
 for(let k=0;k<3;k++){
  const points=[]
  for(let j=-6;j<=6;j++){
   const u=j/6,x=u*(.191-.024*k),y=.13+.031*k+.014*sn(4*u*u)+.004*sn(8*u)
   let i=skull.findIndex(p=>p[0]>=y)-1
   const [,w,d,z]=curve(skull,i+(y-skull[i][0])/(skull[i+1][0]-skull[i][0]))
   const r=Math.sqrt(1-(x/w)**2)
   points.push([x,y,z+r*(d+relief(x,y))+.001,.0036*(1-u*u)])
  }
  stroke(b,0x8e3f32,points,1,5,1)
  stroke(b,0xe6825c,points.map(([x,y,z,r])=>[x,y+.005,z-.002,r*.75]),1,5,1)
 }
}
function features(n){
 const b=f(),eyes=f(),frames=f()
 sculpt(b)
 // Bridge, nostrils, cleft chin and a lopsided, unimpressed smile.
 b.orb(skin,0,.006,.295,.049,.094,.062,[-.4,0,0],18)
 b.orb(blush,0,-.034,.365,.076,.057,.068,undefined,24)
 b.orb(0xffb28a,-.021,-.01,.424,.017,.008,.003,undefined,10)
 stroke(b,line,[[-.176,-.115,.276,.001],[-.121,-.149,.303,.008],[0,-.146,.317,.008],[.115,-.142,.305,.007],[.176,-.104,.279,.001]])
 stroke(b,crease,[[0,-.188,.337,0],[-.006,-.205,.339,.003],[.001,-.222,.336,0]])
 for(const s of sides){
  const pen=(col,points,count=7)=>stroke(b,col,points,s,count)
  b.orb(0xb94733,s*.058,-.05,.351,.034,.026,.037,undefined,14)
   .orb(crease,s*.053,-.061,.387,.017,.009,.005,[0,0,-s*.23])
  // Deep inset ears with a rolled rim and a little lobe.
  const outer=[[.24,.017,.066,.012],[.324,.016,.041,.021],[.479,.046,-.071,.004],[.392,-.039,.005,.012],[.31,-.102,.054,.021],[.269,-.087,.067,.005]]
  for(let i=0;i<outer.length-1;i++){
   const pt=([x,y,z])=>[s*x,y,z]
   b.tri(0x91362a,pt(outer[i]),pt(outer[i+1]),[s*.329,-.039,.009])
   b.tri(skin,pt(outer[i]),pt(outer[i+1]),[s*.301,-.03,-.044])
  }
  pen(skin,outer,10)
  pen(0x582022,[[.299,-.06,.049,.006],[.326,-.026,.037,.014],[.406,.017,-.011,0]])
  pen(blush,[[.303,-.011,.056,.009],[.347,-.036,.034,.006],[.306,-.076,.051,.002]])
  // Horns curve back in a single crescent, with a cool catching edge.
  b.orb(crease,s*.245,.169,0,.066,.059,.073,undefined,16)
  pen(shoe,[[.231,.159,.013,.063],[.294,.209,-.026,.047],[.339,.291,-.077,.028],[.308,.413,-.147,.001]],14)
  pen(0x907570,[[.252,.21,.03,0],[.304,.243,-.018,.005],[.337,.295,-.053,.002],[.308,.41,-.146,0]])
  // White swept-back sideburns, tapering beyond the ears.
  for(let j=0;j<8;j++){
   const y=.112-j*.011,z=.108-.019*j
   pen([ivory,pearl,0xc69880,white][j%4],[[.252,y+.024,z,.009],[.309,y,z-.027,.023],[.373,y-.017,z-.117,.019],[.434+.035*sn(j*37),y+.026*cs(11*j),z-.247,.007],[.469+.042*sn(j*37),y+.043*cs(11*j),z-.311,0]])
  }
  pen(pearl,[[.321,.044,.081,.013],[.29,-.008,.124,.014],[.253,-.044,.161,0]])
  // Half-lidded eyes. The gold frames rest below the eyes on his nose.
  const lift=s===1?.009:0
  eyes.orb(0xf8d8b4,s*.12,.016,.246,.078,.033,.034,[0,s*.355,s*.12],20)
   .orb(0x54251c,s*.107,.021,.278,.028,.029,.012,undefined,16)
   .orb(0x210f15,s*.105,.025,.288,.017,.022,.007)
   .orb(white,s*.103-.006,.033,.296,.006)
  pen(0x8b3225,[[.037,.041,.285,.011],[.09,.047,.271,.022],[.143,.062,.242,.024],[.213,.033,.19,.008]])
  pen(line,[[.047,.012,.286,.004],[.102,.034,.291,.008],[.154,.042,.263,.007],[.207,.018,.211,.001]])
  pen(0xb94938,[[.048,.007,.281,.004],[.103,-.011,.278,.012],[.152,-.011,.256,.012],[.206,.011,.208,.003]])
  pen(crease,[[.063,-.018,.282,0],[.123,-.033,.277,.004],[.188,-.033,.236,.003],[.221,-.004,.189,0]])
  pen(crease,[[.196,.013,.215,0],[.232,.021,.166,.004],[.25,.038,.147,0]])
  pen(crease,[[.093,-.062,.312,0],[.157,-.104,.293,.005],[.183,-.139,.263,.004],[.147,-.185,.256,0]])
  pen(0x843022,[[.019,.133,.282,0],[.05,.083,.295,.018],[.157,.112,.246,.029],[.24,.082,.165,0]])
  for(let j=0;j<4;j++){
   const w=.005*j
   pen([0xad785b,pearl,ivory,white][j],[[.029,.11+w,.287,.003],[.063,.076+w+lift,.299,.014],[.15,.103+w+lift,.258,.017],[.2,.116+w+lift,.209,.011],[.254,.091+j*.016,.158,0]])
  }
  // A clipped, upswept moustache, drawn in locks instead of cylinders.
  for(let j=0;j<6;j++){
   const y=-.077-.009*j
   pen([pearl,ivory,white,ivory,pearl,0xc89878][j],[[.002,y,.346,.009],[.053,y-.006,.348,.015],[.105,y-.026,.325,.012],[.157,y-.036+.008*j,.298,.006],[.194,y-.013+.008*j,.277,0]])
  }
  const frame=[]
  for(let j=0;j<=32;j++){
   const a=tau*j/32
   frame.push([.139+.081*sn(a),-.065+.059*cs(a),.344-.027*sn(a)+.008*cs(a),.005])
  }
  stroke(frames,gold,frame,s,7,1)
  stroke(frames,gold,[[.218,-.059,.319,.005],[.277,-.033,.196,.006],[.304,.019,.058,.005],[.303,-.017,-.016,.004]],s)
 }
 stroke(frames,gold,[[-.067,-.037,.371,.005],[-.039,.004,.402,.006],[0,.013,.409,.007],[.039,.004,.402,.006],[.067,-.037,.371,.005]])
 n.head=sew(b,n.body,0,1.145,.145)
 n.eyes=sew(eyes,n.head)
 n.glasses=sew(frames,n.head)
}

function dress(n){
 const b=f()
 // Morning coat, pronounced belly, high waist and split tails.
 b.loft(coat,[[.148,.16,.169],[.207,.294,.249],[.376,.405,.313],[.52,.431,.337],
  [.731,.41,.301],[.876,.39,.261,0,-.044],[.958,.302,.219,0,-.048],[1,.16,.134]],24)
 b.orb(0x75401e,0,.556,.137,.306,.332,.244,undefined,28)
 b.orb(pearl,0,.76,.239,.191,.20,.146,undefined,24)
 for(let i=0;i<3;i++){
  b.orb(shoe,0,.732-i*.055,.388-i*.006,.012)
  b.orb(gold,0,.543-i*.078,.387-.014*i,.019)
 }
 for(const s of sides){
  const x=s*.155
  b.loft(coat,[[0,.093,.089,x],[.079,.115,.115,x],[.095,.124,.112,x,.006],[.149,.11,.117,x],[.255,.153,.147,x],[.41,.157,.161,x]],14)
  b.tube(shoe,x,-.002,0,.079,.076,.144)
  b.orb(shoe,x,-.083,.052,.099,.066,.172,undefined,18)
   .orb(0x100e15,x,-.128,.048,.11,.019,.185,undefined,18)
   .box(brass,x,-.031,.142,.09,.043,.02,[.54,0,0]).box(shoe,x,-.03,.154,.069,.026,.02,[.54,0,0])
  b.tri(coat,[0,.648,-.303],[.357*s,.59,-.173],[s*.259,.034,-.473])
   .tri(shoe,[.357*s,.59,-.173],[s*.259,.034,-.473],[s*.187,.378,-.35])
  b.quad(coat,[.334*s,.805,.148],[0,.298,.304],[.145*s,.238,.241],[.321*s,.531,.255])
  b.tri(satin,[.274*s,.909,.162],[.329*s,.735,.209],[.109*s,.669,.342])
  b.quad(satin,[.112*s,.689,.344],[.307*s,.659,.257],[.051*s,.327,.333],[0,.321,.346])
  stroke(b,0x141018,[[.278,.898,.197,.007],[.183,.764,.311,.009],[.104,.609,.374,.009],[0,.32,.342,.008]],s)
  stroke(b,brass,[[.19,.79,.281,.008],[.107,.64,.353,.008],[0,.559,.384,.007]],s)
  b.quad(ivory,[.022*s,.844,.339],[.22*s,.788,.297],[.271*s,.965,.177],[.046*s,.93,.312])
   .tri(pearl,[.22*s,.788,.297],[.271*s,.965,.177],[.322*s,.855,.161])
  b.orb(shoe,s*.076,.814,.386,.073,.054,.031,[0,0,s*.24],15)
  b.tri(satin,[s*.111,.845,.414],[s*.028,.817,.422],[s*.105,.815,.413])
  const arm=group(n.body,s*.367,.808,-.019),sleeve=f()
  sleeve.orb(coat,0,-.036,0,.141,.161,.153,undefined,18)
  sleeve.loft(coat,[[-.508,.096,.096,0,.112],[-.398,.122,.113,0,.049],[-.321,.114,.117,0,.017],
   [-.283,.13,.119,0,.019],[-.243,.12,.135],[-.134,.138,.135],[-.039,.141,.132]],16)
  sleeve.tube(pearl,0,-.517,.116,.095,.099,.065,14,[-.31,0,0])
  for(let j=0;j<3;j++)sleeve.orb(gold,s*.092,-.463+.037*j,.143-.02*j,.014)
  sleeve.orb(ivory,0,-.59,.158,.075,.079,.072,undefined,14)
  for(let i=0;i<4;i++)sleeve.orb(pearl,-.049+.033*i,-.639+.005*Math.abs(i-1.5),.18,.022,.046,.041,[-.33,0,0])
  sleeve.orb(ivory,-s*.06,-.594,.208,.028,.067,.032,[-.51,0,-s*.36])
  sew(sleeve,arm);n.arms.push(arm)
 }
 b.orb(coat,0,.814,.403,.046,.047,.036)
 b.tri(ivory,[.223,.624,.298],[.261,.652,.286],[.28,.627,.284])
 for(let j=0;j<22;j++){
  const t=j/21
  b.rim(j%2?brass:gold,.024+.31*t,.472-.101*sn(Math.PI*t)+.024*t,.382-.149*t*t,.012,.0036,[0,j%2?1:0,0],8)
 }
 sew(b,n.body)
 // The linen hangs from his bent arm. Its tip swings clear of the glove.
 const linen=f()
 for(let j=0;j<10;j++){
  const panel=(t,y)=>[.093+.038*cs(t*5.1)+y*.025,-y,.28*(t-.5)+.01*sn(y*11)]
  for(const [lo,high,col] of [[0,.33,ivory],[.33,.339,0xa26c44],[.339,.35,pearl],[.35,.355,brass],[.355,.378,ivory]]){
   const t=j/10
   linen.quad(j%4===1&&col===ivory?pearl:col,panel(t,lo),panel(t+.1,lo),panel(t+.1,high),panel(t,high))
  }
 }
 n.linen=sew(linen,n.arms[1],0,-.383,.079)
}
export function tailorValet(n){
 features(n)
 dress(n)
}
export function poseButler(n,t,fright,bow,carry){
 n.body.position.y=.146
 n.body.rotation.x=.48*bow-.3*fright
 n.head.position.y=1.145+.007*sn(2.6*t)
 n.head.rotation.set(-.126+.029*sn(t*2)+bow*.32,-.062+.116*sn(t*1.82),.042-.16*fright)
 const blink=Math.max(0,1-Math.abs(t%4.7-3.9)*11)
 n.eyes.scale.y=1-.97*blink
 n.arms[0].rotation.set(carry?-1.12:-.25-2.6*fright,0,-.113)
 n.arms[1].rotation.set(-.52-2.34*fright-.84*bow,-.4,.133)
 n.linen.rotation.x=-n.arms[1].rotation.x-bow*.48
 n.glasses.position.y=1.27*fright
 n.glasses.rotation.z=-.82*fright
 n.tray.visible=!!carry&&!fright
 // Keep the salver on the palm, even during the bell gag.
 n.tray.position.set(0,-.6,.158).applyQuaternion(n.arms[0].quaternion).add(n.arms[0].position)
 n.tray.position.y+=.086
}
