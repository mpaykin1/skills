import type {Car} from './cars'

// Distances in metres in the same coordinate system as the Blender shell.
// The main needles, sub-dials and warning strip share these dimensions.
const positions:Record<string,number[]>={
  ae86:[.354,1.113,.126,.074,.062,-.075,.062,9000,180],
  fd:[.354,1.027,.126,.002,.071,.141,.055,9000,180],
  r32:[.354,1.105,.127,.071,.062,-.071,.062,10000,180],
  evo:[.354,1.134,.099,.072,.065,-.074,.065,9000,180],
  nsx:[-.354,.998,.106,.071,.066,-.074,.065,9000,300],
  s15:[.354,1.081,.139,.000,.074,.135,.053,9000,180],
  supra:[.354,1.062,.136,.000,.076,.142,.05,8000,180],
}

export const gauges={
  fuel:{tile:167,low:0,high:1},
  coolant:{tile:183,low:45,high:128},
  boost:{tile:503,low:-1,high:1.2},
  volts:{tile:504,low:8,high:18},
  oil:{tile:505,low:50,high:150},
  pressure:{tile:506,low:0,high:7},
  split:{tile:507,low:0,high:50},
}
export type Gauge=keyof typeof gauges

export function seat(spec:Car){
  const [x,y,z,tx,tr,sx,sr,rpm,speed]=positions[spec.id]
  const cluster=(x:number,r:number,full:number)=>({x,r,full,y:-.221-(.07-r)*.43,z:-.691+Math.abs(x)*.113})
  const pod=(kind:Gauge,x:number,y:number,r=.027,z=-.665)=>({kind,x,y,r,z,...gauges[kind]})
  const dials=[]
  switch(spec.id){
    case 'fd':
      dials.push(pod('oil',-.113,-.203,.031),pod('fuel',-.178,-.237,.027),pod('coolant',-.112,-.276,.029))
      break
    case 'r32':
      dials.push(pod('volts',-x-.075,-.354,.032,-.543),pod('oil',-x,-.354,.032,-.543),
        pod('boost',-x+.075,-.354,.032,-.543),
        pod('split',-.175,-.211,.026),pod('coolant',-.175,-.274,.024),
        pod('fuel',.175,-.211,.026),pod('pressure',.175,-.274,.024))
      break
    case 'nsx':
      for(const side of [-1,1]){
        dials.push(pod(side<0?'fuel':'pressure',side*.177,-.213,.026),pod(side<0?'coolant':'volts',side*.174,-.274,.024))
      }
      break
    case 's15':
      dials.push(pod('coolant',-.127,-.208,.034),pod('fuel',-.137,-.276,.026),pod('boost',.288,-.139,.037,-.639))
      break
    case 'supra':
      dials.push(pod('fuel',-.132,-.213,.036),pod('coolant',-.156,-.282,.024))
      break
    default:
      dials.push(pod('fuel',-.181,-.238,.027),pod('coolant',.181,-.238,.027))
  }
  return {x,y,z,tach:cluster(tx,tr,rpm),speed:cluster(sx,sr,speed),dials}
}
