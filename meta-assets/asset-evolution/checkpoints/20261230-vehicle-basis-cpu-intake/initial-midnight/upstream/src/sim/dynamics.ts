import {axleTransfer,cornerPower,roadProfile,supported,driveSlip,evolved,loaded,splitTorque,progressive,refined,steering,shiftProtection,tireAngle,TireState,type Handling,type Profile} from './handling'
import { angle, clamp, damp, hypot, mix, smooth } from './math'
import {bruise,collision,impactWindow,scarFloats,yawInertia,type Hit} from './impact'
import {roadLayers,fling} from './deposits'
import {stripHeight} from './rumble'
import {engineReadings} from './telemetry'
import {factory,type Setup} from './setup'
import {rubberGrip,tireHeat,tirePressure} from './thermal'
import {overhead} from './canopies'
import {inMill} from './timber'
import {lookout} from './lookout'
import { galleryWater,surfaceWater } from './tunnel'
import { slush, snowCover } from './alpine'
import {filmAt,runoff,splash,waterDrag,waterLift} from './pavement'
import { type Contact, type Sample } from './roads'
import { surfaceAt } from './yard'
import type { Car } from './cars'

export const stepTime=1/120
export type Input = { throttle:number,brake:number,steer:number,handbrake:number,clutch?:number }
export const idle:Input={throttle:0,brake:0,steer:0,handbrake:0}
const g=9.80665
class Spring{
  x=0
  v=0
  step(target:number,omega:number,dt:number,zeta=.77){
    this.v+=((target-this.x)*omega*omega-2*zeta*omega*this.v)*dt
    this.x+=this.v*dt
    return this.x
  }
}
export function tireCurve(slip:number,stiffness:number){
  const a=slip*stiffness*10.3
  return Math.sin(1.50*Math.atan(a-.16*(a-Math.atan(a))))
}

