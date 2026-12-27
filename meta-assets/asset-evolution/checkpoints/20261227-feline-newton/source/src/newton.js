import * as T from 'three'
import {compact,pi,tau,sin,cos,vec,at,mesh,mat,group,ball,bead,clamp,smooth,mix,curve,shadow,lamp,ring,batch} from './form.js'
import {furKit} from './fur.js'
import {portrait} from './portrait.js'
import {PERCH} from './room.js'

function swept(p,m,f,profile,rings,divisions,hairs=.0){
  if(compact){
    rings=Math.ceil(rings*.78)
    divisions=Math.round(divisions*.76)
  }
  const pos=new T.BufferAttribute(new Float32Array((rings+1)*(divisions+1)*3),3)
  pos.setUsage(T.DynamicDrawUsage)
  const uv=[],idx=[]
  for(let i=0;i<=rings;i++)for(let j=0;j<=divisions;j++){
    const a=i*(divisions+1)+j,b=a+divisions+1
    uv.push(j/divisions,i/rings)
    if(i<rings&&j<divisions)idx.push(a,a+1,b,b,a+1,b+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos)
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  const attr=new T.BufferAttribute(new Float32Array(pos.array.length),3)
  attr.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('normal',attr)
  const indices=Uint16Array.from(idx,i=>3*i)
  const points=pos.array,normals=attr.array
  function updateNormals(){
    normals.fill(0)
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      const ux=points[c]-points[b],uy=points[c+1]-points[b+1],uz=points[c+2]-points[b+2]
      const vx=points[a]-points[b],vy=points[a+1]-points[b+1],vz=points[a+2]-points[b+2]
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
      normals[a]+=x;normals[a+1]+=y;normals[a+2]+=z
      normals[b]+=x;normals[b+1]+=y;normals[b+2]+=z
      normals[c]+=x;normals[c+1]+=y;normals[c+2]+=z
    }
    for(let i=0;i<normals.length;i+=3){
      const x=normals[i],y=normals[i+1],z=normals[i+2]
      const scale=1/(Math.sqrt(x*x+y*y+z*z)||1)
      normals[i]=x*scale;normals[i+1]=y*scale;normals[i+2]=z*scale
    }
    attr.needsUpdate=true
  }
  const o=mesh(p,geo,m)
  o.frustumCulled=false
  if(hairs)f.shells(o,hairs,3)
  const forward=vec(),up=vec(),side=vec(),q=vec()
  const path=curve([[0,0,0],[0,1,1]])
  const size=curve(profile.map(([x,y])=>[x,y,0]))
  const radii=Array.from({length:rings+1},(_,i)=>size.getPoint(i/rings))
  const slices=Array.from({length:divisions+1},(_,j)=>[sin(tau*j/divisions),cos(tau*j/divisions)])
  const sag=radii.map((_,i)=>sin(i/rings*pi)**2)
  return (pts,sway=0,compress=0,extend=0)=>{
    path.points=pts
    side.set(1,0,0)
    for(let i=0;i<=rings;i++){
      const t=i/rings
      path.getPoint(t,q)
      path.getTangent(t,forward)
      if(Math.abs(forward.dot(side))>.996)side.set(0,0,1)
      up.crossVectors(forward,side).normalize()
      side.crossVectors(up,forward).normalize()
      const {x,y}=radii[i]
      for(let j=0;j<=divisions;j++){
        const [dx,dy]=slices[j]
        const belly=sag[i]*Math.max(0,-dy)
        const X=-dx*x*(1+.139*compress-.091*extend)+sway*belly
        const Y=dy*y*(1-.18*compress-.085*extend)-belly*(.026*extend+.41*Math.abs(sway))
        pos.setXYZ(i*(divisions+1)+j,q.x+X*side.x+Y*up.x,q.y+X*side.y+Y*up.y,q.z+X*side.z+Y*up.z)
      }
    }
    pos.needsUpdate=true
    updateNormals()
    for(let i=0;i<=rings;i++){
      const start=i*(divisions+1),end=start+divisions
      const x=(attr.getX(start)+attr.getX(end))*.5,y=(attr.getY(start)+attr.getY(end))*.5,z=(attr.getZ(start)+attr.getZ(end))*.5
      attr.setXYZ(start,x,y,z);attr.setXYZ(end,x,y,z)
    }
  }
}

