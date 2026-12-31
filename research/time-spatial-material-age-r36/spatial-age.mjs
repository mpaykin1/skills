// Original bounded local material weathering, independent of host geometry and world time.
export function createSpatialAge({owner,center,radius=1.24,selectRadius=1.15,maxDistance=5,maxAge=60}){
 const vec=x=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite);
 if(typeof owner!=='string'||!owner||!vec(center)||![radius,selectRadius,maxDistance].every(x=>Number.isFinite(x)&&x>0)||selectRadius>radius||!Number.isInteger(maxAge)||maxAge<1||maxAge>65535)throw Error('invalid spatial age contract');
 const anchor=Object.freeze(center.slice());let age=0,rate=0;
 const valid=()=>Number.isInteger(age)&&age>=0&&age<=maxAge;
 function capture(){let b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,age,true);return b}
 function restore(b){if(!(b instanceof Uint8Array)||b.byteLength!==2)throw Error('invalid age snapshot');const a=new DataView(b.buffer,b.byteOffset,2).getUint16(0,true);if(a>maxAge)throw Error('age outside bounds');age=a}
 function simulate(){if(age>=maxAge)throw Error('age boundary');age++}
 function select(firstHit,sourceVisible){
  if(sourceVisible!==true||!firstHit||firstHit.owner!==owner||!Number.isInteger(firstHit.triangle)||firstHit.triangle<0||!vec(firstHit.position)||!Number.isFinite(firstHit.distance)||firstHit.distance<0||firstHit.distance>maxDistance||Math.hypot(...anchor.map((v,j)=>v-firstHit.position[j]))>selectRadius)return null;
  rate=rate>0||age===maxAge?-1:rate<0?1:age===0?1:-1;return rate;
 }
 function settle(outcome){if(!outcome?.ok||rate>0&&age===maxAge||rate<0&&age===0)rate=0;return rate}
 function uniforms(id,sourceVisible){return id===owner&&sourceVisible===true&&age>0?{age:age/maxAge,center:anchor.slice(),radius}:{age:0,center:[0,0,0],radius};}
 return Object.freeze({capture,restore,simulate,valid,select,settle,uniforms,state:()=>({age,rate})})
}
