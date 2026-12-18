// Conservative sampled route; host must supply capsule clearance and swept collision checks.
export function corridorNavigation(field,edge,{step=1,radius=.4,maxSlope=.65,clear,sweep,maxNodes=20000}={}){
 if(![step,radius,maxSlope].every(Number.isFinite)||step<=0||radius<=0||maxSlope<0||typeof clear!=='function'||typeof sweep!=='function')throw Error('Navigation requires collision queries');
 const {start,end,axis,reverse}=edge.corridor,[lo,hi]=edge.span;
 const nx=Math.ceil((end-start)/step),nz=Math.floor((hi-lo-2*radius)/step);
 if(nz<0||(nx+1)*(nz+1)>maxNodes)return null;
 const nodes=new Map(),key=(i,j)=>i*(nz+1)+j;
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
 const u=start+(end-start)*i/nx,v=lo+radius+j*step,x=axis==='x'?u:v,z=axis==='x'?v:u,y=field.height(x,z),p=[x,y,z];
 if(Number.isFinite(y)&&clear(p,radius))nodes.set(key(i,j),{i,j,p});
 }
 const queue=[],prev=new Map();for(const [k,n] of nodes)if(n.i===0){queue.push(k);prev.set(k,null);}
 for(let head=0;head<queue.length;head++){
 const k=queue[head],n=nodes.get(k);if(n.i===nx){const path=[];let q=k;while(q!==null){path.push(nodes.get(q).p);q=prev.get(q);}path.reverse();return reverse?path.reverse():path;}
 for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const i=n.i+di,j=n.j+dj;if(i<0||i>nx||j<0||j>nz)continue;const k2=key(i,j),m=nodes.get(k2);if(!m||prev.has(k2))continue;const d=Math.hypot(m.p[0]-n.p[0],m.p[2]-n.p[2]);if(Math.abs(m.p[1]-n.p[1])>maxSlope*d||!sweep(n.p,m.p,radius)||!sweep(m.p,n.p,radius))continue;prev.set(k2,k);queue.push(k2);}
 }return null;
}
