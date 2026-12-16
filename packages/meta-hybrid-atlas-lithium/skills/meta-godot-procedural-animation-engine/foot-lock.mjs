// Independent contact controller for Godot-derived TwoBoneIK. Y-up, metres.
// Physics supplies the actual root and ground query; this module never moves it.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),len=a=>Math.hypot(...a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),unit=(a,f=[1,0,0])=>len(a)>1e-9?mul(a,1/len(a)):f.slice(),lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function limitedLeg(root,target,pole,L,M,minFlex=.08,maxFlex=2.45,previous=null){
 if(!(L>0&&M>0&&minFlex>=0&&maxFlex>minFlex&&maxFlex<Math.PI))throw Error('Invalid leg');
 const distance=a=>Math.sqrt(Math.max(0,L*L+M*M+2*L*M*Math.cos(a))),d=sub(target,root),u=unit(d,previous?unit(sub(previous.end,root)):[0,-1,0]);
 const r=clamp(len(d),distance(maxFlex),distance(minFlex)),end=add(root,mul(u,r));
 let p=sub(pole,root);p=sub(p,mul(u,dot(p,u)));if(len(p)<1e-8&&previous){p=sub(previous.mid,root);p=sub(p,mul(u,dot(p,u)))}if(len(p)<1e-8){const f=Math.abs(u[0])<.8?[1,0,0]:[0,0,1];p=sub(f,mul(u,dot(f,u)))}
 const a=(r*r+L*L-M*M)/(2*r),h=Math.sqrt(Math.max(0,L*L-a*a)),mid=add(add(root,mul(u,a)),mul(unit(p),h));
 return {root:root.slice(),mid,end,error:len(sub(end,target)),flex:Math.acos(clamp((r*r-L*L-M*M)/(2*L*M),-1,1))};
}
export class FootLock{
 constructor({stride=.64,swing=.30,lift=.18,spread=.19,sole=.08,trigger=.26}={}){if(!(stride>0&&swing>0&&lift>=0&&spread>=0&&sole>=0&&trigger>0))throw Error('Invalid gait');Object.assign(this,{stride,swing,lift,spread,sole,trigger});this.feet=[];this.last=null;this.next=0;this.distance=0;}
 step(root,forward,dt,ground){if(!(dt>0&&dt<=.05)||![root,forward].every(v=>v.length===3&&v.every(Number.isFinite)))throw Error('Invalid step');const f=unit([forward[0],0,forward[2]]),side=[-f[2],0,f[0]],sample=(p)=>{const y=ground(p[0],p[2]);if(!Number.isFinite(y))throw Error('No ground');return [p[0],y+this.sole,p[2]]},neutral=i=>add(root,mul(side,(i?1:-1)*this.spread));
 if(!this.last){this.last=root.slice();this.feet=[0,1].map(i=>({pos:sample(neutral(i)),state:'stance'}));}
 const delta=sub(root,this.last);delta[1]=0;this.last=root.slice();const dist=len(delta);this.distance+=dist;const speed=dist/dt,dir=unit(delta,f);
 let busy=this.feet.some(x=>x.state==='swing');
 for(const foot of this.feet)if(foot.state==='swing'){foot.t=Math.min(1,foot.t+dt/this.swing);const t=foot.t,s=t*t*(3-2*t),p=lerp(foot.from,foot.to,s);p[1]+=this.lift*16*t*t*(1-t)*(1-t);foot.pos=p;if(t===1){foot.state='stance';foot.pos=foot.to.slice();}}
 if(!busy&&speed>.025){let i=this.next;const lag=j=>dot(sub(neutral(j),this.feet[j].pos),dir);if(lag(1-i)>lag(i)+.12)i=1-i;const foot=this.feet[i],off=sub(neutral(i),foot.pos);off[1]=0;if(len(off)>this.trigger){foot.state='swing';foot.t=0;foot.from=foot.pos.slice();foot.to=sample(add(neutral(i),mul(dir,Math.min(this.stride*.65,speed*this.swing*.5+this.stride*.28))));this.next=1-i;}}
 return this.feet.map(f=>({position:f.pos.slice(),planted:f.state==='stance'}));
 }
}
// Host adapter for an original direct hip-knee-ankle chain, uniform positive scale.
// Target solving is separate from the original mesh and its bind matrices.
export function applyLegThree(THREE,bones,solution){if(bones.length!==3||bones[1].parent!==bones[0]||bones[2].parent!==bones[1])throw Error('Direct chain required');bones[0].updateWorldMatrix(true,true);for(let i=0;i<2;i++){const b=bones[i],c=bones[i+1],a=b.getWorldPosition(new THREE.Vector3()),from=c.getWorldPosition(new THREE.Vector3()).sub(a),to=new THREE.Vector3(...[solution.mid,solution.end][i]).sub(a);if(from.lengthSq()<1e-12||to.lengthSq()<1e-12)throw Error('Degenerate bone');const w=b.getWorldQuaternion(new THREE.Quaternion()),p=b.parent?b.parent.getWorldQuaternion(new THREE.Quaternion()):new THREE.Quaternion();b.quaternion.copy(p.invert().multiply(new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()).multiply(w)));b.updateWorldMatrix(false,true)}return bones[2].getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(...solution.end));}