const toeSurface=new T.SphereGeometry(1,compact?10:14,compact?7:9)
const haunch=new T.SphereGeometry(1,compact?17:24,compact?12:16)
const coatUV=haunch.attributes.uv
for(let i=0;i<coatUV.count;i++)coatUV.setY(i,.23+.57*coatUV.getY(i))
const bean=new T.MeshPhysicalMaterial({color:0xb75c50,roughness:.579,sheen:.238,sheenColor:0xffae81,clearcoat:.159,clearcoatRoughness:.47})
function paw(p,f,back,d,palms,soles){
  const joint=group(p)
  const sole=ball(joint,f.cream,0,.069,.021,.122,.083,.162)
  const soleInfo={joint,pos:vec()}
  soles.push(soleInfo)
  if(!back)palms.push(soleInfo)
  f.shells(sole,.089,compact?2:3)
  const solePad=new T.SphereGeometry(1,16,11)
  const position=solePad.attributes.position
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i)
    position.setX(i,x*(1-.28*z))
    position.setZ(i,z+.192*cos(x*5.45)-.066*cos(x*9.39))
  }
  solePad.computeVertexNormals()
  const mid=ball(joint,bean,0,-.009,.008,.077,.022,.064,solePad)
  const toes=at(joint,new T.InstancedMesh(toeSurface,f.creamLight,4))
  const pads=at(joint,new T.InstancedMesh(toeSurface,bean,4))
  const toe=new T.Object3D(),shape=new T.Matrix4(),pad=new T.Matrix4()
  const toeScale=new T.Matrix4().makeScale(.044,.047,.071)
  const padScale=new T.Matrix4().makeScale(.023,.011,.031).setPosition(0,-.053,.002)
  for(const inst of [toes,pads]){
    inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
    inst.receiveShadow=true
    inst.boundingSphere=new T.Sphere(vec(0,0,.1),.259)
  }
  const stock=back?[[.077,.08],[.09,.092],[.108,.111],[.13,.14],[.192,.191],[.209,.214],[.13,.14],[.024,.027]]:[[.076,.082],[.093,.097],[.105,.111],[.126,.131],[.143,.146],[.171,.184],[.163,.169],[.021,.021]]
  const sock=swept(p,f.leg,f,stock,20,14,.021)
  const thigh=back?ball(p,f.haunch,0,0,0,.236,.297,.244,haunch):null
  if(thigh)f.shells(thigh,.017,3)
  return (pose,bodyTurn)=>{
    const {crouch,flight,cling,curl:sleep,time,wiggle,step,sit,dangle,progress,tuck,bat}=pose
    const {run,stride,bank,brace,mount}=pose
    const front=!back
    const phase=(stride/tau+(back?.495:.021)+.062*d+1)%1
    const swing=clamp((phase-.337)/.663)
    const plant=clamp(phase/.337)
    const extensionZ=run*(.337-.674*plant+.674*smooth(.0,1,swing))
    const airborne=run*sin(swing*pi)
    const rocking=run*sin(stride+(back?pi:.0)+d*.237)
    const lift=d*(back?1:-1)*step
    const march=Math.max(0,lift)
    const extension=flight*(1-tuck)
    const reach=front?extension:extension*.43
    const kick=flight*(1-smooth(.25,.712,progress))*(1-tuck)
    const scramble=cling*sin(time*17+d*1.74)
    const shoulder=vec(d*(back?.224:.232),back?.544:.618,back?-.516:.346)
    const foot=vec(d*(front?.228:.28),.001,front?.571:-.415)
    foot.z+=extensionZ+(back?-.061:.023)*run
    foot.x+=bank*(back?.147:-.154)-d*run*.045
    foot.y+=airborne*(back?.225:.187)+.058*run*Math.max(0,cos(stride*2))
    shoulder.z+=extensionZ*.465
    shoulder.y+=.078*rocking+.027*run*cos(stride*2)
    shoulder.x+=bank*(back?.241:-.059)
    shoulder.x+=bodyTurn*(back?1:.13)
    shoulder.y-=crouch*(back?.087:.212)+pose.squash*.091
    foot.z+=front?.096*d*crouch-.066*d*pose.perch:0
    foot.x+=d*(pose.squash*.053+pose.perch*.023)
    shoulder.y+=extension*(back?.136:.037)+.064*wiggle*(back?d:0)
    foot.y+=.084*march+(back?.065*Math.max(0,d*wiggle):0)
    foot.z+=.116*lift
    if(pose.surface>.1){
      const planted=1-smooth(0,.16,pose.feet.y-pose.surface+.19*flight)
      foot.z=mix(foot.z,back?-.34:.365,planted)
    }
    shoulder.y+=(back?-.104:.149)*sit
    if(front){
      shoulder.y+=.078*cling
      shoulder.z+=.072*cling
    }
    foot.z+=(back?.263:-.062)*sit
    if(back){
      foot.z-=(.599+.133*d)*extension+.333*kick-.271*tuck+.107*scramble
      foot.y+=(.424+.094*d+.069*sin(time*13))*flight-.259*kick+.113*tuck-.033*cling-.298*dangle+.119*scramble
      foot.x+=bodyTurn+.062*flight*d
      foot.z+=dangle*(.113+.119*sin(time*8+d))+.347*brace+.123*mount
      foot.y+=dangle*.309+brace*(.07+.06*d)
      shoulder.y-=.156*dangle
      shoulder.z+=.081*brace
    }else{
      foot.z+=(.692+.084*d)*extension+.515*cling+(d>0?.462*bat:0)
      foot.x+=d*(.16*flight+.125*cling)
      foot.y+=(.498-d*.083)*extension+.275*tuck+.425*cling+(d>0?.32*bat:0)
    }
    foot.lerp(vec(d*.086-.104,.051,front?.296:-.234),sleep)
    shoulder.lerp(vec(d*.193,.285,front?.016:-.21),sleep)
    const floor=(pose.surface-pose.feet.y)/pose.scale+.016+(back?.16*flight:0)
    const minY=((floor+sin(pose.pitch)*foot.z)/cos(pose.pitch)-sin(pose.roll)*foot.x)/cos(pose.roll)
    foot.y=Math.max(minY,foot.y)
    joint.position.copy(foot)
    joint.rotation.set((back?.784:-1.042)*flight+(back?.249:-.406)*cling+.092*march+.559*airborne-.174*extensionZ,(front?d*.083:-d*.127)+sleep*.66,-d*flight*.217)
    if(front&&pose.anchor){
      const rake=mount*(d===pose.side?1:0)*Math.max(0,bat)
      const hold=pose.anchor.clone().add(vec(d*(.146+.028*brace+.058*mount),-d*.039+rake*.22,d*.028+rake*.226))
      hold.sub(vec(0,.026,.067).applyQuaternion(joint.quaternion))
      foot.lerp(hold,Math.max(pose.reach,cling))
      joint.position.copy(foot)
    }
    mid.visible=flight>.24||cling>.4
    pads.visible=mid.visible
    for(let i=0;i<4;i++) {
      const s=i-1.5
      toe.position.set(s*(.045+.022*reach),.048-Math.abs(s)*.003,.126+.014*reach-.022*Math.abs(s))
      toe.rotation.y=s*(.147+.172*reach)
      toe.rotation.x=(.121+.095*sin(time*11+s))*reach
      toe.updateMatrix()
      toes.setMatrixAt(i,shape.multiplyMatrices(toe.matrix,toeScale))
      if(pads.visible)pads.setMatrixAt(i,pad.multiplyMatrices(toe.matrix,padScale))
    }
    toes.instanceMatrix.needsUpdate=true
    if(pads.visible)pads.instanceMatrix.needsUpdate=true
    const ankle=foot.clone().add(vec(0,.087,front?-.025:-.051).applyQuaternion(joint.quaternion))
    const elbow=shoulder.clone().lerp(ankle,.5)
    elbow.x+=d*(.032+.021*crouch+.04*flight+.067*cling)
    elbow.z+=(back?.149:-.163)*(1-.727*extension+1.04*tuck+.39*airborne-.45*cling)
    elbow.y+=back?.144:-.041+.104*cling
    const wrist=ankle.clone().lerp(elbow,.43)
    wrist.z-=back?.118:.041
    if(back)wrist.y+=.08
    wrist.lerp(ankle.clone().lerp(elbow,.54),extension)
    const upper=shoulder.clone().lerp(elbow,.44)
    upper.x+=d*.026
    const cap=shoulder.clone().add(vec(-d*.155,.098,-.066))
    sock([ankle,wrist,elbow,upper,shoulder,cap])
    if(!thigh)return
    thigh.position.copy(shoulder)
    thigh.position.lerp(elbow,.121)
    thigh.position.x-=d*.061
    thigh.rotation.set(.233+.478*flight,-d*.13,0)
    thigh.scale.set(.252,.348,.299)
    thigh.scale.multiplyScalar(1-.306*sleep-.116*flight)
  }
}

