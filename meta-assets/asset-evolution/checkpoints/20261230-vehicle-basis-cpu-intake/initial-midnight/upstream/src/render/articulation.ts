import {Quaternion,Vector3} from 'three'
import config from '../sim/arms.json'
import {clamp} from '../sim/math'
import type {Vehicle} from '../sim/dynamics'
import type {seat} from '../sim/seat'

export const steeringRotation=(steer:number)=>clamp(-steer*config.ratio,-config.limit,config.limit)
const axis=new Vector3(0,0,1),sideAxis=new Vector3(1,0,0),up=new Vector3(0,1,0)
const mirror=(values:number[],side:number)=>new Vector3(side*values[0],values[1],values[2])
export function restingArm(side:number){
  const shoulder=mirror(config.shoulder,side)
  const elbow=mirror(config.elbow,side)
  const wrist=mirror(config.wrist,side)
  const palm=mirror(config.palm,side)
  const direction=wrist.clone().sub(shoulder).normalize()
  const pole=elbow.clone().sub(shoulder)
  pole.addScaledVector(direction,-pole.dot(direction)).normalize()
  return {side,shoulder,elbow,wrist,palm,pole,upper:shoulder.distanceTo(elbow),lower:elbow.distanceTo(wrist)}
}
const neutral=[restingArm(-1),restingArm(1)]
const twist=new Quaternion(),rotation=new Quaternion(),tilt=new Quaternion()
const finger=new Vector3(),shift=new Vector3(),wrist=new Vector3(),elbow=new Vector3()
const arm=new Vector3(),lower=new Vector3(),pole=new Vector3(),offset=new Vector3(),upper=new Vector3()

function joint(data:Float32Array,at:number,q:Quaternion,origin:Vector3,moved:Vector3){
  q.toArray(data,at)
  offset.copy(origin).applyQuaternion(q).negate().add(moved).toArray(data,at+4)
  data[at+7]=0
}

// The wrist follows the rim or selector. Intersect two spheres about the
// shoulder and wrist, then choose a point on their intersection circle
// toward the resting elbow. This keeps both bones at their authored length.
export function poseArms(data:Float32Array,at:number,v:Vehicle,eyes:ReturnType<typeof seat>){
  const rotationZ=steeringRotation(v.steer)
  for(const rest of neutral){
    const {side,palm,shoulder}=rest
    const reach=side*eyes.x<0?clamp(v.reach):0
    twist.setFromAxisAngle(axis,rotationZ)
    finger.copy(palm).applyQuaternion(twist)
    if(reach>0){
      shift.set(v.leverX-eyes.x+side*.016,-.516+config.drop,
        -.268+v.leverZ+config.forward).applyAxisAngle(sideAxis,config.tilt)
      finger.lerp(shift,reach)
      const arc=4*reach*(1-reach)
      finger.y+=.067*arc
      finger.z+=.114*arc
      rotation.setFromAxisAngle(up,side*.661).multiply(tilt.setFromAxisAngle(sideAxis,-.297))
      twist.slerp(rotation,reach)
    }
    wrist.copy(rest.wrist).sub(palm).applyQuaternion(twist).add(finger)
    arm.copy(wrist).sub(shoulder)
    const d=arm.length()
    arm.divideScalar(d)
    const along=(d*d+rest.upper**2-rest.lower**2)/(2*d)
    const radius=Math.sqrt(Math.max(0,rest.upper**2-along**2))
    pole.copy(rest.pole).addScaledVector(arm,-rest.pole.dot(arm)).normalize()
    elbow.copy(shoulder).addScaledVector(arm,along).addScaledVector(pole,radius)
    joint(data,at,twist,rest.palm,finger)
    lower.copy(rest.elbow).sub(rest.wrist).normalize()
    upper.copy(elbow).sub(wrist).normalize()
    rotation.setFromUnitVectors(lower,upper)
    joint(data,at+8,rotation,rest.wrist,wrist)
    lower.copy(rest.elbow).sub(shoulder).normalize()
    upper.copy(elbow).sub(shoulder).normalize()
    rotation.setFromUnitVectors(lower,upper)
    joint(data,at+16,rotation,shoulder,shoulder)
    at+=24
  }
}
