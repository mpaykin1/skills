import {echoDelay} from './combat.js'
import {tailorValet} from './valet.js'
export {poseButler} from './valet.js'
import {cloak,pauldron,flutes} from './regalia.js'
import {silk,thread,clothe} from './tailor.js'
import {T,group,v,f,pi,tau,sn,cs,clamp,lerp,rise,gold,brass,hi,iron,ink,black,red,silver,bone,blue,ember,cyan,discard,shadow,shine,sprite} from './forge.js'
import {relic,shield} from './relics.js'
const flat=[pi/2,0,0],sides=[-1,1],wood=0xc27a3b,oak=0x673215,slate=0x494659
function life(p,rad){
 const root=group(p),sh=shadow(root,rad*2.45,rad*1.4),pivot=group(root),body=group(pivot)
 return {root,sh,pivot,body,arms:[],legs:[],yaw:0,walk:0,phase:0}
}
const helmetGlow=shine(0xff340b,.94)
function helm(p){
 const head=group(p,0,1.93,.075)
 let shell=f().loft(black,[[-.51,.23,.34,0,.08],[-.17,.55,.51],[.13,.55,.52],[.36,.46,.5],[.58,.26,.32],[.64,0,0]],12)
 for(let s of sides){
  // Cheek plate, brow, and flared neck lames around a deep red visor.
  let a=[0,.13,.74],b=[s*.51,.29,.31],c=[s*.45,.51,.01],d=[0,.57,.24],e=[s*.052,-.53,.55],g=[s*.43,-.03,.41]
  shell.quad(iron,a,b,c,d).tri(slate,a,d,[0,.21,.6])
  shell.tri(gold,a,b,[s*.49,.34,.28])
  shell.quad(black,[s*.064,.001,.688],g,[s*.48,-.37,.22],e).tri(iron,g,[s*.064,.001,.688],e)
  shell.tri(gold,[s*.45,.01,.413],e,[s*.46,-.022,.409])
  shell.tri(ember,[0,.122,.741],[s*.475,.259,.333],[0,-.008,.701])
  shell.tri(0xffbd43,[0,.09,.747],[s*.378,.212,.42],[0,.04,.74])
  for(let i=0;i<3;i++){
   let t=.21-i*.195,h=.55+i*.04
   shell.quad(i%2?iron:black,[s*.41,t+.12,.26],[s*h,t+.16,-.12],[s*(h+.13),t-.32,-.42],[s*.49,t-.067,.18])
   shell.tri(slate,[s*h,t+.16,-.12],[s*.43,t+.25,-.27],[s*(h+.13),t-.32,-.42])
  }
  for(let j=0;j<3;j++){
   const x=.138+j*.071,z=.623-j*.052
   shell.rod(ink,[s*x,-.086+j*.016,z+.013],[s*(x-.047),-.34+j*.078,z-.045],.019,.007)
   shell.orb(hi,s*(.384+j*.058),.343-j*.046,.361-j*.055,.022)
  }
  const points=[[.16,.26,.52,.086],[.34,.54,.36,.16],[.51,.74,.18,.14],[.56,.94,-.125,.097],[.422,1.075,-.415,.063],[.22,1.095,-.66,0]]
  shell.loft(gold,points.map(([x,y,z,r])=>[y,r,r*1.5,s*x,z]),6)
  shell.loft(brass,points.map(([x,y,z,r])=>[y,r*.86,r*1.6,s*(x+.055),z-.02]),6)
  shell.rod(iron,[s*.44,.36,.019],[s*.67,.59,-.88],.18,.003)
 }
 shell.tri(ember,[-.043,.14,.742],[.043,.14,.742],[0,-.54,.569])
 shell.loft(gold,[[.145,.012,.019,0,.752],[.454,.07,.091,0,.518],[.709,.092,.105,0,.254],[.969,.073,.108,0,-.081],[1.211,.042,.113,0,-.507],[1.251,0,0,0,-1.022]],9)
 for(const s of sides)for(let k=0;k<4;k++){
  const x=s*(.38+.035*k),y=.43-k*.21
  shell.tri(black,[x,y,.34],[s*.60,y+.015,-.04],[s*(.825+k*.041),y-.284,-.731])
  shell.rod(k?brass:gold,[x,y,.34],[s*.60,y+.015,-.04],.014,.005)
 }
 shell.mesh(head);head.light=sprite(head,helmetGlow,.86,0,.064,.73)
 return head
}
export function boss(p){
 const m=life(p,1.46),b=m.body
 let chest=f().loft(black,[[-.11,.52,.49],[.66,.71,.5],[1.31,1.025,.61],[1.65,.72,.51],[1.78,.44,.32]],10)
 for(let j=0;j<4;j++){
  let w=.58+j*.086,t=.16+j*.23
  chest.loft(j%2?iron:black,[[t,w,.55],[t+.28,w+.13,.56]],10)
  chest.loft(j===0?gold:brass,[[t,w+.01,.56],[t+.05,w+.025,.568]],10)
 }
 for(let s of sides){
  chest.quad(iron,[0,.54,.62],[s*.95,.95,.34],[s*1.05,1.57,.29],[0,1.54,.77])
  chest.tri(0x202232,[0,.54,.62],[s*.55,1.1,.64],[0,1.54,.77])
  chest.rod(gold,[0,.54,.64],[s*.94,.97,.38],.044,.01)
  for(let k=0;k<3;k++){
   let y=-k*.215+.1
   chest.quad(k%2?iron:black,[s*.13,y+.28,.499],[s*.8,y+.24,.31],[s*.98,y-.16,.31],[s*.38,y-.31,.416])
   chest.rod(k===2?gold:brass,[s*.98,y-.17,.316],[s*.38,y-.31,.42],.025)
  }
  chest.rod(red,[0,1.6,.48],[s*.99,1.52,.18],.214,.28)
  chest.rim(gold,s*.71,1.43,.608,.138,.039)

 }
 chest.sun(0,.206,.64,.206).mesh(b)
 m.head=helm(b)
 for(let s of sides){
  let leg=group(b,.432*s,.03,0)
  f().tube(ink,0,-.45,0,.334,.26,.89).loft(iron,[[-.71,.249,.25],[-.3,.395,.35],[0,.316,.3]],8).mesh(leg)
  const knee=group(leg,0,-.84,0)
  const boot=f();flutes(boot,'shin',s)
  boot.orb(iron,0,-.03,.16,.36,.39,.345).rod(gold,[0,-.34,.47],[0,.3,.43],.017,.071)
  .loft(black,[[-.79,.293,.3],[-.22,.322,.298],[-.126,.32,.35]],7)
  .loft(gold,[[-.65,.302,.319],[-.57,.302,.319]],8)
  .loft(iron,[[-.864,.341,.62,0,.212],[-.686,.332,.536,0,.15],[-.465,.225,.3]],9)
  .loft(brass,[[-.886,.35,.63,0,.223],[-.835,.35,.639,0,.223]],9)
  .rod(gold,[0,-.81,.866],[0,-.52,.34],.05,.005).mesh(knee)
  m.legs.push({leg,knee})
  let arm=group(b,s*.974,1.298,.014),pad=group(arm),hand=group(arm,0,-.84,0),fist=group(hand,0,-.85,0)
  f().tube(ink,0,-.49,0,.31,.28,.9).orb(brass,0,-.83,0,.291).mesh(arm)
  let plate=f();pauldron(plate,s);plate.mesh(pad)
  const vambrace=f();flutes(vambrace,'arm',s)
  vambrace.loft(iron,[[-.73,.237,.25],[-.28,.34,.352],[-.11,.388,.376,0,0,.125]],16)
  .tube(gold,0,-.61,0,.281,.267,.1).tube(brass,0,-.27,0,.361,.345,.067).mesh(hand)
  let fingers=f().orb(black,0,.046,0,.288,.335,.315)
  for(let j=0;j<4;j++)fingers.box(iron,0,.21-j*.12,.16,.482,.103,.27,[0,0,s*.09])
  fingers.orb(brass,-s*.19,.145,.155,.115,.17,.131).mesh(fist)
  m.arms.push({arm,hand,fist,pad})
 }
 m.cape=cloak(b,red)
 m.guard=shield(true).mesh(b,-.18,.789,1.09)
 m.guard.visible=false
 m.weapon=group(b)
 m.wings=[]
 for(let j=0;j<3;j++)for(let s of sides){
  let wing=f()
  for(let i=0;i<9;i++){
   const w=i/9
   wing.rod(i%2?hi:bone,[s*.28,0,0],[s*(3.7-w*1.98),1.1-2.45*w,.1],.285,0,5)
   wing.rod(brass,[s*.14,0,.14],[s*(2.41-w),.76-w*1.44,.18],.117,.006,6)
  }
  m.wings.push(wing.mesh(b,.35*s,1.4-j*.32,-.42))
 }
 m.load=(id,outfit)=>{
  discard(m.tool);m.tool=relic(id,outfit.coat);m.weapon.add(m.tool)
  m.cape.surface.material.dispose();discard(m.cape.root)
  m.cape=cloak(b,silk[outfit.cape],outfit.cape,thread[outfit.cape])
  clothe(m,outfit)
 }
 return m
}
export function knight(p,dummy=false){
 const m=life(p,.842),b=m.body;m.dummy=dummy
 const suit=f()
 if(dummy){
  suit.tube(wood,0,.413,0,.386,.317,.96,11).tube(oak,0,.044,0,.35,.348,.149)
  .box(wood,0,.69,0,1.114,.23,.273).sun(0,.508,.381,.271).mesh(b)
  const base=f().box(oak,0,.18,0,1.185,.14,.5)
  for(let s of sides)base.tube(brass,s*.434,.187,.26,.203,.203,.132,11,flat).rim(iron,s*.434,.187,.339,.174,.035)
  m.cart=base.mesh(m.pivot)
 }else{
  suit.loft(silver,[[-.1,.28,.214],[.514,.419,.28],[.75,.39,.219],[.844,.21,.17]])
  .box(blue,0,.22,.252,.44,1.035,.041).sun(0,.455,.3,.214,hi)
  .tube(oak,0,.087,0,.342,.359,.106).box(gold,0,.085,.307,.152,.136,.04)
  .loft(blue,[[.77,.398,.266],[.86,.4,.26],[.89,.23,.19]])
  .quad(blue,[-.39,.78,-.16],[.39,.78,-.16],[.49,-.59,-.54],[-.546,-.42,-.58]).mesh(b)
 }
 for(let s of sides){
  let leg=group(b,s*.19,0,0),knee=group(leg,0,-.45,0)
  f().tube(dummy?oak:iron,0,-.21,0,.144,.107,.447,7).mesh(leg)
  f().orb(dummy?brass:silver,0,0,.062,.135,.145,.135).tube(dummy?wood:silver,0,-.199,0,.115,.092,.399,8)
  .box(dummy?oak:iron,0,-.38,.066,.242,.162,.41).mesh(knee)
  m.legs.push({leg,knee})
  const arm=group(b,s*.413,.663,.015),hand=group(arm,0,-.411,0),fist=group(hand,0,-.4,0)
  f().orb(dummy?brass:silver,0,0,0,.196,.211,.215).tube(dummy?wood:iron,0,-.207,0,.111,.098,.412,9)
   .tube(dummy?oak:hi,0,-.119,0,.185,.192,.05).mesh(arm)
  f().tube(dummy?wood:silver,0,-.181,0,.105,.096,.365,9).orb(dummy?brass:iron,0,0,0,.114).mesh(hand)
  f().orb(dummy?wood:iron,0,0,0,.121,.152,.119).mesh(fist)
  m.arms.push({arm,hand,fist})
 }
 const head=group(b,0,1.11,0),hat=f()
 if(dummy){
  let face=f().tube(wood,0,0,0,.269,.262,.617,13)
  for(let s of sides)face.orb(bone,s*.111,.014,.25,.079,.102,.049).orb(ink,s*.109,.014,.293,.028,.042,.01)
  face.orb(ink,0,-.161,.261,.047,.075,.023).mesh(head)
  hat.tube(silver,0,.068,0,.32,.344,.293).tube(iron,0,-.069,0,.372,.373,.044)
  .rod(ink,[.263,.056,0],[.82,.188,0],.036,.058).rim(iron,.85,.19,0,.052,.023)
 }else{
  f().orb(ink,0,-.083,0,.219,.222,.197).mesh(head)
  hat.loft(silver,[[-.48,.241,.27],[-.28,.277,.291],[.019,.277,.27],[.138,.174,.183],[.179,0,0]],12)
  .tube(gold,0,0,0,.309,.31,.056,14).box(black,0,-.136,.243,.442,.134,.079)
  for(let s of sides){
   hat.orb(bone,s*.089,-.142,.285,.056,.042,.017).orb(ink,s*.094,-.143,.31,.019,.025,.011)
   hat.rod(hi,[s*.231,-.011,.154],[s*.145,-.411,.236],.025)
  }
  for(let i=-2;i<=2;i++)hat.box(iron,i*.057,-.323,.283-Math.abs(i)*.016,.025,.126,.052)
  hat.tube(gold,0,.172,0,.063,.089,.176)
 }
 m.head=head;m.hat=hat.mesh(head,0,.226,0)
 if(!dummy){
  m.plume=f().loft(blue,[[0,.04,.066],[.26,.12,.206,0,-.073],[.34,.082,.212,0,-.272],[.24,.052,.15,0,-.541],[.01,.029,.114,0,-.606],[-.12,0,0,0,-.688]],7).mesh(m.hat,0,.24,0)
 }
 m.shield=shield().mesh(b,-.373,.446,.568)
 m.sword=f().box(dummy?oak:silver,0,.511,0,.115,1.271,.046).tube(dummy?oak:silver,0,1.214,0,.001,.076,.159,4)
 .box(gold,0,.081,0,.449,.067,.136).orb(brass,0,-.214,0,.075).mesh(b)
 let flowers=f()
 for(let i=0;i<7;i++){
  let a=2.4*i,x=.17*cs(a),y=.48+.09*sn(4*a)
  flowers.rod(0x568743,[0,-.065,0],[x,y,.11*sn(a)],.014)
  for(let k=0;k<5;k++)flowers.orb(bone,x+.057*sn(k*tau/5),y+.057*cs(k*tau/5),.11*sn(a),.041)
  flowers.orb(gold,x,y,.11*sn(a)+.039,.037)
 }
 m.flowers=flowers.mesh(b)
 return m
}
export function butler(p){
 const n=life(p,.52),b=n.body
 tailorValet(n)
 const tray=f().tube(silver,0,0,0,.38,.336,.039,17).rim(hi,0,.016,0,.375,.016,flat)
 n.tray=tray.mesh(b,-.482,.624,.604)
 n.plugs=sides.map(s=>{
  let wad=f().orb(bone,0,.099,0,.109,.096,.11,undefined,14)
  for(let i=0;i<11;i++)wad.orb(i%2?bone:0xf7e9cd,.087*sn(3*i),.118+.041*sn(7*i),.087*cs(3*i),.045)
  return wad.mesh(n.tray,.172*s,0,0)
 })
 n.cups=sides.map(s=>f().tube(bone,0,.028,0,.127,.106,.023).tube(bone,0,.107,0,.094,.059,.135)
  .rim(gold,0,.175,0,.09,.011,flat).tube(0x72391f,0,.175,0,.081,.081,.008)
  .rim(hi,s*.09,.117,0,.043,.014).mesh(n.tray,s*.162,.01,0))
 return n
}
export function walk(m,dt,moving,speed=1){
 m.walk=lerp(m.walk,moving?1:0,1-Math.exp(-dt*18))
 m.phase+=dt*speed*(moving?10:4)
}
export function poseBoss(m,t,s){
 const {body:b,head:h,arms,legs}=m,a=s.outfit,run=m.walk,p=m.phase,breath=sn(t*2.84),look=s.charge,hit=s.hit,guard=s.guard?1:0,cast=s.cast,dead=s.fake,laugh=s.laugh
 const recover=s.recover,stomp=s.id===1?1:s.id===0?.87:.52,shake=laugh*(.055+.05*sn(t*23))
 m.pivot.rotation.y=m.yaw
 b.position.y=1.715+.034*breath+Math.abs(sn(p))*.122*run-.17*look-.14*hit-.92*dead+shake
 b.rotation.set(.018+.098*run-.34*look+.72*hit*stomp+.66*dead-.21*laugh+cast*.09,-.54*look+.22*hit,.034*sn(p)*run+shake)
 h.rotation.set(-.03+breath*.037+look*.146-hit*.47+dead*.455-laugh*(.366+.145*sn(t*21)),.085*sn(t*1.7)-.16*hit-.2*sn(m.yaw),-.056*guard)
 h.light.visible=dead<.62
 for(let i=0;i<2;i++){
  const sign=i?1:-1,step=sign*sn(p)*run,{leg,knee}=legs[i],{arm,hand,pad}=arms[i]
  leg.rotation.set(.56*step-.14-.345*look+(i?-.185:1.77)*hit*stomp-(i?1.17:.16)*dead,0,sign*(.206+.067*run))
  knee.rotation.x=.167+Math.max(0,cs(p)*sign)*.662*run+.348*look+(i?.175:.456)*hit+.986*dead
  arm.rotation.z=sign*(.26+.04*breath+cast*.86+.34*dead+.17*laugh)
  arm.rotation.x=i?-.153-.32*step-.61*guard-hit*1.94-.74*look-1.21*cast-laugh*.69:-.82+.14*step-1.21*guard-1.96*look-.95*hit+.29*recover
  hand.rotation.x=-.35-.36*guard-.233*look-.08*hit
  // Lower the idle sword arm so Rowan and his returning shield read in profile.
  if(!i&&s.close)arm.rotation.x+=s.close*.73*(1-look)*(1-hit)*(1-guard)
  arm.position.x=sign*(.974+.36*a.span)
  pad.rotation.x=-arm.rotation.x
  pad.rotation.z=-arm.rotation.z*.69+sign*.08
  pad.scale.setScalar((.932+.617*a.span)*(s.unbound?.8:1))
 }
 m.guard.visible=!!guard
 if(m.crown&&a.crown===3)m.crown.rotation.z=sn(t*.7)*.212
 const hand=arms[0].fist
 hand.updateWorldMatrix(true,false)
 let grip=b.worldToLocal(hand.getWorldPosition(v()))
 let close=clamp(hit+look*.95+guard)
 grip.lerp(v(-.66,1.58+look*.59-hit*.25,1.127),close)
 m.weapon.position.copy(grip)
 m.weapon.rotation.order='YXZ'
 const pitch=lerp((s.id===0?.446:s.id===1?.237:.574)+.039*sn(t*2.4)+s.reach*.16-look*(1.28+s.reach*.48)+.366*hit+dead*1.4,-.19,recover)
 const rest=1-clamp(look+hit+guard+recover+run)
 m.weapon.rotation.set(pitch-(s.close||0)*.25*rest-(s.id===0?.33:0)*rest,-.38-(s.id===0?.32:0)*rest,.36*(1-hit)+s.reach*.05+.19*recover+(s.id===0?.21:s.id===1?.602:0)*rest)
 if(s.id===1)m.tool.rotation.y=-pi/2+2.1*rest
 else if(s.id===11)m.tool.rotation.y=a.ladle?pi:0
 else m.tool.rotation.y=0
 if(m.tool.halo)m.tool.halo.rotation.z=t*1.69
 if(m.tool.chain){m.tool.chain.rotation.z=-.92+sn(t*3)*.22+2.41*hit;m.tool.chain.scale.y=.65+s.reach*.7}
 if(m.tool.clapper)m.tool.clapper.rotation.z=sn(t*5)*.27+hit*.67
 if(m.tool.banner)m.tool.banner.rotation.x=sn(t*2)*.15
 const wind=.12+a.wind*.185+run*.32+hit*.39+laugh*.153
 m.cape.flow.set(t,wind,a.train,run)
 m.wings.forEach((wing,i)=>{
  const k=i>>1,u=rise(k*.19,k*.19+.26,s.wings)
  wing.visible=u>.001;wing.scale.setScalar(u)
  wing.rotation.z=(i%2?1:-1)*(.89-k*.76+sn(t*3)*.106)
 })
}
// Damage animation is in local space so a fall follows the facing at contact.
export function poseKnight(m,t,s){
 const {body:b,head:h,arms,legs}=m,{age:d,cause:c,echo=0}=s
 let dummy=m.dummy,p=m.phase,run=m.walk,down=d>=0
 const is=(...names)=>names.includes(c)
 const pulse=(a,b)=>rise(a,b,d)
 let fall=pulse(.19,1.09),flail=down?Math.max(0,1-pulse(.43,1.11)):0,impact=down?Math.exp(-d*6):0
 let y=0,z=0,lean=0,twist=0,tilt=0,fold=0,cap=0
 let drop=fall,shieldspin=0
 if(down){
  if(dummy){
   cap=Math.max(0,d*(6.44-d*5.01));flail*=1.28
   lean=-1.16*sn(clamp(d/.94)*pi)*Math.exp(-.2*d)+.32*sn(17*d)*Math.exp(-d*2)
   z=-.83*pulse(0,.67)
   if(is('lift'))y=Math.max(0,d*(9-7*d))
   if(is('moon')){cap*=.43;lean-=.44*pulse(.04,.48);y=.19*sn(pi*clamp(d/.53))}
   if(is('spin','parry'))twist=tau*2*fall
   if(is('wax'))z=-1.65*fall
   if(is('valet')){lean=0;z=0;y=1.3*fall;cap=0}
   if(is('pit')){y=-3.6*pulse(.45,1.04);cap=0}
   if(is(1))lean+=.231*sn(71*d)*Math.exp(-d*2)
   if(is(6))y+=Math.abs(sn(d*7))*(1-fall)*(.52+s.n*1.38)
   if(is(5))lean=-fall*.66
   if(is(7))tilt=-fall*.53
   if(is(11)&&s.ladle)cap=0
   if(is('chair')){fold=fall;lean=0;z=-.73*fall}
   if(is('bees'))y=1.7*sn(fall*pi)
   if(is(3))twist=sn(d*44)*.32*flail
   drop=0
  }else{
   let side=is(7,'wax','parry',6,'spin','night'),front=is(4,'wave','parry','hound','safe')||is(11)&&s.ladle
   if(is(1,3,'chair','wax','valet','ring')){
    fold=pulse(.25,.94);drop=0
    if(is(1)){twist=.22*sn(d*80)*(1-fold);lean=sn(49*d)*.19*(1-fold)}
    if(is(3,'wax','chair'))z=-1.19*pulse(0,.65)
    if(is('chair')){lean=-.17*fold;z=-.73*fold}
    if(is('valet')){y=1.3*fall+.28*sn(d*26)*sn(fall*pi);fold*=.5}
    if(is('ring'))lean=fold*.37
   }else if(is('lift','bees')){
    y=Math.max(0,d*(10.02-7.76*d))+.24*Math.max(0,sn((d-1.29)*12))*Number(d>1.29&&d<1.55)
    drop=pulse(.52,1.3)
   }else if(is(6)){
    y=(.52+s.n*1.38)*Math.abs(sn(clamp(d/.864)*pi*2));drop=pulse(.94,1.47)
   }else if(is('pit')){
    y=-.44*pulse(0,.42);drop=pulse(.84,1.4);cap=Math.max(0,d*(4-4*d))
   }else if(is(5,0)){y=.32*sn(fall*pi);z=-.6*fall}
   else if(is(11)&&s.ladle){fold=.76*pulse(.16,.49);drop=pulse(.57,1.17);fold*=1-drop}
   else if(is(2,11)){y=.46*Math.abs(sn(clamp(d/.7)*pi*2));drop=pulse(.65,1.28)}
   else if(is('return')){drop=pulse(.35,1.04);fold=.65*pulse(.16,.41)*(1-drop)}
   else if(is(8,10,'first'))y=.45*sn(fall*pi)
   if(is('spin','parry'))twist=tau*(is('spin')?6:1)*pulse(0,1.31)
   if(is('return')){
    fold=.86*pulse(.08,.22)*(1-pulse(.28,.48));drop=pulse(.57,1.18)
    lean=-.61*sn(pi*pulse(.01,.33))+.26*sn(pi*pulse(.31,.69))
    z=-.45*pulse(.02,.68)
   }
   if(is('pit')){
    // Hang in the air a beat, then leave only the shield above the hatch.
    y=-3.64*pulse(.45,1.04);drop=0;cap=0;flail=1-pulse(.52,.99)
   }
   if(is('wave','first')){
    drop=pulse(.38,.99);front=false
    y=1.01*sn(pi*pulse(.22,1.02));z=-1.39*pulse(.19,.96)
   }
   if(is(0,'parry')){
    z=-1.32*pulse(.01,.86);y=1.04*sn(pi*pulse(.03,1.03))
   }
   if(is(7)){drop=pulse(.59,1.21);tilt=.119*sn(d*49)*(1-drop)}
   if(is(1)){y=.23*Math.abs(sn(d*28))*(1-fold);fold*=1.27}
   if(is('wax')){z=-1.47*pulse(.06,.88);tilt=1.4*fold}
   if(is(11)&&s.ladle)flail*=.24
   if(is('lift','bees'))twist=tau*pulse(.12,1.23)
   if(is('ring')){fold*=1.32;twist=.24*sn(d*42)*flail}
   if(is(2,8,10)){y=.82*sn(pi*pulse(.06,.92));z=-.84*fall}
   if(is('spin','wax'))shieldspin=fall*15
   if(is(4,'wave'))lean=.21*sn(d*22)*flail
   if(is(9))z=-fall*.74
   if(side)tilt+=drop*1.52
   else lean+=(front?1:-1)*drop*1.56
   lean-=impact*.32
  }
 }
 if(is(8)&&down){
  const echo=d-echoDelay(s.n)
  if(echo>=0)tilt+=.43*sn(17*echo)*Math.exp(-echo*5)
 }
 m.pivot.rotation.y=m.yaw+twist
 let attack=s.attack||0,bow=s.bow||0
 b.position.set(0,(dummy?1.12:.918)+.03*sn(t*3)+Math.abs(sn(p))*.108*run+y-.529*fold-(is('pit')?.24:.646)*drop,z)
 b.rotation.set(lean+.14*run+.34*attack+bow*1.23,0,tilt+.042*sn(p)*run)
 if(dummy){m.cart.position.z=z;m.cart.position.y=y}
 h.rotation.set(.09+.68*fold+.23*drop-.13*run-.23*impact,sn(t*2.31)*.097-.29*sn(m.yaw),fold*.39+sn(d*39)*impact*.4)
 m.hat.position.y=.226+cap-(is(11)&&s.ladle?.23*pulse(.02,.17):0)
 m.hat.rotation.z=cap?tau*clamp(d/1.28):fold*.15
 if(m.plume){m.plume.rotation.x=-.14+sn(t*9)*.076+run*.48+fall*.57+flail*sn(d*57)*.51;m.plume.scale.y=1-(is(8,'safe','wave')?.893*fall:0)}
 for(let i=0;i<2;i++){
  let sign=i?1:-1,{leg,knee}=legs[i],{arm,hand}=arms[i]
  leg.rotation.x=dummy?0:sn(p)*.622*sign*run-.115-1.53*fold+(is(5,'first','wax')?flail*sn(d*17)*sign*.84:0)
  if(down&&is('chair')){leg.rotation.x=-1.45*fold;knee.rotation.x=1.47*fold}
  leg.rotation.z=sign*(.124+fold*.37+drop*.185)
  knee.rotation.x=dummy?0:.12+Math.max(0,cs(p)*sign)*.84*run+.36*fold
  arm.rotation.x=-.58+sign*.52*run*sn(p)-(i?attack:0)*1.37-flail*1.16+.61*drop-.53*(i?0:s.give||0)
  arm.rotation.z=sign*(.13+flail*(1.24+.33*sn(d*21))+drop*.55)
  hand.rotation.x=-.68+.57*drop+.44*fold
  if(!dummy&&down&&is('wave')&&i){
   const salute=1-pulse(.21,.61)
   arm.rotation.z+=.89*salute;hand.rotation.x-=1.28*salute
  }
  if(!dummy&&down&&is('wax','pit','wave','first','bees','lift')){
   leg.rotation.x+=sign*flail*sn(d*24)*1.13
   knee.rotation.x+=Math.abs(sn(d*19))*flail
  }
 }
 m.shield.visible=!s.thrown&&!s.give
 m.shield.position.set(-.369-.24*flail,.41-.55*fold+.212*attack,.603)
 m.shield.rotation.set(0,flail*.51,shieldspin)
 m.flowers.visible=!!s.give;m.flowers.position.set(-.422-s.give*.277,.49,.81);m.flowers.scale.setScalar(1.34)
 const hold=arms[1].fist;hold.updateWorldMatrix(true,false)
 m.sword.position.copy(b.worldToLocal(hold.getWorldPosition(v())))
 m.sword.rotation.set(.25+1.68*attack+flail*1.43,0,-.45-.89*fold+.259*sn(t*4)*run)
 if(down&&!dummy&&d>.46&&!is('pit')){
  const u=pulse(.46,1.36)
  m.sword.position.lerp(b.worldToLocal(m.root.localToWorld(v(.829,.057,-.31))),u)
  let q=b.getWorldQuaternion(new T.Quaternion()).invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(pi/2,.76,0)))
  m.sword.quaternion.slerp(q,u)
 }
}
