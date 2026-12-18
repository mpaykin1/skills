// Host supplies allocation and disposal for one renderer/context only.
export class GPUResourcePool {
 constructor({budget=128*1024*1024}={}){if(!Number.isFinite(budget)||budget<0)throw Error('Invalid budget');this.budget=budget;this.bytes=0;this.entries=new Map();this.tick=0;this.closed=false;}
 acquire({key,bytes,create,dispose}){if(this.closed)throw Error('Pool closed');if(!key||!Number.isSafeInteger(bytes)||bytes<0||typeof create!=='function'||typeof dispose!=='function')throw Error('Invalid resource descriptor');let e=this.entries.get(key);if(e&&e.bytes!==bytes)throw Error('Resource key collision');if(!e){this.trim(Math.max(0,this.budget-bytes));if(this.bytes+bytes>this.budget)throw Error('GPU budget exhausted');const value=create();e={value,bytes,dispose,refs:0,last:0};this.entries.set(key,e);this.bytes+=bytes;}e.refs++;e.last=++this.tick;let released=false;return {value:e.value,release:()=>{if(released)return;released=true;e.refs--;e.last=++this.tick;if(this.closed||this.bytes>this.budget)this.trim(this.closed?0:this.budget);}};}
 trim(target=this.budget){for(const [key,e] of [...this.entries].filter(([,e])=>!e.refs).sort((a,b)=>a[1].last-b[1].last)){if(this.bytes<=target&&!this.closed)break;e.dispose(e.value);this.entries.delete(key);this.bytes-=e.bytes;}return this.bytes;}
 setBudget(bytes){if(!Number.isFinite(bytes)||bytes<0)throw Error('Invalid budget');this.budget=bytes;return this.trim();}
 close(){this.closed=true;this.trim(0);}
 stats(){return {estimatedBytes:this.bytes,budget:this.budget,entries:this.entries.size,active:[...this.entries.values()].filter(e=>e.refs>0).length};}
}
