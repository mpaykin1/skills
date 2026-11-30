// Offline only. Real upstream package; no imitation or fallback layout.
import { MaxRectsPacker } from 'maxrects-packer';
export function layout({width,height,items}) {
 const int=n=>Number.isSafeInteger(n)&&n>0;
 if(!int(width)||!int(height)||width>4096||height>4096||!Array.isArray(items)||!items.length||items.length>10000)throw Error('Invalid atlas dimensions/items');
 const expected=new Map();
 for(const r of items){if(typeof r.id!=='string'||expected.has(r.id)||!int(r.width)||!int(r.height)||r.width>width||r.height>height)throw Error('Invalid/oversize rectangle');expected.set(r.id,r);}
 const packer=new MaxRectsPacker(width,height,0,{smart:true,pot:false,square:false,allowRotation:false});
 packer.addArray(items.map(r=>({...r})));
 const seen=new Set();
 const sheets=packer.bins.map(b=>{
  if(!int(b.width)||!int(b.height)||b.width>width||b.height>height||!b.rects.length)throw Error('Invalid sheet');
  const rects=b.rects.map(r=>{
   const e=expected.get(r.id); if(!e||seen.has(r.id)||r.rot||r.width!==e.width||r.height!==e.height||![r.x,r.y].every(n=>Number.isSafeInteger(n)&&n>=0)||r.x+r.width>b.width||r.y+r.height>b.height)throw Error('Invalid placement');
   seen.add(r.id);return {id:r.id,x:r.x,y:r.y,w:r.width,h:r.height};
  });
  for(let i=0;i<rects.length;i++)for(let j=i+1;j<rects.length;j++){const a=rects[i],b=rects[j];if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)throw Error('Atlas overlap');}
  return {width:b.width,height:b.height,rects};
 });
 if(seen.size!==expected.size)throw Error('Missing atlas frames');return {packer:'maxrects-packer@3.0.0',sheets};
}
let raw='';for await(const chunk of process.stdin)raw+=chunk;process.stdout.write(JSON.stringify(layout(JSON.parse(raw))));
