const assert=require('assert'),{m14ePlan,m14eWoodAtlas,m14eUV}=require('./door-plan.js');const crypto=require('crypto');
let checks=0,parts=0,hinges=0,distinct=new Set(),minArea=Infinity,minGap=Infinity;let count={lever:0,ring:0,knob:0};
function ok(v){assert(v);checks++;}
for(let k=0;k<7;k++){let a=m14ePlan(k);assert.deepStrictEqual(a,m14ePlan(k));checks++;parts+=a.pieces.length;hinges+=a.hinges.length;count[a.handle.kind]++;distinct.add(JSON.stringify(a.pieces));
 for(let [i,p] of a.pieces.entries()){let [x0,x1,y0,y1,z0,z1]=p.bounds;ok(x0>=-.505&&x1<=.505&&y0>=0&&y1<=1.938&&z0>=-.036&&z1<=.112);
  let area=0;for(let j=0;j<p.poly.length;j++){let a=p.poly[j],b=p.poly[(j+1)%p.poly.length];ok(a[0]>=x0-1e-9&&a[0]<=x1+1e-9&&a[1]>=y0-1e-9&&a[1]<=y1+1e-9);area+=a[0]*b[1]-a[1]*b[0];let uv=m14eUV(k,...a);ok(uv.every(v=>v>=0&&v<=1));}ok(area>0);minArea=Math.min(minArea,area/2);
  for(let q of a.pieces.slice(0,i)){let b=q.bounds,overlap=Math.min(x1,b[1])-Math.max(x0,b[0]),vertical=Math.min(y1,b[3])-Math.max(y0,b[2]);ok(overlap<=1e-8||vertical<=1e-8);minGap=Math.min(minGap,Math.max(-overlap,-vertical));}
  if(!/косяк|притолока/.test(p.name))ok(z0<=a.backing.z1&&z1>a.backing.z1);
 }
 ok(a.backing.x0<-.41&&a.backing.x1>.41&&a.backing.y1>1.8);for(let h of a.hinges)ok(Math.abs(h.x)===.417&&Math.abs(h.doorPlateX)<.417&&Math.abs(h.jambPlateX)>.418&&Math.abs(h.x-h.doorPlateX)<.14);ok(a.handle.x*a.side<0&&Math.abs(a.handle.x)<.34);
}
ok(distinct.size===7);ok(Object.values(count).every(n=>n>0));
const t=m14eWoodAtlas();assert.deepStrictEqual(t,m14eWoodAtlas());checks++;
for(let k=0;k<8;k++){let px=(k%4)*t.tile[0],py=Math.floor(k/4)*t.tile[1];ok(t.maxs[k]-t.mins[k]>42);for(let y=0;y<t.tile[1];y++)for(let x=0;x<t.tile[0];x++)if(x<2||x>=t.tile[0]-2||y<2||y>=t.tile[1]-2){let xx=Math.max(2,Math.min(t.tile[0]-3,x)),yy=Math.max(2,Math.min(t.tile[1]-3,y)),i=((py+y)*t.width+px+x)*4,j=((py+yy)*t.width+px+xx)*4;ok(t.data.slice(i,i+4).every((v,z)=>v===t.data[j+z]));}}
for(let f of [()=>m14ePlan(-1),()=>m14ePlan(7),()=>m14ePlan(1.5),()=>m14eUV(8,0,0),()=>m14eUV(0,NaN,0)]){assert.throws(f);checks++}
console.log(JSON.stringify({checks,negative:5,parts,hinges,handles:count,distinct:distinct.size,minArea,minGap,atlas:[t.width,t.height],tile:t.tile,colorRanges:t.mins.map((v,i)=>[v,t.maxs[i]]),hash:crypto.createHash('sha256').update(t.data).digest('hex')}));
