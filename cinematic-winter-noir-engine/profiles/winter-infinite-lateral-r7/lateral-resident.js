// R7 topology resident: 7 old large strips when no side route. 3 large + 6 small tiles in side sector.
// Same old byte ceiling. Source assets share old indexed buffers, only placement descriptors differ.
function createWinterLateralResident(core,side,network,{byteBudget=1594080}={}){
 if(!Number.isSafeInteger(byteBudget)||byteBudget<=0)throw Error('invalid tile budget');
 const BUDGET=byteBudget,routeCore={...core,moveTraveller(p,delta,lane=0){let q=core.canonical(p.c,p.o+delta);if(q.c<0n)q={c:0n,o:0};p.c=q.c;p.o=q.o;p.lane=Math.max(-2.1,Math.min(2.1,p.lane+lane));return p;}};
 function spec(p){const a=network.layout(p.c),active=network.active(p),q=active||a,d=q?Number(p.c-q.start)*core.LEN+p.o:0,sideSector=!!active||!!q&&(Math.abs(d-q.a)<=12||Math.abs(d-q.b)<=12);
  if(!sideSector){const center=[];for(let j=-2;j<=4;j++){let c=p.c+BigInt(j);if(c>=0n)center.push(c);}return {center,tiles:[],q:null};}
  const center=[],tiles=[],s=BigInt(q.side);for(let j=-1;j<=1;j++){let c=p.c+BigInt(j);if(c>=0n)center.push(c);if(c>=network.START)for(const tx of [s,s*2n])tiles.push([c,tx]);}
  return {center,tiles,q};
 }
 function prune(p){const k=spec(p),w=new Set(k.center.map(String)),t=new Set(k.tiles.map(([c,tx])=>network.tileKey(c,tx)));for(let x of core.cache.keys())if(!w.has(x))core.cache.delete(x);for(let x of side.cache.keys())if(!t.has(x))side.cache.delete(x);return k;}
 function resident(p){const k=prune(p),a=k.center.map(c=>{let id=String(c);if(core.cache.has(id))return core.cache.get(id);let r=core.makeChunk(c);core.cache.set(id,r);return r;}),b=side.resident(k.tiles),n=[...a,...b],bytes=n.reduce((u,x)=>u+x.verts.byteLength,core.indices.byteLength+(b.length?side.indices.byteLength:0));
  if((b.length?n.length>9:n.length>7)||bytes>BUDGET)throw Error('lateral resident limit');return n;
 }
 function stats(p){const k=spec(p);return {sideSector:!!k.q,centralBuffers:core.cache.size,sideBuffers:side.cache.size,tileKeys:[...k.center.map(c=>network.tileKey(c,0n)),...k.tiles.map(([c,tx])=>network.tileKey(c,tx))],budget:BUDGET};}
 return {routeCore,spec,prune,resident,stats,BUDGET};
}
if(typeof module!=='undefined')module.exports={createWinterLateralResident};
