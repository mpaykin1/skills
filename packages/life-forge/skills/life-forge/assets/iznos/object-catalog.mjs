import {fieldHash,brokenPatch} from './road-surface.mjs';
const recipes=Object.freeze({
 'protruding nails':'nail','bent bolts':'bolt','torn wires':'wire','splintered boards':'board','cobwebs':'web',
 'broken glass':'glass','compressed soil':'depression','trapped litter':'paper','tilted signs':'sign',
 'sagging fences':'fence','crushed cans':'can','torn cloth':'cloth','metal pinholes':'holes',
 'broken branches':'branch','stripped bark':'bark','footprints':'foot','drag marks':'drag',
 'worn stairs':'stair','raised welds':'weld','gullies':'gully','anthills':'mound','burrows':'burrow',
 'hummocks and hollows':'mounds','embedded stones':'stones','bent grilles':'fence',
 'splintered rails':'board','bent levers':'bolt','loose springs':'spring',
 'twisted beams':'board','torn ropes':'wire'
});
export const objectCatalog=recipes;
export function generateObjectDetail(name,{x=0,z=0,size=1,seed=1,wear=.5}={}){
 const kind=recipes[name.toLowerCase()];if(!kind)throw Error('Unsupported object detail: '+name);
 const h=(i,j=0)=>fieldHash(seed,i,j),p=(dx,dz)=>[x+dx*size,z+dz*size],out=[];
 const line=(points,width=.015,material='dark')=>out.push({shape:'ribbon',points,width:size*width,material});
 const patch=(cx,cz,rx,rz,material,depth=0)=>out.push({shape:'polygon',points:brokenPatch({x:x+cx*size,z:z+cz*size,rx:rx*size,rz:rz*size,seed:seed+out.length,count:11,wear:.2+.3*wear}),material,depth});
 const disk=(cx,cz,r,material)=>out.push({shape:'disc',center:p(cx,cz),radius:r*size,material});
 if(kind==='nail'||kind==='bolt'){
  const end=p(.15+(h(1)-.5)*wear*.2,.5),mid=p(.07,.20),start=p(0,0);
  line(kind==='bolt'?[start,mid,end]:[start,p(.035,.22)],.026,'rusted-metal');disk(0,0,.055,'dark-metal');
 }else if(kind==='wire'||kind==='spring'){
  const pts=[];for(let i=0;i<=12;i++){const t=i/12,sag=kind==='wire'?Math.sin(Math.PI*t)*(.14+.18*wear):Math.sin(t*Math.PI*8)*.065;
   pts.push(p(t-.5,sag+(h(i,3)-.5)*.018));}line(pts,kind==='spring'?.025:.013,'oxidized-metal');
 }else if(kind==='board'||kind==='cloth'||kind==='paper'||kind==='can'){
  const material=kind==='board'?'splintered-wood':kind==='cloth'?'frayed-fabric':kind==='can'?'dented-metal':'dirty-paper';
  patch(0,0,.5,kind==='cloth'?.32:.19,material);
  for(let i=0;i<3;i++){const k=(h(i,7)-.5)*.7;line([p(k,-.12),p(k+.11,.08),p(k+.18,.2)],.008,material);}
 }else if(kind==='web'){
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;line([p(0,0),p(Math.cos(a)*.46,Math.sin(a)*.46)],.003,'web');}
  for(const r of [.13,.25,.36]){const ring=[];for(let i=0;i<=14;i++){const a=i*Math.PI/7;ring.push(p(Math.cos(a)*r,Math.sin(a)*r));}line(ring,.003,'web');}
 }else if(kind==='glass'||kind==='stones'){
  for(let i=0;i<7;i++){const a=h(i,1)*Math.PI*2,rad=.1+.38*h(i,2),cx=Math.cos(a)*rad,cz=Math.sin(a)*rad;
   patch(cx,cz,.025+.09*h(i,3),.022+.075*h(i,4),kind==='glass'?'shard':'stone',-.01);}
 }else if(kind==='depression'||kind==='gully'||kind==='burrow'||kind==='mound'||kind==='mounds'){
  const count=kind==='mounds'?4:1;for(let i=0;i<count;i++)patch((h(i,1)-.5)*.65,(h(i,2)-.5)*.65,
    kind==='gully'?.42:.22,kind==='gully'?.09:.19,kind==='mound'||kind==='mounds'?'raised-soil':'recessed-soil',
    kind==='mound'||kind==='mounds'?.06:-.07);
  if(kind==='burrow')disk(0,0,.09,'dark-void');
 }else if(kind==='sign')out.push({shape:'transform',rotation:(h(1)-.5)*wear*.25,offset:p((h(2)-.5)*.08,0),material:'aged-sign'});
 else if(kind==='fence'){
  for(let i=0;i<5;i++){const t=i/4;line([p(t-.5,-.35),p(t-.5+.04*Math.sin(t*4),.38-(i%2)*wear*.15)],.015,'rusted-metal');}
  for(let j=-2;j<=2;j++){const q=[];for(let i=0;i<=8;i++){const t=i/8;q.push(p(t-.5,j*.12-.12-Math.sin(Math.PI*t)*wear*.12));}line(q,.009,'rusted-metal');}
 }else if(kind==='holes'){for(let i=0;i<8;i++)disk((h(i,3)-.5)*.8,(h(i,4)-.5)*.8,.006+.017*h(i,5),'dark-void');}
 else if(kind==='branch'||kind==='bark'){
  line([p(-.4,-.12),p(-.12,-.02),p(.2,.07),p(.46,.2)],kind==='branch'?.04:.022,'wood');
  for(let i=0;i<3;i++)line([p(-.22+i*.2,0),p(-.1+i*.2,.19+h(i)*.10)],.008,'wood');
 }else if(kind==='foot'){
  patch(-.06,-.19,.18,.23,'compressed-soil',-.015);patch(.04,.22,.16,.11,'compressed-soil',-.012);
 }else if(kind==='drag'||kind==='weld'){
  const pts=[];for(let i=0;i<9;i++)pts.push(p(-.46+i*.115,(h(i,9)-.5)*.05));line(pts,kind==='weld'?.028:.018,kind==='weld'?'weld-bead':'scuff');
 }else if(kind==='stair'){for(let i=0;i<4;i++)patch((i-1.5)*.21,.12,.07,.025,'worn-stone',-.006);}
 return out;
}