export const START=vec(PERCH.x-.316,PERCH.y,PERCH.z-.671)
export function newton(scene,F){
  const f=furKit()
  const root=group(scene)
  const pivot=group(root)
  const {head,animate}=portrait(pivot,f)
  const chest=ball(pivot,f.cream,0,.445,.459,.299,.36,.225)
  f.shells(chest,.044,4)
  const spine=swept(pivot,f.coat,f,[[.028,.036],[.281,.281],[.412,.396],[.431,.406],[.383,.361],[.349,.351],[.328,.329],[.268,.26],[.17,.179]],47,38,.037)
  const tail=swept(pivot,f.tail,f,[[.077,.077],[.095,.096],[.1,.099],[.096,.096],[.096,.096],[.094,.093],[.09,.091],[.09,.089],[.088,.086],[.087,.087],[.084,.082],[.078,.077],[.074,.074],[.065,.064],[.004,.003]],44,17,.032)
  const feet=[],palms=[],soles=[]
  for(const d of [-1,1])for(const rear of [true,false])feet.push(paw(pivot,f,rear,d,palms,soles))
  const bib=group(pivot)
  const collar=mat(0x971327,.375,.182)
  const band=ring(bib,collar,0,0,0,.288,.024,48,9)
  band.rotation.x=pi/2;band.scale.set(1,1,1)
  const bell=group(pivot)
  ring(bell,F.gold,0,.063,0,.034,.009)
  ball(bell,F.gold,0,-.01,0,.067,.067,.067)
  ring(bell,F.darkGold,0,-.019,0,.068,.006).rotation.x=pi/2
  bead(bell,F.iron,0,-.048,.055,.018,.014,.006)
  batch(bell)
  const shade=shadow(scene,0,.012,0,1.94,2.38,.803)
  const paws=soles.map(sole=>({sole,spot:shadow(scene,0,.012,0,.448,.502,.832)}))
  const key=lamp(scene,0xffd69a,2.38,3.54,0,0,0)
  root.traverse(o=>{o.castShadow=false})
  const state={mount:0,run:0,stride:0,bank:0,brace:0,side:1,bat:0,attention:0,glint:0,tuck:0,reach:0,progress:0,sway:0,squash:0,perch:0,time:0,crouch:0,flight:0,cling:0,sleep:0,sit:0,curl:0,wiggle:0,step:0,pupil:.57,pin:0,blink:0,worry:0,turn:0,lookX:0,lookY:0,yaw:-.547,pitch:0,roll:0,scale:1.174,feet:START.clone(),surface:START.y}
  const face=vec(),attitude=new T.Euler()
  function skull(pose,out){
    const {time,run,stride,turn,side,flight,cling,sleep,mount,crouch,attention,sit,squash}=pose
    const breathing=.012*sin(time*2.489)+sleep*.014*sin(time*1.613)
    const y=.861+breathing+run*(.038*sin(stride)-.023+.01736*cos(2*stride))+.03*mount-crouch*.273-flight*.025-cling*.029+attention*.104+.168*sit-.11*squash
    const z=.668+.124*crouch+(.174-.13*pose.reach)*flight-.044*cling-.239*sit+.14*run+.032*run*cos(stride)
    return out.set(turn*.076+.047*cling*side,y,z+.084*mount)
  }
  function contact(pose){
    return skull(pose,face).multiplyScalar(pose.scale).applyEuler(attitude.set(pose.pitch,pose.yaw,pose.roll,'YXZ')).add(pose.feet)
  }
  function pose(options={}){
    Object.assign(state,options)
    const {time:t,flight:air,cling,sleep,crouch:low,wiggle,pupil,pin,blink,worry,turn,lookX,lookY,yaw,pitch,roll,scale,surface}=state
    root.position.copy(state.feet)
    root.rotation.y=yaw
    root.scale.setScalar(scale)
    pivot.rotation.set(pitch,0,roll)
    state.anchor=options.grip?pivot.worldToLocal(options.grip.clone()):null
    const {curl,sit,dangle=0,sway,squash,perch,tuck,progress,attention,glint}=state
    const breathe=.012*sin(t*2.489)+sleep*.014*sin(t*1.613)
    const {stride,run,bank,brace,mount}=state
    const gait=run*sin(stride)
    const flex=run*cos(stride)
    const bounce=.031*run*cos(2*stride)
    const bend=.186*wiggle+.035*turn+.068*run*sin(stride+.73)
    const belly=clamp(sway,-.104,.104)+.013*sin(t*2.489+.8)
    const hipY=.554-.02*low+.086*air+.056*Math.abs(wiggle)+breathe-.129*sit-.174*dangle-.079*squash-.074*gait+bounce
    const shoulderY=.619-.246*low+.024*air+.169*sit-.091*squash+.067*gait+bounce
    const {y:headY,z:headZ}=skull(state,head.position)
    const body=[
      vec(bend,hipY-.069-.036*air,-.991-.174*air+.244*tuck),
      vec(bend,hipY-.031-.023*air,-.846-.157*air+.213*tuck),
      vec(bend*.891,hipY+.012,-.586-.125*air+.149*tuck),
      vec(bend*.612+belly*.33,hipY-.011+.035*air+.104*tuck,-.301-.074*air),
      vec(bend*.356+belly*.43,.553-.091*low+.071*air+.153*tuck+breathe-.113*dangle-.066*squash,-.018),
      vec(.036*turn,shoulderY-.019,.198+.046*air-.064*sit),
      vec(.031*turn,shoulderY+.008,.36+.108*air-.113*sit),
      vec(.032*turn,mix(shoulderY,headY,.44),mix(.391,headZ,.53)),
      vec(.068*turn,headY-.044,headZ-.051)
    ]
    if(run>0){
      body.forEach((v,i)=>{
        const rear=1-i/8
        v.x+=bank*(.315*rear*rear-.064)
        v.z-=rear*(.058*run+.149*flex)
        v.y+=sin(pi*rear)*(.053*run-.079*flex)
      })
    }
    if(curl>.001) {
      const resting=[[.306,.261,-.26],[.184,.329,-.336],[.051,.367,-.307],[-.086,.383,-.244],[-.187,.382,-.113],[-.203,.387,.057],[-.186,.415,.194],[-.111,.457,.225],[-.071,.488,.218]]
      body.forEach((v,i)=>v.lerp(vec(...resting[i]),curl))
    }
    spine(body,belly,.265*low+.639*squash+.49*curl-.121*flex,air+.493*run)
    const swing=sin(t*1.573)*.172*(1-.45*low)-.31*wiggle+.145*attention
    const flick=cos(t*3.1)
    const tailPath=[
      body[1].clone(),vec(.132+bend,hipY+.035,-1.038-air*.348),
      vec(.471+bend,hipY+.173,-1.03-air*.535),
      vec(.651+swing,hipY+.501-air*.57,-.9-air*.772),
      vec(.609+swing,hipY+.757-air*.794,-.616-air*.95),
      vec(.424+swing+.064*flick,hipY+.748+.048*flick-air*.872,-.439-air*1.069),
      vec(.381+swing+.071*flick,hipY+.646+.057*flick-air*.937,-.354-air*1.178)
    ]
    if(perch>0){
      const curve=[[0,0,0],[.174+bend,hipY+.041,-1.074],[.437+bend,hipY+.146,-1.164],[.489,hipY+.224,-1.131],[.547+swing*.12,hipY+.368,-.971],[.392+swing*.255,hipY+.543,-.782],[.243+swing*.38,hipY+.527+.052*flick,-.673]]
      for(let i=1;i<curve.length;i++)tailPath[i].lerp(vec(...curve[i]),perch)
    }
    if(air>0){
      const flow=sin(t*5.713)+1.03*tuck-.77*sin(progress*tau)
      const stretch=[[0,0,0],[.088,hipY+.137,-.975],[.176,hipY+.268+flow*.139,-1.29],[.229,hipY+.146+flow*.241,-1.651],[.193,hipY+.11+flow*.187,-1.891],[.063,hipY+.217+flow*.176,-2.047],[.035,hipY+.344+flow*.209,-2.127]]
      for(let i=1;i<tailPath.length;i++){
        const point=vec(...stretch[i])
        point.x+=sin(progress*5.14-i*.467)*.419*i/6
        point.y+=.334*sin(progress*pi-.74)*i/6
        point.z+=(.32*tuck+.146*progress)*i/6
        tailPath[i].lerp(point,air)
      }
    }
    if(run>0||cling>0){
      for(let i=1;i<tailPath.length;i++){
        const fraction=i/6
        const lag=stride-i*.428
        const path=body[1].clone()
        path.z-=fraction*(1.412-.213*fraction+.085*cos(lag))
        path.y+=.18*sin(pi*fraction)+fraction*(.19*sin(lag)+.091)
        path.x+=fraction*(.256*cos(lag*.5)+.727*bank)
        tailPath[i].lerp(path,run)
        path.copy(body[1])
        path.x+=state.side*(.431*fraction+.338*sin(4*fraction-1.6*t)*fraction)
        path.z-=.969*fraction-.562*fraction**4
        path.y+=.16*sin(pi*2*fraction)+.528*fraction**4+.163*brace*sin(6*t-i*.49)*fraction
        tailPath[i].lerp(path,cling)
      }
    }
    if(mount>0){
      for(let i=1;i<tailPath.length;i++){
        const f=i/6
        const reach=state.side*(.847*sin(2.56*f)+.111*sin(4*t-i*.45)*f)
        tailPath[i].lerp(vec(reach,hipY+.456*sin(pi*f)-.27*f*f,-.85+.883*f*f),mount)
      }
    }
    const floorLimit=surface-state.feet.y
    if(cling>0||air>0||run>0){
      const slope=Math.max(.47,cos(pitch))
      for(let i=1;i<tailPath.length;i++){
        const v=tailPath[i]
        const y=(floorLimit/scale+.114+v.z*sin(pitch))/slope
        if(v.y<y){
          v.x+=state.side*Math.min(.61,(y-v.y)*.71)
          v.y=y+.036*sin(t*4+i*.5)
        }
      }
    }
    if(sit>0){
      const resting=[[0,hipY,-.637],[.227,.307,-.767],[.51,.224,-.583],[.629,.127,-.119],[.583,.106,.29],[.436,.154,.493],[.311,.173+flick*.041,.536]]
      tailPath.forEach((v,i)=>v.lerp(vec(...resting[i]),sit))
    }
    if(curl>.001) {
      const path=[[.106,.206,-.217],[.347,.295,-.275],[.391,.318,.074],[.326,.24,.257],[.087,.19,.31],[-.161,.207,.359],[-.345,.23,.374]]
      tailPath.forEach((v,i)=>v.lerp(vec(...path[i]),curl))
    }
    tail(tailPath)
    chest.position.set(.03*turn,shoulderY-.059,.457+.142*air-.138*sit).lerp(vec(-.181,.31,.159),curl)
    chest.scale.set(.254+.024*squash,.319-.048*low,.206)
    head.position.lerp(vec(-.038,.541+breathe,.264),curl)
    head.rotation.order='YXZ'
    head.rotation.set(.049-lookY*(.434+.166*attention)+.008*low+.062*air-sleep*.279-pitch*.868,turn*.411+lookX*.414+sleep*.51+perch*.17,-.032*cos(t*1.6)+turn*.103-.221*sleep)
    head.scale.setScalar(.679-.031*sleep)
    animate({x:lookX,y:lookY,time:t,blink:Math.max(sleep,blink),pupil,pin,worry,attention,glint})
    bib.position.copy(body[7])
    const collarPitch=clamp(Math.atan2(headZ-body[6].z,headY-shoulderY),.21,1.31)
    bib.rotation.x=collarPitch
    bib.visible=bell.visible=curl<.611
    bell.position.set(0,0,.304).applyQuaternion(bib.quaternion).add(bib.position)
    bell.position.y-=.07
    bell.position.z+=.021+.042*air
    bell.rotation.z=.118*sin(t*2.09)+wiggle*.471+belly*3.1
    state.dangle=dangle
    feet.forEach(draw=>draw(state,bend))
    shade.position.set(root.position.x,surface+.012,root.position.z)
    shade.material.opacity=clamp(.852-.365*(root.position.y-surface),.098,.871)
    shade.rotation.z=yaw
    shade.visible=cling<.2&&sleep<.4&&!(surface>.06&&air>.04)
    key.position.copy(head.position).add(vec(-.721,.485,.872)).applyQuaternion(root.quaternion).multiplyScalar(scale).add(root.position)
    key.intensity=(1.46-.239*sleep+.38*attention)*scale*scale
    root.updateMatrixWorld(true)
    for(const {spot,sole:{pos,joint}} of paws){
      pos.set(0,.026,.067).applyMatrix4(joint.matrixWorld)
      spot.position.copy(pos);spot.position.y=surface+.014
      spot.visible=shade.visible&&Math.abs(surface-pos.y)<.265
      spot.material.opacity=clamp(.937-3.74*Math.abs(surface-pos.y))
      spot.rotation.z=yaw
    }
  }
  pose()
  return {root,head,pose,state,shade,key,palms,soles,contact}
}
