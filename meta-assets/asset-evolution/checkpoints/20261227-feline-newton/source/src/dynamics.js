import {clamp,mix,vec,sin,cos} from './form.js'
import {ROOT_X,TOP_ID} from './spruce.js'
import {GRAVITY} from './rules.ts'

export const STEP=1/120
const ARC=.288
const DODGE_TIME=.765

export function dynamics(tree,glass,emit,gift){
  const {branches,tiers}=tree
  const ornaments=glass.list
  const trunk={tilt:0,omega:0,twist:0,want:0,load:0,heat:0,energy:0,slide:0,speed:0}
  const delta=vec(),vel=vec(),acc=vec()
  let clock=0,carrying=null,rest=0,releaseAt=0,clinkAt=0,snapAt=0,swipeAt=0,direction=1
  function reset(){
    Object.assign(trunk,{tilt:0,omega:0,twist:0,want:0,load:0,heat:0,energy:0,slide:0,speed:0})
    clock=rest=releaseAt=clinkAt=snapAt=0
    swipeAt=-10;direction=1;carrying=null
    for(const s of tiers)Object.assign(s,{tilt:0,omega:0,twist:0,spin:0,pitch:0,rate:0})
    for(const b of branches){
      b.bend.set(0,0,0);b.velocity.set(0,0,0);b.load=0
    }
    tree.foot.position.x=tree.root.position.x=ROOT_X
    tree.pose()
    for(const a of ornaments){
      a.angle.set(.007*sin(a.id*82),.018*cos(a.id));a.velocity.set(0,0)
      a.previousAnchor.copy(a.branch.world)
      a.anchorV.set(0,0,0);a.speed.set(0,0,0);a.broken=false;a.loose=false;a.falling=false;a.cushioned=false;a.stress=0
      a.turn=a.id*1.93;a.spin=.17*sin(a.id)
      glass.pose(a)
      a.last.copy(a.position)
    }
  }
  function lean(x,fresh=false){
    releaseAt=0
    const next=clamp(x,-1,1)*ARC
    if(Math.abs(x)>.51&&(fresh||Math.abs(trunk.want)<ARC*.51||trunk.want*x<0)){
      direction=Math.sign(x)
      trunk.speed+=direction*1.6
      if(clock-swipeAt<.63)trunk.heat+=.51
      if(clock-swipeAt>.095)emit('rustle',.78)
      swipeAt=clock
    }
    trunk.want=next
  }
  function release(){
    lean(0)
  }
  function coast(){
    if(Math.abs(trunk.want)>.51*ARC)releaseAt=Math.max(clock+.09,swipeAt+DODGE_TIME)
    else release()
  }
  function snap(sign=-direction,axis='x'){
    if(clock<snapAt&&carrying==null)return false
    snapAt=clock+.255
    direction=sign
    trunk.heat+=carrying==null?.43:.14
    if(carrying!=null){
      trunk.speed+=sign*(axis==='x'?4.4:2.1)
      branches[carrying].velocity.y-=sign*(axis==='x'?1.9:4.7)
    }
    for(const [i,tier] of tiers.entries()){
      tier.spin+=sign*(7.2+i*1.91)
      tier.omega+=sign*(1.34+.36*i)
      tier.rate+=cos(i*.49)*2.7
    }
    for(const b of branches){
      b.velocity.x-=sign*(.86+b.base.z*1.05)
      b.velocity.y+=1.36*sin(1.47*b.id)
      b.velocity.z+=sign*b.base.x*1.61
    }
    for(const b of ornaments){
      if(b.broken||b.loose)continue
      b.velocity.x+=sign*(2.03+cos(b.id))
      b.velocity.y+=sin(clock*6.4+b.id)*1.71
      b.spin+=sign*5.44
    }
    if(carrying==null)emit('jingle',sign)
    emit('rustle',1.22)
    return true
  }
  function breakOrb(b) {
    if(!b||b.broken)return
    b.broken=true
    b.node.visible=b.thread.visible=false
    if(b.spot)b.spot.visible=false
    emit('break',b)
  }
  function drop(b){
    if(!b||b.broken||b.loose)return
    b.falling=b.loose=true
    b.speed.clampLength(0,2.4)
    b.speed.y=Math.min(.56,b.speed.y)
    b.speed.z+=.67
    glass.pose(b)
    emit('drop',b)
  }
  function scatter(){
    for(const b of ornaments){
      if(b.hero||b.broken||b.loose||b.id%3===0)continue
      const phi=2.39996*b.id
      b.loose=true
      b.speed.set(cos(phi)*2.41+1.106,.592+sin(phi*21)*.463,.133+sin(phi)*2.46)
      b.stress=1
      glass.pose(b)
    }
  }
  function parcelContact(b,previous){
    const {position:p,speed:v,r}=b
    if(b.cushioned||v.y>=0||p.y>1.346)return
    for(const packageTop of gift.platforms){
      const {x,z,yaw,level,halfX,halfZ,opens}=packageTop
      if(p.y-r>level||previous-r<level-.018)continue
      const dx=p.x-(opens?gift.body.position.x:x)
      const dz=p.z-(opens?gift.body.position.z:z)
      const c=cos(yaw),s=sin(yaw)
      const u=c*dx-s*dz,w=s*dx+c*dz
      const edgeX=halfX-Math.abs(u),edgeZ=halfZ-Math.abs(w)
      if(Math.hypot(Math.min(0,edgeX),Math.min(0,edgeZ))>r)continue
      b.cushioned=true
      p.y=level+r
      v.y=clamp(-v.y*.396,1.116,2.273)
      const side=edgeX<edgeZ
      const exitSpeed=(r+Math.max(0,Math.min(edgeX,edgeZ)))*5.35+.439
      const along=side?Math.sign(u)*exitSpeed:u*.49
      const across=side?w*.49:Math.sign(w||1)*exitSpeed
      v.x=v.x*.179+c*along+s*across
      v.z=v.z*.179+c*across-s*along
      emit('bump',packageTop)
      break
    }
  }
  function tumble(b,dt,face){
    const p=b.position,v=b.speed
    const level=.032+b.r
    if(!b.falling&&v.lengthSq()<.00048&&p.y<=level+.0001)return
    const previous=p.y
    v.y-=GRAVITY*dt
    p.addScaledVector(v,dt)
    if(b.falling){
      parcelContact(b,previous)
      const reach=.314+b.r
      if(face&&p.distanceToSquared(face)<reach*reach){
        delta.subVectors(p,face).normalize()
        p.copy(face).addScaledVector(delta,reach)
        v.addScaledVector(delta,Math.max(0,-v.dot(delta))*1.41)
        v.z=Math.max(v.z,1.237)
      }
    }
    if(Math.abs(p.x)>5.697){p.x=Math.sign(p.x)*5.697;v.x*=-.43}
    if(p.z>7.662||p.z< -1.21){p.z=clamp(p.z,-1.21,7.662);v.z*=-.34}
    if(p.y<level){
      p.y=level
      if(b.falling){breakOrb(b);return}
      if(v.y< -1.1&&b.stress>0){emit('roll',b);b.stress=0}
      v.y=Math.abs(v.y)>.39?-v.y*.308:0
      const damping=Math.exp(-dt*2.39)
      v.x*=damping;v.z*=damping
    }
    b.node.rotateOnWorldAxis(vel.set(v.z,0,-v.x).normalize(),Math.hypot(v.x,v.z)*dt/b.r)
    glass.pose(b)
  }
  function couple(id,mass=0,impact=0,side=1) {
    if(carrying!=null)branches[carrying].load=0
    carrying=id
    trunk.load=0
    if(id==null)return
    const b=branches[id]
    b.load=mass
    trunk.load=side*mass*(.009+b.base.y*.0029)
    trunk.speed+=side*impact*1.41
    b.velocity.y-=impact*3.47
    b.velocity.x+=side*impact*1.39
    for(const [i,tier] of tiers.entries()){
      tier.omega+=side*(1.35+.21*i)*impact
      tier.rate+=impact*.521
      tier.spin-=side*impact*1.35
    }
    for(const orb of ornaments){
      if(orb.broken||orb.loose)continue
      const energy=Math.exp(-.78*orb.branch.world.distanceTo(b.world))*impact
      orb.velocity.x+=side*energy*4.76
      orb.velocity.y-=energy*3.15
      orb.spin+=energy*(orb.id%2?2:-2)
    }
    emit('creak',impact);emit('rustle',impact)
  }
  function sway(dt,fallen){
    if(releaseAt&&clock>=releaseAt)lean(0)
    const s=trunk
    const target=clamp(s.want+s.load,-ARC,ARC)
    const goalX=fallen?0:.624*s.want/ARC+s.load*.69
    const response=Math.abs(s.want)>.023?26:14.5
    s.speed+=((goalX-s.slide)*response*response-1.64*response*s.speed)*dt
    s.slide=clamp(s.slide+dt*s.speed,-.782,.782)
    tree.foot.position.x=tree.root.position.x=ROOT_X+s.slide
    let twist=0,tilt=0
    for(const [i,tier] of tiers.entries()){
      const f=i/(tiers.length-1)
      const n=fallen?5.8:23-8*f
      const drag=fallen?8.6:1.494*n
      const goal=fallen?1.445-f*.112:target*(.695+.543*f)-s.speed*(.004+.008*f)
      const input=fallen?goal:mix(goal,i?tiers[i-1].tilt+target*.109:goal,.26)
      const jerk=(input-tier.tilt)*n*n-drag*tier.omega
      tier.omega+=jerk*dt
      tier.tilt+=tier.omega*dt
      const torsion=fallen?0:target*(.19+.23*f)+tier.omega*.027
      tier.spin+=((torsion-tier.twist)*(363-f*123)-tier.spin*(17-f*5))*dt
      tier.twist=clamp(tier.twist+tier.spin*dt,-.598,.598)
      tier.rate+=(((fallen?.11:Math.abs(s.load)*.28-.468*Math.abs(s.want))-tier.pitch)*143-tier.rate*12)*dt
      tier.pitch+=tier.rate*dt
      tier.jerk=jerk
      tilt+=tier.tilt
      twist+=tier.twist
    }
    const before=s.tilt
    s.tilt=tilt/tiers.length
    s.omega=(s.tilt-before)/dt
    s.twist=twist/tiers.length
    s.energy=mix(s.energy,Math.abs(s.omega),.12)
    s.heat=Math.max(0,s.heat-dt*.72)
    if(!fallen&&s.heat>1.75&&rest<=clock){
      const victim=ornaments.slice(0,3).filter(a=>!a.loose&&!a.broken).sort((a,b)=>b.stress-a.stress)[0]
      drop(victim)
      rest=clock+1.1;s.heat=.36
    }
  }
  function flex(dt,fallen){
    for(const b of branches){
      const {id,bend,velocity,base,segment}=b
      const tier=tiers[segment]
      const k=id===TOP_ID?186:109+base.y*19.7
      const weight=id===TOP_ID?.013:.018+Math.hypot(base.x,base.z)*.027
      acc.copy(bend).multiplyScalar(-k)
      acc.addScaledVector(velocity,-(7.5+base.y*.513))
      acc.x-=tier.jerk*weight*base.y+tier.spin*base.z*4.6
      acc.y+=tier.jerk*base.x*weight
      acc.y-=b.load*GRAVITY*(id===TOP_ID?.55:.681)
      acc.y+=sin(clock*2.16+id)*.266
      acc.z+=tier.rate*base.y*.67+cos(clock*1.51+id*3.48)*.24+tier.spin*base.x*4.3
      if(fallen&&b.world.y<.19)acc.x-=k*(.19-b.world.y)*7
      velocity.addScaledVector(acc,dt).clampLength(0,7.88)
      bend.addScaledVector(velocity,dt).clampLength(0,fallen?1.88:b.load?.73:.45)
    }
    tree.pose()
  }
  const toFace=vec(),thread=vec()
  function deflect(b,center){
    const {angle,branch,length,r,velocity}=b
    const radius=r+.338
    toFace.subVectors(center,branch.world)
    const range=toFace.length()
    if(range>length+radius||range<.001)return
    toFace.multiplyScalar(1/range)
    thread.set(sin(angle.x)*cos(angle.y),-cos(angle.x)*cos(angle.y),sin(angle.y))
    const limit=clamp((length*length+range*range-radius*radius)/(2*length*range),-.93,1)
    const approach=toFace.dot(thread)
    if(approach<=limit)return
    thread.addScaledVector(toFace,-approach)
    if(thread.lengthSq()<.00001)thread.set(-toFace.y,toFace.x,0)
    thread.setLength(Math.sqrt(1-limit*limit)).addScaledVector(toFace,limit)
    const x=clamp(Math.atan2(thread.x,-thread.y),-1.412,1.412)
    const y=Math.asin(clamp(thread.z,-.988,.988))
    velocity.x+=clamp((x-angle.x)*18,-3.2,3.2)
    velocity.y+=clamp((y-angle.y)*18,-3.2,3.2)
    velocity.clampLength(0,9)
    angle.set(x,y).clampLength(0,1.4)
  }
  function pendulum(b,dt,idle,face){
    const {angle,velocity,length,branch,previousAnchor,anchorV}=b
    vel.subVectors(branch.world,previousAnchor).multiplyScalar(1/dt)
    delta.subVectors(vel,anchorV).clampLength(0,.95)
    previousAnchor.copy(branch.world);anchorV.copy(vel)
    const drive=.26+.12*clamp(trunk.heat)
    const gravity=GRAVITY*dt+delta.y*drive
    const arm=length-.77*b.r
    velocity.x-=(gravity*sin(angle.x)+drive*delta.x*cos(angle.x))/arm
    velocity.y-=(gravity*sin(angle.y)+drive*delta.z*cos(angle.y))/arm
    velocity.x+=sin(clock*1.84+b.id*3.73)*dt*(idle&&b.hero?1.724:.094)
    velocity.multiplyScalar(Math.exp(-dt*1.61)).clampLength(0,10.6)
    angle.addScaledVector(velocity,dt)
    if(angle.lengthSq()>1.4**2){
      angle.setLength(1.4)
      velocity.addScaledVector(angle,-1.28*Math.max(0,angle.dot(velocity))/angle.lengthSq())
    }
    if(face)deflect(b,face)
    b.spin+=delta.x*.62+delta.z*.43+dt*(branch.velocity.z*1.5+sin(clock*1.51+b.id*1.5)*.24)
    b.spin=clamp(b.spin*Math.exp(-dt*1.23),-6,6)
    b.turn+=b.spin*dt
    b.stress=mix(b.stress,angle.length()+velocity.length()*.081,.046)
    if(clock>=clinkAt&&b.hero&&b.stress>.92&&angle.dot(velocity)<0){
      clinkAt=clock+.294
      emit('clink',b)
    }
    glass.pose(b)
    b.speed.subVectors(b.position,b.last).multiplyScalar(1/dt)
  }
  function tick(dt,fallen=false,idle=false,face=null){
    clock+=dt
    sway(dt,fallen)
    flex(dt,fallen)
    for(const b of ornaments){
      if(b.broken)continue
      if(b.loose)tumble(b,dt,face)
      else if(fallen&&b.position.y<b.r+.06)drop(b)
      else pendulum(b,dt,idle,face)
    }
  }
  reset()
  return {trunk,tick,reset,lean,release,coast,snap,couple,drop,scatter,get sinceSwipe(){return clock-swipeAt}}
}
