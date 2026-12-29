// R12 optional untouched far-domain. Prior source and old route region remain unchanged.
// Road reservation and natural co-terrain precede NEW asset placement.
function createWinterRoadFirstDomain(base,{start,end,networkStart=7n}={}){
 if(start===undefined||end===undefined||BigInt(start)<BigInt(networkStart)||(BigInt(start)-BigInt(networkStart))%6n!==0n||BigInt(end)<=BigInt(start))throw Error('explicit aligned new far domain required');
 const BEGIN=BigInt(start),END=BigInt(end),N=6n,LEN=base.LEN,SPAN=Number(N)*LEN,sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
 const has=c=>{c=BigInt(c);return c>=BEGIN&&c<END},block=c=>{c=BigInt(c);return has(c)?BEGIN+((c-BEGIN)/N)*N:null},side=c=>{let k=block(c);return k===null?0:((k-BEGIN)/N%2n===0n?1:-1)};
 function height(c,o,x){let a=base.canonical(c,o),y=base.height(a.c,a.o,x),s=side(a.c);if(!s)return y;
  let q=base.profile(a.c,a.o),d=Number(a.c-block(a.c))*LEN+a.o,dist=s*(x-q.center);
  // A shared broad rolling natural valley, not a post-hoc road cut: strict
  // source central lane, 2m longitudinal seam band and opposite ridge unchanged.
  const along=sm((d-2)/15)*sm((SPAN-2-d)/15),across=sm((dist-3.2)/7.8);
  if(along<=0||across<=0)return y;
  let ridge=s>0?q.mountR:q.mountL,u=Math.max(0,dist),outer=s>0?x-base.xs.at(-1):base.xs[0]-x,fade=1-sm((outer-23)/17);
  const shelf=q.elev+.11+.024*u+.09*ridge*(.64+.23*Math.sin(x*.29+q.phase)+.12*Math.sin(x*.87-q.phase*1.7))+.15*Math.sin(x*.17+q.phase*.8)+.055*q.detail;
  return mix(y,shelf,along*across*fade);
 }
 function reserved(c,solid){let s=side(c);if(!s)return true;const clear=o=>{let m=base.profile(c,o).center;return s>0?solid.max[0]<=m-6.3:solid.min[0]>=m+6.3;};
  for(let o=solid.min[2];o<=solid.max[2]+1e-9;o+=.125)if(!clear(o))return false;return clear(solid.max[2]);
 }
 // Old two-strip branch is protected outside new domain. New sector reserves
 // its own lateral junctions and does not add a conflicting legacy branch.
 function wrapBranch(old){
  const layout=c=>has(c)?null:old.layout(c),adjust=(c,o,x,y)=>has(c)?y:old.adjust(c,o,x,y),material=(c,o,x,m)=>has(c)?x-m:old.material(c,o,x,m),describe=c=>has(c)?null:old.describe(c);
  function move(core,p,delta,sw=0){if(!has(p.c))return old.move(core,p,delta,sw);if(p.branch)throw Error('old branch leaked into new domain');core.moveTraveller(p,delta,sw);return p;}
  function camera(core,p){if(!has(p.c))return old.camera(core,p);let x=base.profile(p.c,p.o).center+p.lane;return {e:[x,core.contact(p.c,p.o,x)+1.68,-p.o],angle:0,branch:null};}
  return {...old,layout,adjust,material,describe,move,camera};
 }
 return {BEGIN,END,has,block,side,height,reserved,wrapBranch};
}
if(typeof module!=='undefined')module.exports={createWinterRoadFirstDomain};
