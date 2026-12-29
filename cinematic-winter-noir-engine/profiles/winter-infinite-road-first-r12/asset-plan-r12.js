// R3 placement recipe. Whole source donor triangles are not cloned; only instance descriptors.
// Source ranges and exact donor anchors are supplied by private catalog.
function createWinterAssetPlanner(base,protos,{reserveSide=null,extraClear=null}={}){
 const pi=Math.PI,boxes=new Map(),MAXPLAN=9;
 const sm=(t)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
 const group=k=>protos.filter(x=>x.kind===k),trees=group('tree'),lamps=group('lamp'),houses=group('house');if(!trees.length||!lamps.length||!houses.length)throw Error('missing actual donor families');for(const p of protos){if(!p.box||!p.support||!p.kind||!p.name||!Array.isArray(p.box.min)||!Array.isArray(p.box.max))throw Error('invalid donor metadata');if(p.kind==='lamp'&&!Array.isArray(p.emitter))throw Error('lamp emitter must be actual donor geometry anchor');if(p.kind==='house'&&!Number.isFinite(p.outerBaseY))throw Error('house exterior support must be measured');}
 function corners(b){return [b.min[0],b.max[0]].flatMap(x=>[b.min[1],b.max[1]].flatMap(y=>[b.min[2],b.max[2]].map(z=>[x,y,z])))}
 function rotated(p,yaw,s){const cs=Math.cos(yaw),sn=Math.sin(yaw),x=p[0]*s[0],z=p[2]*s[2];return [cs*x-sn*z,p[1]*s[1],sn*x+cs*z];}
 function bounds(p,kind='box'){const q=corners(p.proto[kind]).map(v=>rotated(v,p.yaw,p.s)),mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(let a of q)for(let j=0;j<3;j++){mn[j]=Math.min(mn[j],a[j]);mx[j]=Math.max(mx[j],a[j]);}return {min:[p.x+mn[0],p.y+mn[1],p.o-mx[2]],max:[p.x+mx[0],p.y+mx[1],p.o-mn[2]]};}
 function overlaps(a,b,gap=0){return !(a.max[0]+gap<b.min[0]||b.max[0]+gap<a.min[0]||a.max[2]+gap<b.min[2]||b.max[2]+gap<a.min[2]);}
 function clear(c,b,margin=4){if(b.min[0]<base.xs[0]+.1||b.max[0]>base.xs.at(-1)-.1||b.min[2]<.3||b.max[2]>base.LEN-.3)return false;
  for(let o=b.min[2];o<=b.max[2]+1e-8;o+=.20){let rc=base.profile(c,Math.min(o,b.max[2])).center;if(b.min[0]<rc+margin&&b.max[0]>rc-margin)return false;}let e=base.profile(c,b.max[2]).center;return !(b.min[0]<e+margin&&b.max[0]>e-margin);}
 function tryInstance(c,list,p,tag){
  const raw=base.height(c,p.o,p.x);p.y=raw+(p.proto.kind==='house'? -p.proto.outerBaseY*p.s[1]+.001:p.proto.kind==='lamp'?-.008:-.02);
  const a=bounds(p),foot=bounds(p,'support'),inner=p.proto.kind==='tree'?a:foot;
  // Have rendered pad grid include a full ring of actual samples beneath every support.
  const pad={x:p.x,o:p.o,minX:inner.min[0]-.86,maxX:inner.max[0]+.86,minO:inner.min[2]-.86,maxO:inner.max[2]+.86,blend:p.proto.kind==='house'?1.4:.75,target:raw};
  let bb={min:[pad.minX-pad.blend,0,pad.minO-pad.blend],max:[pad.maxX+pad.blend,0,pad.maxO+pad.blend]},solid={min:[Math.min(a.min[0],bb.min[0]),0,Math.min(a.min[2],bb.min[2])],max:[Math.max(a.max[0],bb.max[0]),0,Math.max(a.max[2],bb.max[2])]};
  if(extraClear&&!extraClear(c,solid))return false;
  if(!clear(c,a,3.9)||!clear(c,bb,3.7)||list.some(q=>overlaps(q.solid,solid,.18)))return false;
  p.pad=pad;p.box=a;p.solid=solid;p.id=(-c-1n).toString()+'/'+tag;
  if(p.proto.emitter){const q=rotated(p.proto.emitter,p.yaw,p.s);p.emitter=[p.x+q[0],p.y+q[1],p.o-q[2]];}
  list.push(p);return true;
 }
 function make(c){let q=[],rand=k=>base.hash(c,k),cw=o=>base.profile(c,o).center;
  if(c>0n&&rand(151)<.38){let proto=houses[Math.floor(rand(152)*houses.length)%houses.length],o=13.8+1.1*(rand(153)-.5),side=reserveSide?-reserveSide(c):cw(o)>0?-1:1;
   for(let n=0;n<4;n++){const scale=.66+.14*rand(160+n),x=cw(o)+side*(12.6+.65*n),y=side>0?pi:0;if(tryInstance(c,q,{proto,x,o,yaw:y,s:[scale,scale*(.93+.15*rand(154+n)),scale]},'residential'))break;}}
  for(let k=0;k<2;k++){let o=(k?19.6:7.5)+(rand(200+k)-.5)*2.8,preferred=reserveSide?-reserveSide(c):rand(205+k)>.5?1:-1,proto=lamps[Math.floor(rand(210+k)*lamps.length)%lamps.length];
   for(let n=0;n<4;n++){let side=n%2?-preferred:preferred,off=(reserveSide?8.6:5.8)+.45*Math.floor(n/2)+.2*rand(230+k+n),x=cw(o)+side*off,localArm=proto.emitter[0]>0?1:-1,yaw=side===-localArm?0:pi,s=.85+.24*rand(215+k);
    if(tryInstance(c,q,{proto,x,o,yaw,s:[s,s,s]},'lamp'+k))break;}}
  for(let k=0;k<5;k++){let o=3.75+5.05*k+(rand(300+k)-.5)*1.1,preferred=reserveSide?-reserveSide(c):rand(310+k)>.5?1:-1,proto=trees[Math.floor(rand(325+k)*trees.length)%trees.length],s=.78+.32*rand(340+k);
   for(let n=0;n<5;n++){let side=n%2?-preferred:preferred,x=cw(o)+side*(9.7+1.35*Math.floor(n/2)+.8*rand(370+k+n));
    if(tryInstance(c,q,{proto,x,o,yaw:2*pi*rand(350+k),s:[s,s*(.92+.18*rand(355+k)),s]},'tree'+k))break;}}
  return q;
 }
 function layout(c){c=BigInt(c);if(c<0n)return [];let k=String(c);if(boxes.has(k)){let q=boxes.get(k);boxes.delete(k);boxes.set(k,q);return q;}if(boxes.size>=MAXPLAN)boxes.delete(boxes.keys().next().value);let p=make(c);boxes.set(k,p);return p;}
 function adjust(c,o,x,y){for(let p of layout(c)){let b=p.pad,dx=Math.max(b.minX-x,x-b.maxX,0),dz=Math.max(b.minO-o,o-b.maxO,0),w=1-sm(Math.max(dx,dz)/b.blend);if(w>0)y+=(b.target-y)*w;}return y;}
 return {layout,adjust,boxes,bounds,rotated,clear,overlaps,MAXPLAN};
}
if(typeof module!=='undefined')module.exports={createWinterAssetPlanner};
