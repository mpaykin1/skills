// R7 additional x tiles: same original material channel/indexed contact conventions, separate small shared index.
function createWinterLateralTerrain(base,network,adjust=(c,o,tx,x,y)=>y){const rows=base.ROWS,cols=network.COLS,S=base.STEP,L=base.LEN,C=network.TILE/(cols-1),max=6,cache=new Map();
 const indices=new Uint16Array(rows*(cols-1)*6);for(let r=0,k=0;r<rows;r++)for(let j=0;j<cols-1;j++){let a=r*cols+j,b=a+cols;indices.set([a,a+1,b+1,a,b+1,b],k);k+=6;}
 const grids=new Map();function grid(tx){tx=BigInt(tx);if(grids.has(tx))return grids.get(tx);let [a,b]=network.extent(tx),x=Array.from({length:cols},(_,i)=>i===cols-1?b:a+i*C);grids.set(tx,x);return x;}
 function height(c,o,x){let p=base.canonical(c,o),tx=network.tileX(x),y=network.sideHeight(p.c,p.o,x);return tx===0n?y:adjust(p.c,p.o,tx,x,y);}
 function makeChunk(c,tx){c=BigInt(c);tx=BigInt(tx);if(c<network.START||tx===0n||tx>2n||tx<-2n)throw Error('invalid lateral expansion tile');let xs=grid(tx),v=new Float32Array((rows+1)*cols*8);
  for(let r=0;r<=rows;r++){let o=r===rows?L:r*S,q=base.canonical(c,o),m=base.profile(q.c,q.o).center,t=Number(c%64n)*L+o;
   for(let j=0;j<cols;j++){let x=xs[j],h=height(q.c,q.o,x),n=[height(q.c,q.o,x-.05)-height(q.c,q.o,x+.05),.1,height(q.c,q.o+.05,x)-height(q.c,q.o-.05,x)],nn=Math.hypot(...n);v.set([x,h,-o,n[0]/nn,n[1]/nn,n[2]/nn,network.roadCoord(q.c,q.o,x,m),t],(r*cols+j)*8);}}
  return {id:network.tileKey(c,tx),ci:c,cx:tx,verts:v,indices};}
 function get(c,tx){let k=network.tileKey(c,tx);if(cache.has(k)){let a=cache.get(k);cache.delete(k);cache.set(k,a);return a;}if(cache.size>=max)cache.delete(cache.keys().next().value);let a=makeChunk(c,tx);cache.set(k,a);return a;}
 function resident(keys){let wanted=new Set(keys.map(([c,tx])=>network.tileKey(c,tx)));for(let k of cache.keys())if(!wanted.has(k))cache.delete(k);if(keys.length>max)throw Error('lateral tile exceeds resident limit');return keys.map(([c,tx])=>get(c,tx));}
 function contact(c,o,tx,x){let q=base.canonical(c,o);tx=BigInt(tx);const m=get(q.c,tx),xs=grid(tx),r=Math.min(rows-1,Math.floor(q.o/S)),u=(q.o-r*S)/S;let j=Math.max(0,Math.min(cols-2,Math.floor((x-xs[0])/C)));while(j+1<cols-1&&x>xs[j+1])j++;while(j>0&&x<xs[j])j--;let v=Math.max(0,Math.min(1,(x-xs[j])/(xs[j+1]-xs[j]))),k=(r*cols+j)*8,Y=m.verts,a=Y[k+1],b=Y[k+9],d=Y[k+cols*8+1],e=Y[k+(cols+1)*8+1];return u<=v?a+(b-a)*v+(e-b)*u:a+(e-d)*v+(d-a)*u;}
 return {rows,cols,indices,makeChunk,get,resident,contact,height,grid,cache,max};
}
// Side placement uses real donor bounds and exact original GPU geometry, never generated substitute shapes.
function createWinterLateralAssets(base,network,oldPlan,protos){const cache=new Map(),MAX=12;
 const kinds=k=>protos.filter(p=>p.kind===k),trees=kinds('tree'),lamps=kinds('lamp'),houses=kinds('house'),sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 function permitted(c,tx,list,p){const [lo,hi]=network.extent(tx),q=network.layout(c);if(!q||Math.sign(Number(tx))!==q.side)return false;
  const raw=network.sideHeight(c,p.o,p.x);p.y=raw+(p.proto.kind==='house'?-p.proto.outerBaseY*p.s[1]+.001:p.proto.kind==='lamp'?-.008:-.02);
  const a=oldPlan.bounds(p),f=oldPlan.bounds(p,'support'),inner=p.proto.kind==='tree'?a:f,pad={x:p.x,o:p.o,minX:inner.min[0]-.86,maxX:inner.max[0]+.86,minO:inner.min[2]-.86,maxO:inner.max[2]+.86,blend:p.proto.kind==='house'?1.4:.75,target:raw},b={min:[pad.minX-pad.blend,0,pad.minO-pad.blend],max:[pad.maxX+pad.blend,0,pad.maxO+pad.blend]},solid={min:[Math.min(a.min[0],b.min[0]),0,Math.min(a.min[2],b.min[2])],max:[Math.max(a.max[0],b.max[0]),0,Math.max(a.max[2],b.max[2])]};
  if(solid.min[0]<lo+.12||solid.max[0]>hi-.12||solid.min[2]<.3||solid.max[2]>base.LEN-.3||list.some(x=>oldPlan.overlaps(x.solid,solid,.18)))return false;
  const k=Number(c-q.start)*base.LEN;for(let d=Math.max(q.a,solid.min[2]+k-network.CLEAR);d<=Math.min(q.b,solid.max[2]+k+network.CLEAR)+1e-8;d+=.125){let x=network.pos(q,d),o=d-k,dx=Math.max(solid.min[0]-x,x-solid.max[0],0),dz=Math.max(solid.min[2]-o,o-solid.max[2],0);if(dx*dx+dz*dz<network.CLEAR**2)return false;}
  p.box=a;p.solid=solid;p.pad=pad;if(p.proto.emitter){let v=oldPlan.rotated(p.proto.emitter,p.yaw,p.s);p.emitter=[p.x+v[0],p.y+v[1],p.o-v[2]];}list.push(p);return true;
 }
 function generate(c,tx){const q=network.layout(c);if(!q||q.side!==Math.sign(Number(tx)))return [];let a=[],[lo,hi]=network.extent(tx),salt=c+tx*0x632be59bd9b4e019n,rand=k=>base.hash(salt,k),xOptions=(j)=>[lo+2.7,hi-2.7,(hi+lo)/2,lo+4.5,hi-4.5].sort((x,y)=>rand(j+Math.round((x-lo)*9))-rand(j+Math.round((y-lo)*9))),put=(p,k)=>{p.id=network.tileKey(c,tx)+'/'+k;return permitted(c,tx,a,p)};
  if(rand(501)<.22){const s=.58+.10*rand(502),p=houses[0];for(let x of [(lo+hi)/2,lo+5.1,hi-5.1])if(put({proto:p,x,o:14+1.6*(rand(503)-.5),s:[s,s*(.9+.2*rand(504)),s],yaw:Math.PI*(rand(505)>.5?1:0)},'house'))break;}
  {const p=lamps[Math.floor(rand(510)*lamps.length)%lamps.length],s=.85+.16*rand(511);for(let o of [7.5,20.2,14]){let ok=false;for(let x of xOptions(512)){let target=network.pos(q,Number(c-q.start)*base.LEN+o),side=target>x?1:-1,yaw=Math.sign(p.emitter[0])===side?0:Math.PI;if(put({proto:p,x,o,s:[s,s,s],yaw},'lamp')){ok=true;break;}}if(ok)break;}}
  for(let j=0;j<2;j++){let proto=trees[Math.floor(rand(530+j)*trees.length)%trees.length],s=.77+.18*rand(540+j),o=(j?20.8:7.3)+1.5*(rand(550+j)-.5);for(let x of xOptions(560+j*100))if(put({proto,x,o,s:[s,s*(.94+.12*rand(570+j)),s],yaw:Math.PI*2*rand(580+j)},'tree'+j))break;}
  return a;}
 function layout(c,tx=0n){c=BigInt(c);tx=BigInt(tx);if(tx===0n)return oldPlan.layout(c);let k=network.tileKey(c,tx);if(cache.has(k)){let a=cache.get(k);cache.delete(k);cache.set(k,a);return a;}if(cache.size>=MAX)cache.delete(cache.keys().next().value);let a=generate(c,tx);cache.set(k,a);return a;}
 function adjust(c,o,tx,x,y){for(let p of layout(c,tx)){let b=p.pad,dx=Math.max(b.minX-x,x-b.maxX,0),dz=Math.max(b.minO-o,o-b.maxO,0),w=1-sm(Math.max(dx,dz)/b.blend);if(w>0)y+=(b.target-y)*w;}return y;}
 return {layout,adjust,rotated:oldPlan.rotated,bounds:oldPlan.bounds,overlaps:oldPlan.overlaps,cache,MAX};
}
if(typeof module!=='undefined')module.exports={createWinterLateralTerrain,createWinterLateralAssets};
