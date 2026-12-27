import {vec,pi,tau,sin,cos,clamp,smooth,mix,curve} from './form.js'
import {START} from './newton.js'
import {TOP_ID,ROOT_X} from './spruce.js'
import {SEAT,SIDE} from './room.js'
import {waves,Trajectory,NEWTON_KG,attacks,ShakeOff} from './rules.ts'

const HOME={
  wardrobe:START.clone(),
  sofa:vec(SEAT.x,SEAT.y,SEAT.z),
  side:vec(SIDE.x,SIDE.y,SIDE.z),
  rug:vec(2.16,.025,1.56),
  hearth:vec(-4.46,.025,1.39),
  runner:vec(-3.94,.025,2.77),
  window:vec(1.149,.025,-.322)
}
const front=[[.845,2.96],[-.244,3.349],[-1.758,3.411],[-3.29,3.127]]
const back=[[1.048,.195],[.31,-.716],[-1.385,-1.03],[-3.41,-.927],[-4.31,-.035]]
const relAngle=(to,from)=>Math.atan2(sin(to-from),cos(to-from))
const angleTo=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z)
const grounded=(x,z)=>vec(x,.025,z)

export function hunter(world,emit) {
  const {cat,tree,physics,gift}=world
  const s={
    feet:START.clone(),vel:vec(),focus:vec(),aim:vec(),skid:vec(),
    state:'observing',location:'wardrobe',age:0,t:0
  }
  const dir=vec(),hold=vec(),v=vec(),next=vec(),hips=vec()
  let cue,ending,legs=[],run=null,feint=false,route=0
  function mood(name){
    s.state=name;s.age=0
    emit('state',name)
  }
  function reset(){
    Object.assign(s,{
      wave:1,target:0,attack:0,t:0,age:0,done:false,box:false,active:false,
      location:'wardrobe',state:'observing',surface:START.y,scale:1.04,yaw:-1.254,
      misses:0,hits:0,flings:0,baits:0,clean:0,flight:null,combo:null,attention:0,
      pull:0,hangPose:0,land:0,stance:.32,pupil:.62,wiggle:0,faceX:.83,faceY:-.36,
      sit:0,sleep:0,perch:1,sway:0,inertia:0,squash:0,leapPose:0,twitch:0,roll:0,
      steps:0,pin:0,glint:0,progress:0,tuck:0,reach:0,grip:null,bat:0,stare:0,contactAt:0,
      run:0,stride:0,bank:0,speed:0,side:1,brace:0,mount:0,stepAt:0,look:0,
      index:0,commit:0,last:''
    })
    cue=null;ending=null;run=null;legs=[]
    gift.body.position.copy(gift.rest)
    s.feet.copy(START);s.vel.set(0,0,0);s.skid.set(0,0,0)
    s.focus.copy(tree.branches[0].world)
  }
  const branch=()=>tree.branches[s.target].world
  function airborne(kind,goal,duration,where){
    const flight=new Trajectory(s.feet,goal,duration)
    const fromYaw=relAngle(s.yaw,0)
    const attack=kind==='attack'
    const miss=kind==='miss'
    const release=kind==='drop'||kind==='flung'
    const bearing=angleTo(s.feet,goal)
    const heading=miss?fromYaw:release?fromYaw+s.side*.226:bearing
    const yaw=fromYaw+relAngle(heading,fromYaw)
    const aiming=attack?s.approach:release?-s.side*1.22:
      kind==='travel'?angleTo(goal,legs[0]?.goal??branch()):kind==='bow'?-1.07:miss?-s.side*.471:yaw
    const facing=yaw+relAngle(aiming,yaw)
    const surface=attack||miss?.025:goal.y
    s.flight={kind,where,flight,age:0,fromScale:s.scale,toScale:where==='wardrobe'?1.04:.926,
      release:s.hangPose,mount:s.mount,fromYaw,yaw,facing,fromGround:s.surface,surface,fromPitch:s.twitch,
      turn:release,landing:goal,redirect:vec(),drift:vec(),stride:kind==='chase'?clamp(.454+s.feet.distanceTo(goal)*.214,.47,1):1}
    if(miss){
      const {x,z}=flight.velocity
      s.flight.redirect.set(s.vel.x-x,0,s.vel.z-z)
    }else{
      s.grip=null
      emit('takeoff',kind)
    }
    s.land=0;s.skid.set(0,0,0);s.speed=0
    mood('leap')
  }
  function makeRoute(){
    legs=[]
    const to=cue.from
    const goal=HOME[to].clone()
    const perch=goal.y>.1
    const side=s.feet.x<ROOT_X?-1:1
    const crossing=side!==s.side
    const entry=to==='sofa'?grounded(1.309,.119):to==='side'||to==='wardrobe'?grounded(1.54,1.421):goal
    if(!perch){
      goal.x+=.121*sin(4.35*s.index+route)
      goal.z+=.099*cos(s.index*2.15+route)
    }
    function walk(points,end,where){
      legs.push({points:[...points.map(([x,z])=>grounded(x,z)),end],goal:end,where})
    }
    function jump(where,span){
      legs.push({goal:HOME[where].clone(),where,span})
    }
    if(s.location==='wardrobe'){
      jump('side',.698)
      if(to==='side')return
      jump('rug',.498)
      if(to==='rug')return
    }else if(s.location==='side'||s.location==='sofa'){
      if(s.location===to)return
      if(to==='wardrobe'&&s.location==='side'){jump('wardrobe',.764);return}
      if(s.location==='side')jump('rug',.518)
      else legs.push({goal:grounded(1.342,.587),where:'rug',span:.59})
    }
    const start=legs.at(-1)?.goal??s.feet
    const via=cue.via??(start.z>2.42?'front':'back')
    let routePoints=[]
    if(via==='circle'&&side>0){
      routePoints=[...front,[-4.377,2.121],[-4.512,1.084],...back.slice().reverse()]
    }else if(crossing){
      routePoints=via==='front'?front.slice():back.slice()
      if(side<0)routePoints.reverse()
    }else if(!perch&&start.distanceTo(goal)>1.67){
      routePoints=side>0?[[1.407,1.472]]:[[-4.614,2.1]]
    }
    if(routePoints.length){
      const first=routePoints[0],last=routePoints.at(-1)
      if(Math.hypot(first[0]-start.x,first[1]-start.z)<.83)routePoints.shift()
      if(Math.hypot(last[0]-entry.x,last[1]-entry.z)<.83)routePoints.pop()
    }
    if(routePoints.length||start.distanceTo(entry)>(perch?1.54:.52))walk(routePoints,entry,perch?'rug':to)
    if(to==='sofa')jump(to,.555)
    if(to==='side'||to==='wardrobe')jump('side',.513)
    if(to==='wardrobe')jump(to,.759)
  }
  function ready(plan,index,night){
    const vary=night>0&&index>0&&index<attacks.length-1
    const choice=(index+night*3+s.baits+s.flings)%5
    cue=vary?{...plan}:plan
    if(vary){
      if(choice<2&&cue.via&&cue.via!=='circle')cue.via=cue.via==='front'?'back':'front'
      if(cue.wave>1&&choice===2&&cue.via!=='circle'){
        if(cue.from==='rug'||cue.from==='window')cue.from='hearth'
        else if(cue.from==='hearth'||cue.from==='runner')cue.from='rug'
      }
      if(cue.from==='rug'||cue.from==='window')cue.branch=choice<2?1:choice===3?2:0
      if(cue.from==='hearth')cue.branch=choice<2?10:choice===2?3:8
      cue.prepare+=.092*cos(choice*3.423)
      if(s.last==='chase'&&cue.from==='side')cue.from='sofa'
      if(cue.wave>1&&choice===4)cue.feint=true
    }
    s.index=index
    s.combo=null
    if(!index)route=0
    route+=s.last==='flung'?.93:s.last==='chase'?1.81:.17
    feint=cue.feint&&s.last!=='chase'
    s.wave=cue.wave;s.target=cue.branch;s.done=false;s.active=true
    s.side=HOME[cue.from].x<ROOT_X?-1:1
    s.stare=0;s.contactAt=0;s.commit=0
    makeRoute()
    if(index===attacks.length-1)emit('gift')
    mood('returning')
  }
  function travel(){
    const leg=legs.shift()
    if(!leg){
      s.location=cue.from
      mood('hunting')
    }else if(leg.span){
      airborne('travel',leg.goal,leg.span,leg.where)
    }else{
      const path=curve([s.feet.clone(),...leg.points])
      const length=path.getLength()
      const speed=Math.min(5.1+s.wave*.573,Math.sqrt(length*14.8))
      const ramp=Math.min(.267,length/speed*.76)
      run={path,length,speed,ramp,span:length/speed+ramp,where:leg.where,at:0}
      mood('running')
    }
  }
  function dash(dt){
    const {path,length,speed,ramp,span}=run
    const t=Math.min(span,s.age)
    const left=span-t
    const d=t<ramp?t*t*.5/ramp:left<ramp?length/speed-left*left*.5/ramp:t-ramp*.5
    const distance=Math.min(length,d*speed)
    const along=distance/length
    const yaw=s.yaw
    path.getPointAt(along,s.feet)
    path.getTangentAt(along,dir)
    s.speed=(distance-run.at)/dt
    s.vel.copy(dir).multiplyScalar(s.speed)
    const gait=smooth(.03,.33,t)*smooth(0,.241,left)
    s.run=clamp(s.speed/4.2)
    s.stride+=tau*(distance-run.at)/mix(1.26,1.896,s.run)
    run.at=distance
    const beat=Math.floor(s.stride/pi)
    if(s.stepAt!==beat&&s.run>.33){
      s.stepAt=beat
      emit('pad',{x:s.feet.x,speed:s.run,foot:beat%2})
    }
    const tangent=Math.atan2(dir.x,dir.z)
    const goal=legs[0]?.goal??branch()
    const turn=smooth(.0,.282,.282-left)
    const rest=tangent+relAngle(angleTo(s.feet,goal),tangent)
    const steer=relAngle(mix(tangent,rest,turn),s.yaw)
    s.yaw+=clamp(steer*17,-12.1,12.1)*dt
    s.bank=mix(s.bank,clamp((s.yaw-yaw)/dt*.083,-.59,.59)*gait,1-Math.exp(-13*dt))
    s.roll=-s.bank*.19
    path.getPointAt(Math.min(1,along+1.512/length),next)
    s.focus.copy(next).lerp(goal,smooth(.0,.413,.413-left))
    s.focus.y+=.46*(1-turn)
    if(left<.00001){
      s.location=run.where;s.run=0;s.speed=0;s.bank=0;s.vel.set(0,0,0);s.land=.68
      const hunt=run.hunt
      run=null
      if(hunt){s.last='chase';mood('skid');return}
      mood(legs.length?'returning':'hunting')
    }
  }
  function lock(){
    s.aim.copy(branch())
    s.commit=s.t
    s.contactAt=s.t+Math.max(0,cue.prepare-s.age)+cue.flight
    s.glint=1
    emit('scrape',s.side)
  }
  function launch(){
    const top=s.target===TOP_ID
    const reach=top?1.092:1.144
    const z=top?.868:s.target===5?.564:s.location==='runner'?.458:s.location==='sofa'?.13:.041
    s.approach=-s.side*(pi/2+Math.asin(z/reach))
    const foot=s.aim.clone()
    foot.x+=s.side*Math.sqrt(reach*reach-z*z)
    foot.z+=z
    foot.y-=top?.966:.842
    s.attack++
    airborne('attack',foot,cue.flight,'rug')
  }
  function grab(){
    s.flight=null;s.hits++;s.pull=0;s.land=.674
    s.combo=new ShakeOff(s.wave,s.last==='flung')
    physics.release()
    s.inertia+=1.02*s.side
    s.grip=branch()
    s.hangPose=0;s.leapPose=1;s.reach=1
    s.catchOffset=s.feet.clone().sub(s.grip)
    s.catchYaw=s.yaw
    s.catchPitch=s.twitch
    physics.couple(s.target,NEWTON_KG,waves[s.wave].impact,s.side)
    mood('clinging')
    emit('grab',s.target)
  }
  function landingSpot(away=false){
    const left=s.side<0
    const near=left?-4.021:1.085
    const x=near+s.side*(away?.587:.079)
    const z=left?1.989:2.178
    return grounded(x+.091*sin(s.t*3.23),z+.182*cos(s.t*6.71))
  }
  function impact(){
    s.contactAt=0
    const clearance=s.side*(s.aim.x-branch().x)
    if(clearance<waves[s.wave].radius){
      grab()
      return
    }
    s.misses++
    const clean=physics.sinceSwipe<.31&&physics.trunk.want*s.side<0&&physics.trunk.heat<.99
    if(clean){s.clean++;emit('close',s.aim)}
    emit('evade',s.target)
    const duration=Math.max(.194,s.flight.flight.timeAtHeight(.025)-s.flight.flight.duration)
    const land=landingSpot()
    if(s.feet.z>2.415||s.feet.x*s.side<land.x*s.side-.716){
      land.z=3.196
      land.x=clamp(s.feet.x+s.vel.x*.104,-3.852,.613)
    }
    airborne('miss',land,duration,'rug')
  }
  function shake(axis,sign){
    if(s.state!=='clinging'||!s.combo.stroke(s.age,axis,sign))return
    physics.snap(sign,axis)
    emit('stroke',s.combo.count)
  }
  function fling(early){
    physics.couple(null)
    const b=tree.branches[s.target]
    b.velocity.y+=2.72
    if(early){
      s.flings++
      emit('fling',s.target)
    }else{
      const alive=world.glass.list.slice(0,3).filter(a=>!a.broken&&!a.loose)
      physics.drop(alive.find(a=>a.branch===b)??alive[0])
    }
    const target=landingSpot(early)
    const gap=s.feet.distanceTo(target)
    const up=early?1.486:.323
    const duration=Math.max(.433+gap*.071,(up+Math.sqrt(up*up+19.62*(s.feet.y-.025)))/9.81)
    airborne(early?'flung':'drop',target,duration,'rug')
  }
  function distracted(midair){
    const beam=world.fx.beam
    s.baits++;s.stare=0;s.contactAt=0
    beam.spend()
    emit('curious')
    if(midair)chase(true)
    else mood('distracted')
  }
  function followSpot(dot,start,landing){
    const dx=start.x-dot.x,dz=start.z-dot.z
    const offset=.605/Math.max(.605,Math.hypot(dx,dz))
    let x=clamp(dot.x+dx*offset,-4.536,2.533)
    let z=clamp(dot.z+dz*offset,.67,3.319)
    if(x>-.118&&x<1.064&&z<2.77)x=1.064
    if(x<-.118&&x>-3.887)z=Math.max(3.137,z)
    return landing.set(x,.025,z)
  }
  function chase(midair=false){
    const dot=world.fx.beam.position
    const landing=followSpot(dot,s.feet,vec())
    const lower=dot.z<.442&&dot.y>.376&&s.side>0
    let where='rug'
    if(lower&&dot.x>.036&&dot.x<1.93){
      landing.copy(HOME.sofa);where='sofa'
    }else if(lower&&dot.x>2.37){
      landing.copy(HOME.side);where='side'
    }
    if(s.index===attacks.length-1&&dot.distanceTo(gift.catchPoint)<1.02){
      s.box=true
      landing.copy(gift.body.position);landing.y=.271
      where='box'
      emit('open')
    }
    const distance=s.feet.distanceTo(landing)
    if(where==='rug'&&distance>3.32){
      if(!midair&&s.surface<.1){
        const points=s.feet.x<ROOT_X?front.slice().reverse():front
        const pass=points.filter(([x])=>(x-landing.x)*(x-s.feet.x)<-.316)
        const path=curve([s.feet.clone(),...pass.map(([x,z])=>grounded(x,z)),landing])
        const length=path.getLength(),speed=5.96,ramp=.228
        legs=[]
        run={path,length,speed,ramp,span:length/speed+ramp,where:'rug',at:0,hunt:true}
        mood('running')
        return
      }
      landing.copy(landingSpot(true));landing.z=2.804
    }
    const duration=midair?Math.max(.346,s.flight.flight.timeAtHeight(landing.y)-s.flight.age):
      Math.max(clamp(.323+s.feet.distanceTo(landing)*.104,.407,.921),Math.sqrt(.204*Math.abs(s.feet.y-landing.y))+.088)
    airborne('chase',landing,duration,where)
    const jump=s.flight
    if(landing.distanceTo(s.feet)<.42)jump.yaw=jump.facing=jump.fromYaw
    jump.intercept=midair
    if(midair)jump.redirect.set(s.vel.x-jump.flight.velocity.x,0,s.vel.z-jump.flight.velocity.z).clampLength(0,5.4)
  }
  function trackSpot(j,t,dt){
    const beam=world.fx.beam
    const dot=beam.position
    if(j.where==='rug'&&beam.active&&t<.84){
      followSpot(dot,j.flight.origin,v)
      v.sub(j.landing).sub(j.drift).clampLength(0,3.7*dt*smooth(0,.27,t)*(1-smooth(.54,.84,t)))
      j.drift.add(v).clampLength(0,.84)
    }
    s.feet.add(j.drift)
    if(j.where==='box')return
    v.copy(dot).sub(j.landing).sub(j.drift)
    if(v.x*v.x+v.z*v.z>.008){
      const bearing=Math.atan2(v.x,v.z)
      j.facing+=clamp(relAngle(bearing,j.facing),-10*dt,10*dt)
    }
  }
  function bow(type){
    ending=type;legs=[];run=null;s.run=s.speed=0
    s.grip=null;s.pull=s.hangPose=0;s.contactAt=0
    if(type==='box'){
      mood('rest')
      return
    }
    const spot=type==='modern'?vec(.832,1.07,1.134):vec(1.05,.025,1.584)
    const distance=s.feet.distanceTo(spot)
    if(distance<.39&&type==='silent')mood('rest')
    else airborne('bow',spot,type==='modern'?.978:.576,'rug')
  }
  function land(jump){
    s.flight=null;s.land=1;s.leapPose=s.progress=s.twitch=s.reach=s.tuck=s.hangPose=0
    s.inertia+=.591*cos(s.t*7.93)
    s.surface=jump.surface
    s.feet.y=jump.surface
    s.scale=jump.toScale
    s.location=jump.where
    s.skid.copy(s.vel);s.skid.y=0;s.skid.clampLength(0,1.64)
    emit('thud',jump.kind)
    if(jump.kind==='travel'){
      s.skid.set(0,0,0)
      mood(legs.length?'returning':'hunting')
    }else if(jump.kind==='bow')mood('rest')
    else{
      s.last=jump.kind
      if(jump.where!=='rug')s.skid.set(0,0,0)
      mood('skid')
    }
  }
  function leap(dt){
    const j=s.flight
    const span=j.flight.duration
    j.age=Math.min(span,j.age+dt)
    const t=j.age/span
    const attack=j.kind==='attack',miss=j.kind==='miss',flung=j.kind==='flung'
    const chain=miss||j.intercept
    j.flight.write(j.age,s.feet,s.vel)
    if(chain){
      s.feet.addScaledVector(j.redirect,j.age*(1-t)**2)
      s.vel.addScaledVector(j.redirect,(1-t)*(1-3*t))
    }
    if(j.kind==='chase')trackSpot(j,t,dt)
    if(miss&&s.target===TOP_ID)s.feet.z+=.384*sin(pi*t)**2
    s.surface=t<.18?j.fromGround:t>.866?j.surface:.025
    s.scale=mix(j.fromScale,j.toScale,t)
    const reach=attack?smooth(.883,.998,t):0
    const turn=flung?.521:miss?.89:j.kind==='travel'?.482:j.kind==='chase'?.421:.283
    const heading=mix(j.fromYaw,j.yaw,smooth(0,turn,t))
    const yaw=mix(heading,j.facing,attack?smooth(.456,.97,t):smooth(.512,.998,t))
    s.yaw+=clamp(relAngle(yaw,s.yaw),-11.2*dt,11.2*dt)
    const pitch=Math.atan2(-s.vel.y,Math.max(1.35,Math.hypot(s.vel.x,s.vel.z)))
    const depart=chain?1:smooth(0,.253,t)
    const arrive=attack?0:smooth(miss?.344:.646,1,t)
    const tangent=j.turn?-pitch*.312:clamp(pitch*.742,-.65,.696)
    const pose=mix(j.fromPitch,mix(tangent,attack?-.117:0,attack?smooth(.496,.989,t):arrive),smooth(0,chain?.414:.257,t))
    const speed=miss?4.8:6.81
    s.twitch+=clamp(pose-s.twitch,-dt*speed,dt*speed)
    const depth=clamp((s.feet.y-(flung?j.fromGround:0))/.625)
    s.twitch=clamp(s.twitch,-.163-depth*.599,.112+depth*.621)
    s.roll=s.side*(flung?-.388*sin(pi*t):miss?.402*sin(pi*t):.086*sin(t*pi*2))*depth
    s.progress=t
    s.tuck=(flung?.73:miss?.596:attack?.294:.376)*smooth(miss||flung?.057:.298,miss||flung?.384:.69,t)*(1-reach)*(1-arrive)
    s.hangPose=j.release*(1-depart)
    s.mount=j.mount*(1-depart)
    s.leapPose=depart*(1-arrive)*(j.turn?.69:j.stride)
    s.reach=miss?1-smooth(0,.183,t):reach
    s.grip=s.reach>0?s.aim:null
    if(attack){
      v.subVectors(branch(),s.aim)
      const block=smooth(0,.35,v.x*s.side)*smooth(.46,.995,t)
      s.feet.addScaledVector(v,block)
      if(s.reach>0)s.grip=hold.copy(s.aim).addScaledVector(v,block)
      s.focus.copy(s.aim)
    }
    else if(j.kind==='chase')s.focus.copy(world.fx.beam.position)
    else if(j.kind==='travel')s.focus.copy(legs[0]?.goal??branch())
    else if(j.turn)s.focus.copy(branch())
    else s.focus.copy(j.landing).addScaledVector(s.vel,.11)
    if(j.age>=span-1e-8){
      if(attack)impact()
      else land(j)
    }
  }
  function hang(dt){
    const a=s.age
    const b=tree.branches[s.target]
    const swing=sin(10.49*a)*Math.exp(-2.39*a)
    const high=smooth(1.26,2.31,b.world.y)
    const climb=smooth(.187,.48,a)
    const top=s.target===TOP_ID
    const outside=s.target===0
    const mount=s.mount=outside?0:smooth(.34,.942,a)*(top?.433:1)
    const perch=s.target===4||s.target===8?.276:s.target===10||s.target===5?.829:.562
    s.pull=smooth(0,.273,a)
    s.hangPose=smooth(0,.177,a);s.leapPose=1-s.hangPose
    s.brace=climb*(1-mount)
    const turn=-s.side*mix(1.527-.236*climb-.137*swing,-perch,mount)
    s.yaw=s.catchYaw+relAngle(turn,s.catchYaw)*smooth(.0,.371,a)
    const incline=-.271-.409*high-.174*swing+.062*climb+.04*sin(a*13.4)
    s.twitch=mix(s.catchPitch,mix(incline,-.062+.046*sin(8*a),mount),s.pull)
    const arm=mix(1.19-.102*climb+.058*sin(12*a),.441,mount)
    const up=outside?.425+.05*swing:mix(.748+.091*climb+.05*swing,.161,mount)
    const r=(arm*cos(s.twitch)+up*sin(s.twitch))*s.scale
    const y=(up*cos(s.twitch)-arm*sin(s.twitch))*s.scale
    hips.set(-sin(s.yaw)*r,-y,-cos(s.yaw)*r)
    hips.x+=s.side*(.053+.066*swing-.108*mount)
    hips.z+=.065+.032*climb-.065*mount
    s.feet.copy(b.world).add(v.copy(s.catchOffset).lerp(hips,s.pull))
    s.feet.y=Math.max(.304,s.feet.y)+.169*sin(mount*pi)
    s.focus.copy(b.world);s.focus.y+=.357-.239*climb+.718*mount;s.focus.z+=.471+1.213*climb
    s.focus.x+=s.side*(.267*climb+.264*mount)
    s.bat=mount*smooth(.818,1.116,a)*sin((a-.818)*9.6)
    s.surface=.025
    s.roll=s.side*(.06*sin(a*12)+.067*climb)*(1-.79*mount)
    s.combo.update(a)
    if(s.combo.complete)fling(true)
    else if(a>=s.combo.duration)fling(false)
  }
  function tick(dt){
    s.t+=dt;s.age+=dt
    s.land=Math.max(0,s.land-dt*3.667)
    s.glint=Math.max(0,s.glint-dt*4.3)
    const landing=1-s.land
    s.squash=sin(landing*pi)*Math.exp(-2.87*landing)*2.192
    const a=s.age,beam=world.fx.beam
    const ease=(v,goal,k=11)=>mix(v,goal,1-Math.exp(-dt*k))
    let stance=0,wiggle=0,pin=0,step=0,pupil=.532,alert=0
    s.bat=0
    if(!s.flight&&s.state!=='clinging'){
      s.roll=ease(s.roll,0,15);s.twitch=ease(s.twitch,0,22)
      s.leapPose=s.tuck=s.reach=0
    }
    if(s.state!=='clinging')s.brace=ease(s.brace,0,18)
    const midair=s.flight?.kind==='attack'&&s.flight.age<s.flight.flight.duration*.39
    const watching=s.state==='preparing'||s.state==='hunting'||s.state==='feint'||midair
    if(watching&&beam.ready()&&beam.position.distanceTo(branch())>.543){
      s.stare+=dt
      if(s.stare>=(midair?.057:.116)){distracted(midair);return}
    }else s.stare=0
    if(s.state==='observing'){
      const charge=.5-.5*cos(s.t*1.72)
      stance=.274+.381*charge
      pupil=.559+.233*charge
      wiggle=sin(s.t*16.3)*smooth(.56,.94,charge)*.83
      pin=charge*.369
      s.focus.copy(tree.branches[0].world)
    }else if(s.state==='returning'){
      const leg=legs[0]
      s.focus.copy(leg?.points?.[0]??leg?.goal??branch())
      stance=.381+.37*smooth(.0,.121,a)
      if(a>=(s.attack+s.baits===0&&s.location==='wardrobe'?.307:leg?.span?.194:leg?.points?.144:.055))travel()
    }else if(s.state==='running'){
      dash(dt);stance=.168;pin=.48;pupil=.746
    }else if(s.state==='hunting'){
      s.focus.copy(branch())
      stance=.239;step=sin(a*14.75)*.74
      if(a>=(s.wave===1?.193:.131)){
        if(feint)mood('feint')
        else{mood('preparing');emit('trill')}
      }
    }else if(s.state==='feint'){
      s.focus.copy(branch())
      const twitch=sin(pi*clamp(a/.488))
      stance=.237+.639*twitch
      step=.713*sin(a*13.171)
      wiggle=twitch*sin(a*17)
      pin=.53*twitch
      s.bat=.593*twitch
      if(a>.513){feint=false;mood('preparing');emit('trill')}
    }else if(s.state==='preparing'){
      const f=clamp(a/cue.prepare)
      stance=.329+.506*smooth(.0,.55,f)+.134*smooth(.74,.97,f)
      pupil=.653+.314*smooth(0,.44,f)
      pin=.902*smooth(.041,.6,f)
      wiggle=sin(f*pi*5.61)*smooth(.04,.21,f)*(1-smooth(.794,.936,f))
      step=.409*sin(f*pi*8)*smooth(.12,.28,f)*(1-smooth(.61,.8,f))
      if(!s.contactAt&&f>=.761)lock()
      s.focus.copy(s.contactAt?s.aim:branch())
      if(f>=1)launch()
    }else if(s.state==='leap'){
      pupil=.791;pin=.614
      leap(dt)
    }else if(s.state==='clinging'){
      pin=.66-.56*s.mount;pupil=.79;stance=.616*s.mount;alert=.564*s.mount
      hang(dt)
    }else if(s.state==='distracted'){
      alert=1;pupil=.981
      stance=.03+.869*smooth(.162,.307,a)
      s.focus.copy(beam.position)
      s.bat=sin(pi*clamp(a/.346))
      if(a>.317)chase()
    }else if(s.state==='skid'){
      const bait=s.last==='chase'
      if(s.location==='box'){
        const settle=1-(1-clamp(a/.379))**3
        gift.body.position.set(gift.rest.x+.256*settle,gift.rest.y,gift.rest.z+.927*settle)
        s.feet.x=gift.body.position.x;s.feet.z=gift.body.position.z
      }
      s.feet.addScaledVector(s.skid,dt)
      s.skid.multiplyScalar(Math.exp(-dt*12.1))
      s.roll=s.side*.146*sin(pi*clamp(a/.217))
      s.focus.copy(bait?beam.position:branch())
      stance=.596-.31*smooth(.093,.274,a)
      if(bait)s.bat=.95*sin(pi*clamp(a/.352))
      if(a>(bait?.391:.227))s.done=true
    }else if(s.state==='rest'){
      s.sit=smooth(.038,.613,a)
      s.sleep=ending==='box'?smooth(.06,1.04,a):0
      s.focus.copy(s.feet);s.focus.z+=2;s.focus.y+=1.46
      if(ending==='modern'){
        v.set(0,2.486,0).applyMatrix4(tree.tiers[3].matrix).add(tree.root.position)
        s.feet.x=ease(s.feet.x,v.x,7.64)
        s.surface=s.feet.y=ease(s.feet.y,v.y+.405,7.32)
        s.feet.z=ease(s.feet.z,v.z+.164,7)
      }
    }
    if(s.stare>0||s.flight?.kind==='chase'||beam.active&&!ending&&s.state!=='clinging'&&s.flight?.kind!=='attack'){
      alert=1;pupil=.98;pin=0
      s.focus.copy(beam.position)
    }
    s.attention=ease(s.attention,alert,20)
    s.perch=ease(s.perch,s.location==='wardrobe'&&!s.flight?1:0,16)
    if(!s.flight&&s.state!=='clinging'&&s.state!=='running'){
      const target=angleTo(s.feet,s.focus)
      const yaw=s.state==='observing'?-1.253:s.state==='rest'?-.286:s.location==='sofa'?clamp(target,-.283,.21):target
      s.yaw+=clamp(relAngle(yaw,s.yaw)*12.74,-11.9,11.9)*dt
    }
    dir.subVectors(s.focus,s.feet)
    const dx=clamp(relAngle(Math.atan2(dir.x,dir.z),s.yaw)*1.357,-1,1)
    const dy=clamp(Math.atan2(dir.y-.831*s.scale,Math.hypot(dir.x,dir.z))*1.68,-.934,.964)
    s.stance=ease(s.stance,stance,s.flight?23:14)
    s.pupil=ease(s.pupil,pupil,12)
    s.faceX=ease(s.faceX,dx,15);s.faceY=ease(s.faceY,mix(dy,.294,s.sleep),14)
    s.pin=ease(s.pin,pin,18)
    s.steps=step;s.wiggle=wiggle
    const sway=.013*step-.067*wiggle+.047*s.hangPose*sin(a*12)+.037*s.leapPose*sin(a*7.12)
    s.inertia+=((sway-s.sway)*173-s.inertia*9.39)*dt
    s.sway+=s.inertia*dt
  }
  function frame(){
    const blink=s.state==='observing'||s.state==='rest'||s.state==='clinging'||s.state==='skid'?smooth(.943,.999,cos(s.t*1.716+1.073)):0
    let grip=null
    if(s.grip)grip=hold.copy(s.grip)
    return {
      time:s.t,feet:s.feet,surface:s.surface,scale:s.scale,yaw:s.yaw,sit:s.sit,
      roll:s.roll+.079*s.wiggle,pitch:s.twitch,flight:s.leapPose,cling:s.hangPose*(1-s.mount),mount:s.mount,
      dangle:s.hangPose*s.pull*(1-s.mount),sleep:s.sleep,curl:ending==='box'?s.sleep:0,crouch:clamp(s.stance+s.land*.57),
      wiggle:s.wiggle,step:s.steps,lookY:s.faceY,lookX:s.faceX,pupil:s.pupil,
      perch:s.perch,sway:s.sway,squash:s.squash,grip,progress:s.progress,tuck:s.tuck,
      reach:s.reach,bat:s.bat,glint:s.glint,attention:s.attention,brace:s.brace,
      pin:s.pin,blink,worry:s.stance,turn:s.faceX*.33,run:s.run,stride:s.stride,bank:s.bank,side:s.side
    }
  }
  function draw(){cat.pose(frame())}
  function head(){return cat.contact(frame())}
  reset()
  return {s,reset,ready,shake,tick,draw,bow,head}
}