export class Vehicle {
  x=0;z=0;y=0;a=0;vx=0;vz=0;yaw=0;steer=0;throttle=0;braking=0;hand=0;boost=0
  ax=0;ay=0;gear=1;rpm=920;shift=0;reverseTime=0;speed=0;u=0;v=0;slip=0;spin=0
  skid=0;impact=0;impactCooldown=0;road:Contact|null=null;distance=0
  oilC=71;waterC=76;fuel=1;odometer=0
  pitch=new Spring();roll=new Spring();heave=new Spring()
  wheelSteer=[0,0,0,0]
  damper=Array.from({length:4},()=>new Spring())
  compression=[0,0,0,0]
  wheelSpeed=[0,0,0,0]; wheelTurn=[0,0,0,0];loads=[0,0,0,0]; travel=[0,0,0,0]
  longitudinalSlip=[0,0,0,0]
  filmMm=[0,0,0,0]
  deposits=roadLayers()
  scars=new Float32Array(scarFloats)
  lift=[0,0,0,0]
  splashLeft=0
  splashRight=0
  brakePressure=[1,1,1,1]
  discCelsius=[21,21,21,21]
  tread=[42,42,42,42]
  carcass=[39,39,39,39]
  setup:Setup
  tireFx=[0,0,0,0];tireFy=[0,0,0,0]
  // A low-speed guardrail brush can change the trajectory without
  // triggering the damage threshold or the collision sound.
  touchedWall=false
  handling?:Handling
  response=new TireState()
  assist=1
  launch=false
  traction=0
  private starting=false
  private reduction=0
  manual=false
  clutch=0
  clutchImpulse=0
  limiter=0
  windowTravel=0
  windowRate=0
  look=0
  reach=0
  leverX=-.034
  leverZ=-.049
  private leverGear=1
  private actionTime=0
  private extension=0
  constructor(public spec:Car){this.setup=factory(spec)}
  place(p:Sample,initialSpeed=0){
    const {handling,assist,manual,oilC,waterC,fuel,odometer,setup,launch,windowTravel,windowRate,deposits}=this
    Object.assign(this,new Vehicle(this.spec),{handling,assist,manual,oilC,waterC,fuel,odometer,setup,launch,windowTravel,windowRate,deposits})
    this.x=p.x;this.z=p.z;this.y=p.y;this.a=p.a;this.pitch.x=Math.atan(p.slope);this.roll.x=Math.atan(p.bank)
    this.vx=Math.sin(p.a)*initialSpeed;this.vz=-Math.cos(p.a)*initialSpeed
    this.u=initialSpeed;this.speed=initialSpeed
    this.wheelSpeed.fill(initialSpeed/this.spec.radius)
    this.road=surfaceAt(this.x,this.z,this.y)
    this.heave.x=p.y
  }
  get kmh(){return this.speed*3.6}
  get frontAxle(){return this.spec.wheelbase*(1-this.spec.front)}
  get center(){return this.spec.wheelbase*(.5-this.spec.front)}
  get direction(){return this.gear<0?-1:1}
  get isDrifting(){return this.speed>6 && this.u>3 && Math.abs(this.slip)>.163 && Math.abs(this.slip)<1.34 && this.yaw*this.slip<0}
  changeGear(delta:number){
    if(!this.manual||this.shift>0||this.gear<1||Math.abs(delta)!==1)return false
    const next=this.gear+delta
    const c=this.spec
    if(next<1||next>c.gears.length)return false
    const expected=Math.abs(this.u)*c.gears[next-1]*this.setup.drive*9.5493/c.radius
    if(delta<0&&expected>c.limit*.983)return false
    this.gear=next
    this.shift=.178-.093*this.clutch
    this.clutchImpulse=0
    return true
  }
  step(input:Input,wet:number,dt=stepTime,flat=false){
    this.touchedWall=false
    const t=this.handling,detail=refined(t)?t:undefined
    const patch=loaded(t)?t:undefined
    const support=supported(t)?t:undefined
    const c=this.spec,sin=Math.sin(this.a),cos=Math.cos(this.a)
    const u=sin*this.vx-cos*this.vz, v=cos*this.vx+sin*this.vz
    this.u=u;this.v=v;this.speed=hypot(u,v)
    this.slip=Math.atan2(v,Math.max(2,Math.abs(u)))
    this.impactCooldown=Math.max(0,this.impactCooldown-dt);this.impact=damp(this.impact,0,9,dt)
    this.road=flat?null:surfaceAt(this.x,this.z,this.y)
    const p=this.road, terrain=p?.y??this.y, da=this.a-(p?.a??this.a)
    const longitudinal=p?.slope??0,bank=p?.bank??0
    const along=Math.cos(da),across=Math.sin(da)
    const grade=longitudinal*along+bank*across,cross=bank*along-longitudinal*across
    const falling=wet
    wet=surfaceWater(wet,p)
    const sheltered=wet>0&&(this.x>1151&&this.z> -796&&this.x<2110||p?.road.kind==='katsura'&&Math.abs(this.x+2942)<22)
    const openSide=wet>0&&p?.road.kind==='nanase'
    const water=flat?0:wet*(1-.928*snowCover(terrain,this.z))
    const retention=water>0?runoff(longitudinal,bank):0
    const trackWidth=c.mass<1100?.185:c.mass>=1400?.234:.216
    const speedDrying=smooth(4,19,this.speed)*(1-smooth(.022,.114,Math.abs(this.slip)))
    let sprayL=0,sprayR=0
    if(this.gear===-1 && input.throttle>.1 && u>-.5){this.gear=1;this.reverseTime=0}
    if(this.gear>0 && input.brake>.18 && u<.45 && input.throttle<.1) {
      this.reverseTime+=dt
      if(this.reverseTime>.28){this.gear=-1;this.shift=0}
    }else this.reverseTime=0
    const reverse=this.gear<0
    const throttle=reverse?input.brake:input.throttle, brake=reverse?input.throttle:input.brake
    const response=evolved(t)?smooth(.04,.24,Math.abs(this.slip))*this.assist:0
    const pedalRate=throttle>this.throttle?mix(9,t?.opening??9,response):mix(14,patch?.releaseSpeed??t?.closing??14,response)
    this.throttle=damp(this.throttle,throttle,pedalRate,dt)
    if(patch){
      // The unload transient depends on the amount of pedal actually
      // released. A steady, small throttle should keep the tires working.
      const s=this.response
      s.gas=damp(s.gas,this.throttle,s.gas>this.throttle?4.8:11,dt)
      const lift=smooth(.032,.49,s.gas-this.throttle)*smooth(.047,.27,Math.abs(this.slip))
      s.coast=damp(s.coast,lift,lift>s.coast?34:7.6,dt)
    }
    this.braking=damp(this.braking,brake,21,dt)
    this.hand=damp(this.hand,input.handbrake,input.handbrake>this.hand?19:t?.handReturn??8,dt)
    const tune=this.setup
    const ratio=tune.drive*(reverse?3.4:c.gears[this.gear-1])
    const wheelRPM=Math.abs(u)*ratio*9.5493/c.radius
    this.shift=Math.max(0,this.shift-dt)
    const opened=this.clutch
    this.clutch=damp(opened,reverse?0:input.clutch??0,24,dt)
    const omega=this.wheelSpeed
    const rearOverspeed=(Math.max(omega[2],omega[3])*c.radius-u)/Math.max(4.3,u)
    const transfer=this.starting?Math.max(this.spin,smooth(.045,.138,rearOverspeed)):this.spin
    const nominal=c.awd?c.awd+(c.awd<.4?transfer*.17:0):0
    const bias=c.awd&&evolved(t)?splitTorque(this,t,nominal,dt):nominal
    const drivenRPM=Math.abs(mix(omega[2]+omega[3],omega[0]+omega[1],bias)*.5)*ratio*9.5493
    // Limit wheelspin during a standing start. A brake tap, a clutch kick
    // or steering into a corner gives torque control back to the driver.
    if(this.speed<.82&&this.throttle<.22)this.starting=true
    if(!this.launch||this.gear<1||this.gear>2||u>29||this.manual||this.clutch>.05||this.hand>.052
        ||this.braking>.12||this.setup.lock>=49||Math.abs(this.steer)>.109||Math.abs(this.slip)>.064||Math.abs(this.yaw)>.207)this.starting=false
    if(this.starting){
      const frontOverspeed=(Math.max(omega[0],omega[1])*c.radius-u)/Math.max(4.3,u)
      const slip=c.awd?Math.max(rearOverspeed,frontOverspeed):rearOverspeed
      const error=slip-(.108-wet*.019)
      this.reduction=clamp(this.reduction+error*dt*14,0,.67)
      this.traction=clamp(this.reduction+error*1.77,0,.856)
    }else{
      this.reduction=0;this.traction=damp(this.traction,0,23,dt)
    }
    if(patch&&!this.starting)this.traction=Math.max(this.traction,driveSlip(this,patch,dt))
    const launchRPM=this.starting?1596+Math.min(1174,drivenRPM*.313):2050
    const coupled=Math.max(drivenRPM,920+this.throttle*(1-this.shift)*launchRPM)
    const flywheel=c.tone==='rotary'?.118:c.tone==='six'?.227:.173
    const free=920+this.throttle*(c.limit-680)*(this.limiter>0?.865:1)
    const revs=mix(coupled,free,this.clutch)
    this.rpm=damp(this.rpm,clamp(revs,890,c.limit+80),14-7*this.clutch,dt)
    // Releasing the clutch transfers the flywheel's excess angular momentum
    // through the selected ratio. Tyre grip still limits acceleration.
    if(opened>=.678&&this.clutch<.678&&this.shift<=0){
      this.clutchImpulse=flywheel*Math.max(0,this.rpm-Math.max(1370,drivenRPM))*(Math.PI/30)
    }
    if(!this.manual && !reverse && this.shift===0 && this.hand<.25&&this.clutch<.08){
      const gear=this.gear
      const coasting=t?.gearHold!==undefined&&shiftProtection(this,t as Profile,dt)
      const protectedRPM=coasting?this.speed*ratio*9.5493/c.radius:wheelRPM
      if(protectedRPM>c.limit*(coasting?.971:.905) && gear<c.gears.length)this.gear++
      else if((!coasting||protectedRPM<c.limit*.247)&&gear>1 && wheelRPM<c.limit*(.31+.145*this.throttle) && wheelRPM*c.gears[gear-2]/c.gears[gear-1]<c.limit*.86)this.gear--
      if(gear!==this.gear)this.shift=.185
    }
    this.boost=damp(this.boost,this.throttle*smooth(1650,4100,this.rpm),c.turbo?1/c.turbo:30,dt)
    const torque=Math.min(c.torque*(.66+.34*smooth(750,c.peak,this.rpm)),c.power*7023/this.rpm)
    const force=torque*ratio*.895/c.radius*(c.turbo?.69+.31*this.boost:1)
    if(roadProfile(t)&&!this.starting)this.traction=Math.max(this.traction,cornerPower(this,t,force,bias,wet,dt))
    const limitRPM=reverse?4300:c.limit
    this.limiter=Math.max(0,this.limiter-dt)
    if(this.limiter<=0&&(drivenRPM>limitRPM&&this.clutch<.82||this.clutch>=.82&&this.rpm>c.limit))this.limiter=.058
    const cut=this.shift>.046||this.limiter>0
    if(drivenRPM>=this.rpm && this.clutchImpulse>0)this.clutchImpulse=0
    const kick=Math.min(c.torque*1.67,this.clutchImpulse/.072)
    this.clutchImpulse=Math.max(0,this.clutchImpulse-kick*dt)
    const drive=((cut?0:force*this.throttle*(1-this.traction))+kick*ratio*.895/c.radius)*this.direction*(1-this.hand*.83)*(1-this.clutch)
    // Speed-sensitive rack travel. Countersteer is applied through the front wheels.
    const rack=tune.lock*Math.PI/180
    const maxTurn=Math.min(rack,.064+Math.atan((14.8*c.wheelbase)/(u*u+36))*1.28)
    const slide=smooth(.04,.3,Math.abs(this.slip))*smooth(2,6,u)*smooth(4,9,this.speed)
    const driver=input.steer*maxTurn
    const align=clamp(this.slip*.998-this.yaw*.107,-rack,rack)*this.assist*smooth(3,8,this.speed)*smooth(-1,4,u)
    const hold=slide*smooth(.28,.89,this.throttle)*smooth(.06,.34,-input.steer*this.slip)*(1-this.hand)
    // Wider steering kits retain some of their extra lock under power,
    // even while the speed-sensitive rack is limiting straight-line travel.
    const travel=smooth(41,53,tune.lock)
    const assisted=driver*(1-.61*slide+(.244+.072*travel)*hold)+input.steer*(.032+.033*travel)*hold
    // Retain access to the full rack for a manual catch. Otherwise the
    // straight-line steering limit would make a large slide unrecoverable.
    const manual=input.steer*mix(maxTurn,rack,slide)
    const target=clamp(mix(manual,assisted,this.assist)+align*(.39+.61*slide),-rack,rack)
    this.steer=t?steering(this,t,input.steer,maxTurn,rack,dt,wet):damp(this.steer,target,Math.abs(target)>Math.abs(this.steer)?8.9:13,dt)
    const ride=tune.ride*.001
    const cg=c.height*.38+ride*.878
    const springs=tune.rate*.01
    const damping=tune.damping*.01
    const frequency=Math.sqrt(springs)
    if(detail)axleTransfer(this,detail,frequency,damping,dt)
    else if(t){
      const rate=frequency/t.loadTime
      this.response.longitudinal=damp(this.response.longitudinal,this.ax,rate,dt)
      this.response.lateral=damp(this.response.lateral,this.ay,rate*(.79+.24*damping),dt)
    }
    const front=clamp(c.front-(t?this.response.longitudinal:this.ax)*cg/(g*c.wheelbase),.22,.78)
    const right=clamp(.5-(t?this.response.lateral:this.ay)*cg/(g*c.track),.14,.86)
    const rollShare=(right-.5)*(tune.roll-50)*.012
    const down=c.mass*g+this.speed*this.speed*.32
    const tangent=Math.tan(this.steer)
    // The limited-slip units oppose excess differential wheel speed. The
    // geometric speed difference in a turn alone should not wind them up.
    const diff=(i:number,share:number)=>{
      const delta=(omega[i]-omega[i+1])*c.radius-c.track*this.yaw
      if(t&&i===2){
        const power=Math.abs(drive)*share
        const coast=(1-this.throttle)*c.mass*4.15
        const preload=(62+t.powerLock*power+t.coastLock*coast)*tune.differential/44
        const target=preload*Math.tanh(delta*t.clampRate/Math.max(1,preload))
        if(detail){
          // The clutch pack builds locking torque under load. Crossing
          // zero shaft speed cannot feed energy back into the faster wheel.
          const current=this.response.lock
          return this.response.lock=damp(current*target<0?0:current,target,1/detail.lockTime,dt)
        }
        return target
      }
      const preload=share>0?60+Math.abs(drive)*share*(i===0?.097:.219):0
      const torqueBias=i===0?1:tune.differential/44
      return clamp(delta*(i===0?58:124),-preload,preload)*torqueBias
    }
    const frontDiff=diff(0,bias),rearDiff=diff(2,1-bias)
    const drag=patch?patch.engine*c.torque*ratio/c.radius*smooth(1350,c.limit,this.rpm)
      *(1-this.throttle)**2*(1-this.clutch)*smooth(.041,.238,Math.abs(this.slip)):0
    const reflected=flywheel*ratio*ratio/(c.radius*c.radius)*(1-this.clutch)*smooth(1850,3500,drivenRPM)
    let lx=0,ly=0,moment=0,breakaway=0,sliding=0
    let bump=0
    for(let i=0;i<4;i++){
      const f=i<2,s=(i%2?1:-1),side=s*c.track*.5,axle=(f?1-c.front:-c.front)*c.wheelbase
      const roadS=(p?.s??0)+along*axle-across*side
      const roadD=(p?.offset??0)+across*axle+along*side
      const shoulder=p&&!p.road.urban&&p.road!==lookout&&!(p.road.kind==='nanase'&&inMill(this.x,this.z,.953))?clamp((Math.abs(roadD)-p.road.width*.5-.066)/.423):0
      // Contact patches at each axle encounter the same irregularity at different times.
      const ribs=stripHeight(p?.road.kind,roadS,roadD)
      const surface=flat?0:ribs+(.0023*Math.sin(roadS*1.13)+.0017*Math.sin(roadS*2.6+roadD*.539)
        +.00087*Math.sin(roadS*4.632-roadD*.165))*(1+3.4*shoulder)
      // Redistribute roll load between axles without adding vertical force.
      const axleLoad=f?front:1-front
      const split=clamp(right+(f?rollShare:-rollShare)/axleLoad,.03,.97)
      const weight=down*axleLoad*(s>0?split:1-split)
      const staticLoad=c.mass*g*(f?c.front:1-c.front)*.5
      const springRate=(f?34900:31300)*c.stiffness*springs
      const damper=this.damper[i]
      const displacement=(weight-staticLoad)/springRate+surface
      const travelStop=.072+Math.min(0,ride)
      damper.step(clamp(displacement,-.071,travelStop),21.6*c.stiffness*frequency,dt,damping+.004)
      const stop=Math.max(0,displacement-travelStop)
      const normal=Math.max(staticLoad*.12,weight+(surface-damper.x)*1940+stop*springRate*.18)
      this.loads[i]=normal
      this.compression[i]=damper.x
      bump+=surface*.25
      // A partial Ackermann rack allows the inside front tire to turn more.
      const angle=f?Math.atan2(c.wheelbase*tangent,c.wheelbase-.845*side*tangent):0
      this.wheelSteer[i]=angle
      const sa=Math.sin(angle),ca=Math.cos(angle)
      const dx=u-side*this.yaw,dy=v+axle*this.yaw
      const long=dx*ca+dy*sa,lat=-dx*sa+dy*ca
      const slip=Math.atan2(lat,Math.max(Math.abs(long),2.4))
      const patchX=this.x+axle*sin+side*cos,patchZ=this.z-axle*cos+side*sin
      const tireWet=openSide?galleryWater(falling,roadS,roadD):sheltered?falling*(1-overhead(patchX,this.y,patchZ)):wet
      const mu=c.grip*(1-.255*tireWet)
      const frost=p?slush(terrain,p.z,roadD,tireWet):0
      const pressure=tirePressure(this,i)
      const elasticity=1+clamp((pressure-(f?241:236))*.00187,-.12,.118)
      const tire=rubberGrip(this.tread[i],pressure,f)
      const depth=filmAt(patchX,patchZ,roadD,openSide||sheltered?tireWet:water,retention)
      // The leading axle pushes a swath of water aside. During a drift the
      // trailing tires move out of these tracks into undisturbed water.
      const lead=f===(u>=0)
      const mm=this.filmMm[i]=depth*(lead?1:1-speedDrying*.294)
      const lift=this.lift[i]=waterLift(mm,this.speed,pressure)
      const intensity=splash(mm)*(lead?.673:.47)
      if(s<0)sprayL+=intensity
      else sprayR+=intensity
      const camber=-(f?tune.nose:tune.tail)
      const lateralLoad=clamp((weight/staticLoad-1)*1.49,-.65,1)
      const tilt=camber-1.1
      const alignment=clamp(1+.021*tilt*lateralLoad-.0081*tilt*tilt,.874,1.037)
      const limit=mu*(1-lift)*(1-.27*shoulder)*(1-frost)*normal*tire*alignment*clamp(1.08-.08*normal/(c.mass*g*.25),.89,1.08)
      const share=(f?bias:1-bias)*.5
      const effort=drive*share+s*(f?frontDiff:rearDiff)
      const hand=f?0:this.hand
      const rolling=normal*(.013+shoulder*.062)
      const overrun=share*(this.limiter>0?1:1-this.throttle)*(1-this.clutch)*c.mass*.42
      const wheel=omega[i]*c.radius
      // Solve the tyre force implicitly against the rotating mass at the
      // contact patch. A regularized rolling speed keeps the step stable as
      // the car stops, even when braking on a wet, unloaded inside wheel.
      const rollingSpeed=Math.max(4.3,Math.abs(long))
      const slipRate=(wheel-long)/rollingSpeed
      const peak=.093-.018*tireWet
      const locking=-slipRate*Math.sign(long)
      const abs=this.braking>.28&&Math.abs(long)>3.1&&locking>peak*1.08
      const pad=this.brakePressure[i]=clamp(this.brakePressure[i]+dt*(abs?-13:4.8),.12,1)
      const hydraulic=f?1.135*tune.brakes/56:.91*(100-tune.brakes)/44
      const fade=1-.183*smooth(593,924,this.discCelsius[i])
      const brakeForce=normal*this.braking*hydraulic*pad*fade*(t?.brake??1)+hand*c.mass*4.67*(t?.handGain??1)
      const inertia=8.9+c.mass*.0024+share*reflected*.49*(1-hand)
      const mobility=dt/inertia
      const net=effort-(rolling+overrun)*Math.tanh(long*1.45)
      const free=wheel+mobility*(drag?net-share*drag*Math.tanh(wheel*.56):net)
      const braked=free-clamp(free,-brakeForce*mobility,brakeForce*mobility)
      const elastic=(braked-long)/(mobility+peak*rollingSpeed/limit)
      const stress=detail?hypot(slipRate,detail.fadeAngle*Math.sin(slip)):Math.abs(slipRate)
      const excess=smooth(peak*.95,peak+.24,stress)
      const shearLoad=patch&&!f?smooth(.06,.31,Math.abs(slip))*(1-hand):0
      const recovery=patch?patch.adhesion*(1-this.throttle)*shearLoad:0
      const wheelLimit=limit*(1-(t?.traction??.16)*excess*(1-recovery))
      // In a power slide the friction vector turns towards the lateral
      // slip velocity. This also sheds speed by scrubbing across the road.
      const slipMagnitude=Math.max(peak,Math.abs(slipRate))
      // In a pronounced slide the rear wheels still roll forward. As
      // their lateral speed rises, allow motor torque to balance scrub
      // without giving the rear axle the entire friction budget.
      const carry=support&&!f?smooth(support.carryStart,support.carryStart+support.carryRange,Math.abs(slip))*
        this.throttle*(1-hand):0
      const ratioAtPatch=support?support.vector*(1-support.carryVector*carry):t?.vector??.81
      const direction=slipMagnitude/hypot(slipMagnitude,lat/rollingSpeed*ratioAtPatch)
      let saturation=wheelLimit*mix(.981,direction*.981,smooth(.06,.31,Math.abs(slip))*(1-hand))
      if(patch&&shearLoad>0&&elastic*long>0){
        // Under power the rear contact patch still has to corner. Make
        // room inside its friction circle, then solve wheel speed against
        // the smaller longitudinal impulse. ABS still owns braking.
        const share=support?support.carryGrip*carry+support.forwardShare*bias*shearLoad:0
        const reserve=shearLoad*(patch.patch-share+patch.spinClamp*this.response.coast)
        saturation=Math.min(saturation,wheelLimit*Math.sqrt(Math.max(.09,1-reserve*reserve)))
      }
      let fx=detail?progressive(saturation,elastic,detail.saturation):clamp(elastic,-saturation,saturation)
      const newSpeed=free-fx*mobility
      const peripheral=newSpeed-clamp(newSpeed,-brakeForce*mobility,brakeForce*mobility)
      // Only motion across the pads heats the disc. A locked wheel heats
      // the road and tread instead. Integrate work at the mean wheel speed.
      const stopping=Math.min(brakeForce,Math.abs(newSpeed)/mobility)
      const heat=stopping*Math.abs(wheel+peripheral)*.5*.903
      if(!flat)fling(this.deposits,i,dt,this.speed,peripheral,shoulder,tireWet,mm,frost,heat)
      const capacity=(f?7.25:5.52)*(c.mass/1290)*486
      const temp=this.discCelsius[i]
      const convection=(temp-21)*(9.1+.821*this.speed+tireWet*29)
      const radiation=5.25e-9*((temp+273)**4-294**4)
      this.discCelsius[i]=clamp(temp+(heat-convection-radiation)*dt/capacity,21,1020)
      this.wheelSpeed[i]=peripheral/c.radius
      this.longitudinalSlip[i]=(peripheral-long)/rollingSpeed
      const traction=Math.sqrt(Math.max(0,1-(fx/wheelLimit)**2))
      const angleAtPatch=t?tireAngle(this,t,i,slip,long,dt):slip
      let fy=-wheelLimit*tireCurve(angleAtPatch,c.stiffness*(f?1:t?.rearStiffness??1.09)*elasticity)*traction
      if(t&&!f)fy*=1-t.rearFalloff*smooth(.078,.355,Math.abs(angleAtPatch))*(.35+.65*this.throttle)
      if(patch&&!f){
        const remaining=wheelLimit*traction
        const grip=patch.slideFriction*shearLoad*(support?1-support.driveReturn*bias:1)
        fy=mix(fy,-remaining*Math.tanh(angleAtPatch*12),grip)
      }
      const locked=hand*(1-smooth(0,.41,Math.abs(peripheral)/rollingSpeed))
      if(locked>0){
        const inverse=1/Math.max(1,hypot(long,lat))
        fx=mix(fx,-limit*.75*long*inverse,locked)
        fy=mix(fy,-limit*.71*lat*inverse,locked)
      }
      const shear=Math.abs(fx*(peripheral-long))+Math.abs(fy*lat)
      const rollingWork=rolling*Math.abs(long)/elasticity
      tireHeat(this,i,shear,rollingWork,tireWet,dt,intensity)
      this.tireFx[i]=fx;this.tireFy[i]=fy
      if(share>0&&slipRate*this.direction>0&&this.clutch<.5)breakaway=Math.max(breakaway,detail?smooth(peak*.95,peak+.24,Math.abs(slipRate)):excess)
      sliding=Math.max(sliding,Math.abs(slip)*2.36,excess*.57,locked)
      const forward=fx*ca-fy*sa-waterDrag(mm,dx,trackWidth)
      const lateral=fx*sa+fy*ca-waterDrag(mm,dy,trackWidth)
      lx+=forward;ly+=lateral;moment+=axle*lateral-side*forward
      this.wheelTurn[i]=(this.wheelTurn[i]+this.wheelSpeed[i]*dt)%(2*Math.PI)
      const jounce=(terrain-this.y)+axle*(grade-this.pitch.x)+side*(cross-this.roll.x)+surface
      this.travel[i]=clamp(jounce*.91+damper.x*.09,-.082,.087)
    }
    const wash=smooth(4,24,this.speed)
    this.splashLeft=damp(this.splashLeft,clamp(sprayL)*wash,sprayL>this.splashLeft?41:10,dt)
    this.splashRight=damp(this.splashRight,clamp(sprayR)*wash,sprayR>this.splashRight?41:10,dt)
    this.spin=damp(this.spin,breakaway,6,dt)
    this.skid=clamp(sliding)*smooth(1,8,this.speed)
    const ax=(lx-.6125*c.drag*u*Math.abs(u))/c.mass-g*grade
    const ay=ly/c.mass-g*cross
    if(detail){this.response.ax=ax;this.response.ay=ay}
    this.ax=damp(this.ax,ax,11,dt);this.ay=damp(this.ay,ay,10,dt)
    this.vx+=(ax*sin+ay*cos)*dt;this.vz+=(-ax*cos+ay*sin)*dt
    const inertia=yawInertia(this)*(detail?1:t?.inertia??1)
    this.yaw+=moment/inertia*dt
    if(t?.unwind!==undefined){
      const returning=smooth(.008,.154,this.yaw*this.slip)*t.unwind*(1-smooth(.042,.23,input.steer*this.slip))
      const release=patch?1-patch.returnDrag*this.response.coast:1
      this.yaw*=Math.exp(-dt*(.28+this.assist*(smooth(.19,.73,Math.abs(this.slip))*t.yawDrag*(1-.351*hold)+returning)*release))
    }else{
      // Preserve the A and B01 multiplication order at fractional assist.
      this.yaw*=Math.exp(-dt*(.28+this.assist*smooth(.19,.73,Math.abs(this.slip))*(t?.yawDrag??3.5)*(1-.351*hold)))
    }
    // Blend to no-slip steering at walking pace to avoid static tyre oscillation.
    const crawl=1-smooth(1.4,4.8,Math.abs(u))
    if(crawl>0){
      this.yaw=damp(this.yaw,u*Math.tan(this.steer)/c.wheelbase,crawl*17,dt)
      const residual=(this.vx*cos+this.vz*sin)-this.yaw*c.wheelbase*c.front
      const correction=residual*(1-Math.exp(-dt*crawl*19))
      this.vx-=cos*correction;this.vz-=sin*correction
      if(this.speed<.25 && throttle<.02){
        this.vx=0;this.vz=0;this.yaw=0
      }
    }
    this.a=angle(this.a+this.yaw*dt)
    this.x+=this.vx*dt;this.z+=this.vz*dt
    this.distance+=this.speed*dt
    engineReadings(this,torque*(1-this.traction),cut,wet,dt)
    this.pitch.step(Math.atan(grade)+this.ax*.0044/springs,12*frequency,dt,damping+.02)
    this.roll.step(Math.atan(cross)+this.ay*.0064/springs,11*c.stiffness*frequency,dt,damping+.02)
    const h=this.heave.step(terrain+bump+(grade*u+cross*v)*.072,23*frequency,dt,damping-.02)
    this.y=clamp(h,terrain-.036,terrain+.16)
    this.animate(dt)
  }
  private animate(dt:number){
    // Lead the turn and look through the slide even with opposite lock.
    const lead=clamp(this.yaw*.326,-.27,.27)+this.steer*.176
    const direction=this.gear<0?(this.spec.id==='nsx'?.654:-.654):lead+this.slip*.819
    this.look=damp(this.look,clamp(direction,-.936,.936)*smooth(.45,4.6,this.speed),8.54,dt)
    if(this.leverGear!==this.gear){
      this.leverGear=this.gear
      this.actionTime=.282
    }
    this.actionTime=Math.max(0,this.actionTime-dt)
    // Keep the hand on the lever through consecutive shifts. Pass through
    // the neutral plane before moving the selector across the H pattern.
    const onStick=this.actionTime>.051
    this.extension=clamp(this.extension+dt*(onStick?8.986:-6.14))
    this.reach=smooth(0,1,this.extension)
    const slot=this.gear<0?this.spec.gears.length+1:this.gear
    const aimX=.034*(Math.floor((slot-1)/2)-1)
    const aimZ=slot%2?-.049:.049
    if(this.actionTime<.189){
      const same=Math.abs(this.leverX-aimX)<.004
      if(Math.abs(this.leverZ)<.008||same)this.leverX=damp(this.leverX,aimX,62,dt)
      this.leverZ=damp(this.leverZ,same?aimZ:0,58,dt)
    }
  }
  hit(nx:number,nz:number,depth:number,arm=0){
    this.touchedWall=true
    this.x+=nx*depth;this.z+=nz*depth
    const radius=.5*this.spec.width
    const x=this.x+arm*Math.sin(this.a)-nx*radius
    const z=this.z-arm*Math.cos(this.a)-nz*radius
    collision(this,undefined,x,z,-nx,-nz)
  }
  registerImpact(speed:number,hit?:Hit){
    if(speed<1.2 || this.impactCooldown>0)return
    if(hit)bruise(this,speed,hit)
    this.impact=speed;this.impactCooldown=impactWindow;this.heave.v+=Math.min(1.3,speed*.13)
  }
}
