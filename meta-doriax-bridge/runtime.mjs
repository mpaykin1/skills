export class DenseWorld {
 constructor(capacity=16384){if(!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError('capacity');this.capacity=capacity;this.count=0;this.next=1;this.ids=new Float64Array(capacity);this.pos=new Float32Array(capacity*3);this.vel=new Float32Array(capacity*3);this.index=new Map();this.acc=0;}
 spawn(x=0,y=0,z=0){if(this.count===this.capacity)throw new RangeError('capacity');if(![x,y,z].every(Number.isFinite))throw new TypeError('position');const id=this.next++,i=this.count++;this.ids[i]=id;this.index.set(id,i);this.pos.set([x,y,z],i*3);this.vel.fill(0,i*3,i*3+3);return id;}
 velocity(id,x,y,z){const i=this.index.get(id);if(i===undefined)return false;if(![x,y,z].every(Number.isFinite))throw new TypeError('velocity');this.vel.set([x,y,z],i*3);return true;}
 remove(id){const i=this.index.get(id);if(i===undefined)return false;const j=--this.count;this.index.delete(id);if(i!==j){const moved=this.ids[j];this.ids[i]=moved;this.index.set(moved,i);this.pos.copyWithin(i*3,j*3,j*3+3);this.vel.copyWithin(i*3,j*3,j*3+3);}return true;}
 update(dt){if(!Number.isFinite(dt)||dt<0)throw new RangeError('dt');this.acc+=Math.min(dt,0.1);const h=1/60;while(this.acc>=h){for(let k=0;k<this.count*3;k++)this.pos[k]+=this.vel[k]*h;this.acc-=h;}}
 each(fn){for(let i=0;i<this.count;i++)fn(this.ids[i],this.pos[i*3],this.pos[i*3+1],this.pos[i*3+2]);}
}
export function selectLOD(distance,previous,thresholds,hysteresis=0.1){let level=Math.max(0,Math.min(thresholds.length,previous));while(level<thresholds.length&&distance>thresholds[level]*(1+hysteresis))level++;while(level>0&&distance<thresholds[level-1]*(1-hysteresis))level--;return level;}
