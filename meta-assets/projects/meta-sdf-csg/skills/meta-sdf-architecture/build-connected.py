from pathlib import Path
import json,re,sys,hashlib
if len(sys.argv)!=3: raise SystemExit('usage: python build-connected.py carved-worlds-oss-v150.html CarvedWorlds.html')
p=Path(sys.argv[1]); raw=p.read_bytes(); assert hashlib.sha256(raw).hexdigest()=='450e824aebfabd3eb13e53f196215d3e4f070b788c8795cc46061b1d868c94df', 'wrong input checkpoint'; s=raw.decode('utf-8')
m=re.search(r'new Blob\(\[("/\*.*?")\],\{type:\'text/javascript\'\}\)',s,re.S)
w=json.loads(m[1])
addon='''// Cross-linked recursive architecture. Links are load-bearing SDF volumes, not overlays.
function galleryField(b,x,y,z){
 const X=x-b.x,Z=z-b.z,u=X*b.ux+Z*b.uz,v=-X*b.uz+Z*b.ux,Y=y-b.y;
 const outer=boxR(u,Y,v,b.w,b.h,b.d,.035);
 const r=b.open, a=Math.max(0,Math.min(128,(u/r+1)*64)),i=Math.min(127,Math.floor(a)),t=a-i,tab=AG_PROFILES[b.style%AG_PROFILES.length];
 const arch=b.rise*(tab[i]+(tab[i+1]-tab[i])*t)/b.profileMax;
 const opening=Math.max(Math.abs(u)-r,Y+b.h-.045-arch,Math.abs(v)-b.d-.09,-Y-b.h-.18);
 const deck=boxR(u,Y-b.h+.085,v,b.w+.025,.085,b.d+.035,.025);
 return Math.min(Math.max(outer,-opening),deck);
}
function linkRecursiveBranches(p){
 const nodes=p.recursive.nodes,roots=nodes.map((n,i)=>({n,i})).filter(q=>q.n.parent<0);
 if(p.family==='guardian-statue')return []; // never add structures over the original statue
 const R=rngR(p.seed^0xd8b1c051),base=infiniteField(p),pairs=[];
 for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++){
  const a=roots[i],b=roots[j],dx=b.n.x-a.n.x,dz=b.n.z-a.n.z,L=Math.hypot(dx,dz);
  if(a.n.side!==b.n.side||L<.95||L>3.05||Math.abs(dz)>.70||Math.abs(dx)<.85)continue;
  pairs.push({a,b,dx,dz,L,score:L+R()*.35});
 }
 pairs.sort((a,b)=>a.score-b.score);const links=[];
 for(const q of pairs){
  if(links.length>=2)break;
  const {a,b,dx,dz,L}=q;if(links.some(l=>l.a===a.i||l.b===a.i||l.a===b.i||l.b===b.i))continue;
  const h=.26+R()*.07,style=(p.seed+Math.floor(R()*12))%12,profileMax=Math.max(...AG_PROFILES[style]);
  const g={a:a.i,b:b.i,x:(a.n.x+b.n.x)/2,z:(a.n.z+b.n.z)/2,y:Math.min(a.n.y+a.n.h,b.n.y+b.n.h)-.18,ux:dx/L,uz:dz/L,w:L/2+.14,h,d:.19+R()*.06,open:Math.max(.20,L/2-.23),rise:h*1.23,style,profileMax};
  if(!Number.isFinite(profileMax)||profileMax<=0||Math.abs(g.x)+Math.abs(g.ux)*g.w+Math.abs(g.uz)*g.d+.08>3.85||Math.abs(g.z)+Math.abs(g.uz)*g.w+Math.abs(g.ux)*g.d+.08>2.16||g.y-g.h<.11)continue;
  const field=(x,y,z)=>galleryField(g,x,y,z);
  if(!overlapsR((x,y,z)=>nodeR(a.n,x,y,z),field,a.n)||!overlapsR((x,y,z)=>nodeR(b.n,x,y,z),field,b.n))continue;
  // At least one section must be exposed outside the base and existing branches.
  let exposed=0;
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
   const u=(i/6-.5)*L*.66,v=(j-1)*g.d*.65,x=g.x+u*g.ux-v*g.uz,z=g.z+u*g.uz+v*g.ux,y=g.y+g.h*.60;
   if(field(x,y,z)<-.035&&base(x,y,z)>.035&&nodes.every(n=>nodeR(n,x,y,z)>.035))exposed++;
  }
  if(exposed<3)continue;links.push(g);
 }
 return links;
}
'''
w=w.replace('function recursivePlan(family,seed)',addon+'\nfunction recursivePlan(family,seed)',1)
w=w.replace('plan.recursive={version:1,maxDepth,nodes,links};return plan}',"plan.recursive={version:2,maxDepth,nodes,links};plan.recursive.crossLinks=linkRecursiveBranches(plan);if(family!=='guardian-statue'&&!plan.recursive.crossLinks.length)throw Error('no supported exposed gallery');return plan}",1)
w=w.replace('function recursiveField(p){let base=infiniteField(p),nodes=p.recursive?.nodes||[];','function recursiveField(p){let base=infiniteField(p),nodes=p.recursive?.nodes||[],galleries=p.recursive?.crossLinks||[];',1)
w=w.replace('d=Math.min(d,nodeR(o,x,y,z))}return d}}','d=Math.min(d,nodeR(o,x,y,z))}for(let g of galleries){if(Math.abs(y-g.y)>g.h+.11||Math.abs(x-g.x)>g.w+g.d+.12||Math.abs(z-g.z)>g.w+g.d+.12)continue;d=Math.min(d,galleryField(g,x,y,z))}return d}}',1)
w=w.replace(".join(',')}\nfunction recursiveGraphDistance", ".join(',')+'|g:'+ (p.recursive.crossLinks||[]).map(g=>[g.a,g.b,g.style,Math.round(g.w*10)].join(':')).join(',')}\nfunction recursiveGraphDistance",1)
# include actual cross-links in the graph metric (no impact on statue identity)
w=w.replace("let keys=p=>new Set(p.recursive.nodes.map(o=>[o.role,o.depth,Math.round(o.x*2),Math.round(o.z*2),o.parent<0?'root':p.recursive.nodes[o.parent].role].join(':')))","let keys=p=>new Set([...p.recursive.nodes.map(o=>[o.role,o.depth,Math.round(o.x*2),Math.round(o.z*2),o.parent<0?'root':p.recursive.nodes[o.parent].role].join(':')),...(p.recursive.crossLinks||[]).map(g=>['gallery',Math.round(g.x*2),Math.round(g.z*2),Math.round(g.w*2),g.style].join(':'))])",1)
assert 'crossLinks=linkRecursiveBranches' in w and 'for(let g of galleries)' in w
# replace only the worker, leave original PACK, physics, original mesh and shaders intact
out=s[:m.start(1)]+json.dumps(w,ensure_ascii=True)+s[m.end(1):]
out=out.replace('<title>Carved Worlds · Arch Profiles</title>','<title>Carved Worlds · Connected Architecture</title>',1)
Path(sys.argv[2]).write_text(out,encoding='utf-8')
