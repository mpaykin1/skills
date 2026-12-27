export const NEWTON_KG = 7
export const GRAVITY = 9.81
export type Wave = 1 | 2 | 3
export type Location = 'rug' | 'sofa' | 'wardrobe' | 'side' | 'hearth' | 'runner' | 'window'
export type Ending = 'silent' | 'modern' | 'box'

interface Pounce {
  from:Location
  branch:number
  prepare:number
  flight:number
  via?:'front' | 'back' | 'circle'
  feint?:boolean
}

interface WavePlan {
  grip:number
  strokes:number
  gap:number
  impact:number
  radius:number
  attacks:readonly Pounce[]
}

export const waves:Record<Wave,WavePlan> = {
  1: {grip:1.86, strokes:3, gap:.47, impact:.78, radius:.40, attacks:[
    {from:'rug',branch:0,prepare:1.21,flight:.72},
    {from:'hearth',branch:8,prepare:1.04,flight:.71,via:'front'},
    {from:'side',branch:1,prepare:.97,flight:.727,via:'back'},
    {from:'runner',branch:3,prepare:.93,flight:.615,via:'front'},
    {from:'rug',branch:2,prepare:.91,flight:.628,via:'back'}
  ]},
  2: {grip:1.62, strokes:4, gap:.38, impact:.96, radius:.48, attacks:[
    {from:'sofa',branch:4,prepare:.925,flight:.723},
    {from:'rug',branch:0,prepare:.84,flight:.667,feint:true},
    {from:'hearth',branch:10,prepare:.804,flight:.658,via:'back'},
    {from:'runner',branch:8,prepare:.79,flight:.642},
    {from:'side',branch:2,prepare:.822,flight:.604,via:'front'},
    {from:'window',branch:1,prepare:.762,flight:.634,feint:true}
  ]},
  3: {grip:1.42, strokes:5, gap:.31, impact:1.12, radius:.57, attacks:[
    {from:'wardrobe',branch:5,prepare:.853,flight:.776},
    {from:'hearth',branch:8,prepare:.744,flight:.605,via:'front'},
    {from:'sofa',branch:0,prepare:.754,flight:.621,via:'back'},
    {from:'rug',branch:2,prepare:.731,flight:.583,via:'circle'},
    {from:'runner',branch:3,prepare:.696,flight:.562,via:'front',feint:true},
    {from:'side',branch:4,prepare:.721,flight:.675,via:'back'},
    {from:'wardrobe',branch:9,prepare:.95,flight:.756}
  ]}
}

export const attacks=([1,2,3] as Wave[]).flatMap(wave =>
  waves[wave].attacks.map(plan => ({wave,...plan}))
)

type ShakeAxis = 'x' | 'y' | 'motion' | 'buttons'
type Direction = -1 | 1

export class ShakeOff {
  readonly goal:number
  readonly duration:number
  readonly gap:number
  count=0
  axis:ShakeAxis='y'
  last:Direction=1
  at=-1
  attemptedAt=-1
  slowAt=-1
  constructor(wave:Wave, consecutive:boolean) {
    const plan=waves[wave]
    this.goal=plan.strokes+Number(consecutive)
    this.duration=plan.grip
    this.gap=plan.gap
  }
  get complete(){
    return this.count===this.goal
  }
  update(age:number){
    if(this.count&&!this.complete&&age-this.at>this.gap){
      this.count=0
      this.slowAt=age
    }
  }
  stroke(age:number,axis:ShakeAxis,sign:Direction){
    if(this.complete||age>=this.duration)return false
    this.update(age)
    const interval=age-this.attemptedAt
    this.attemptedAt=age
    if(this.count&&(axis!==this.axis||sign===this.last||interval<.067))return false
    this.axis=axis
    this.last=sign
    this.at=age
    this.count++
    return true
  }
}

type Position = {x:number,y:number,z:number}

export class Trajectory {
  readonly origin:Position
  readonly velocity:Position
  readonly duration:number
  constructor(start:Position, end:Position, duration:number) {
    this.origin={x:start.x,y:start.y,z:start.z}
    this.duration=duration
    this.velocity={
      x:(end.x-start.x)/duration,
      y:(end.y-start.y)/duration+GRAVITY*duration*.5,
      z:(end.z-start.z)/duration
    }
  }
  write(t:number,out:Position,velocity:Position) {
    const {origin:a,velocity:v}=this
    out.x=a.x+v.x*t
    out.y=a.y+v.y*t-GRAVITY*.5*t*t
    out.z=a.z+v.z*t
    velocity.x=v.x
    velocity.y=v.y-GRAVITY*t
    velocity.z=v.z
  }
  timeAtHeight(y:number){
    const vy=this.velocity.y
    return (vy+Math.sqrt(Math.max(0,vy*vy+2*GRAVITY*(this.origin.y-y))))/GRAVITY
  }
}

export type Defense = 'evade' | 'close' | 'fling' | 'curious'
const points:Record<Defense,number>={evade:100,close:150,fling:60,curious:80}

export class Score {
  total=0
  streak=0
  longest=0
  bonus=0
  earn(action:Defense){
    const value=points[action]+10*Math.min(this.streak,5)
    this.total+=value
    this.longest=Math.max(this.longest,++this.streak)
    return value
  }
  finish(saved:number,ending:Ending){
    this.bonus=200*saved+(ending==='box'?250:0)
    this.total+=this.bonus
  }
}
