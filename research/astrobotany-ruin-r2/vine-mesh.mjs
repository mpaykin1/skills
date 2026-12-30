import { growVines } from './ruin.mjs';
import { leafLook,edge,COLS,SINUS,thin,STEMS } from './climb-family.mjs';
import { add, clamp, cross, dist, dot, len, lerp, mad, mix, mul, norm, perp, smooth, sub, TAU } from './src/core/math.js';
import { Rng } from './src/core/rng.js';
import { sweep,section } from './blood-sweep.mjs';
const fineAt=[1,.5,.08];
const safe=(S,p)=>!S.inside(p);
function safeStems(w,v){let map=new Map(),stems=[],pruned=0,dropped=0;
 for(let s of v.stems){if(s.from&&(!map.has(s.from.stem)||s.from.at>=map.get(s.from.stem).nodes.length)){dropped++;continue}
  let N=[];for(let i=0;i<s.nodes.length;i++){let q=s.nodes[i];if(!safe(w.S,q.p)||(i&& !w.S.clear(N.at(-1).p,q.p))){pruned+=s.nodes.length-i;break}N.push({...q,p:q.p.slice(),n:q.n.slice()})}
  if(N.length<2){dropped++;continue}
  let out={...s,nodes:N,from:s.from?{stem:map.get(s.from.stem),at:s.from.at}:null,met:N.length===s.nodes.length?s.met:null};stems.push(out);map.set(s,out)
 }
 return {stems,pruned,dropped};
}
function pushOutside(S,p,margin=.001){if(!S.canBeInside(p,margin))return p.slice();let q=p.slice();for(let k=0;k<3;k++){let h=S.nearest(q,1.0);if(!h)break;let d=sub(q,h.p),inside=S.inside(q);if(!inside&&h.d>=margin)break;let n=h.d>1e-8?norm(inside?mul(d,-1):d):S.facing(h.t);q=mad(h.p,n,margin)}return q}
function stemMesh(S,s,stems,H,level){
 let slack=Math.max(s.nodes[0].r*.2,H.size*.012)*(level===0?.8:level===1?1.3:5),most=level===0?3:level===1?5:10,ids=thin(s,stems,slack,most),N=s.nodes,keep=[ids[0]];
 for(let i=1;i<ids.length;i++){let a=keep.at(-1),b=ids[i];if(!S.clear(N[a].p,N[b].p)){for(let j=a+1;j<b;j++)keep.push(j)}keep.push(b)}
 keep=keep.filter((i,k)=>!k||dist(N[i].p,N[keep[k-1]].p)>1e-7);if(keep.length<2)return null;
 let K=STEMS[H.stem],o={size:H.size,ph:s.ph};
 let knots=keep.map(i=>{let q=N[i],r=q.r,p=q.p;if(q.held){let h=S.nearest(p);if(h&&h.d<r*.93){let up=norm(sub(p,h.p));if(len(up)<.5)up=q.n;let e=mad(h.p,up,r*.93+.001);if(S.clear(p,e))p=e}}
  return section(p,Math.max(.0004,r*K.section(0,q.s,o)),Math.max(.0004,r*K.section(Math.PI*.5,q.s,o)*K.flat*.68))});
 let d=norm(sub(knots[1].center,knots[0].center)),side=norm(cross(d,N[keep[0]].n));if(len(side)<.5)side=perp(d);
 let g=sweep(knots,side,[9,6,4][level],1),m={positions:g.positions,normals:g.normals,indices:g.indices,uvs:g.uvs,ringSource:keep};
 return m;
}
function sitesOf(v,stems){
 let H=v.H,size=H.size,rng=v.rng.fork('leaves'),look=leafLook(new Rng('meta-source-leaf:'+v.name+':'+v.familySeed),H.leaf),sites=[],total=stems.reduce((s,t)=>s+(t.nodes.at(-1).s-t.nodes[0].s),0),top=Math.max(...stems.flatMap(t=>t.nodes.map(q=>q.p[1]))),every=size*H.every*Math.max(1,total/(size*H.every)/1500);
 const patch=p=>.5+.5*Math.sin(p[0]/size*.55+look.cup*40)*Math.sin(p[1]/size*.47+look.fold*50+p[2]/size*.5);
 for(const s of stems){let next=every*rng.range(.3,1),hand=rng.sign(),N=s.nodes;for(let i=1;i<N.length;i++){const q=N[i];next-=q.s-N[i-1].s;if(next>0)continue;next+=every*rng.range(.75,1.3)*(1.35-.7*patch(q.p))*(s.depth?1:1.25);hand=-hand;
 if(q.s<size*2.2||(s.depth===0&&q.p[1]<top*.12&&rng.chance(.8)))continue;
 const end=N.at(-1).s-q.s,big=rng.range(.7,1.22)*(.42+.58*smooth(0,size*5,end))*(1.08-.09*s.depth),d=norm(sub(N[Math.min(N.length-1,i+1)].p,N[i-1].p));
 for(const k of H.pair?[hand,-hand]:[hand])sites.push({s,q,d,k,big,end,u:rng.next(),v:rng.next(),w:rng.next(),key:(sites.length*.618034)%1});
 }}
 return {sites,look,total};
}
function leafBlade(S,v,e,look,level){
 let H=v.H,fine=fineAt[level],share=fine>=.8?1:fine>=.4?.7:fine>.12?.36:.15;if(e.key>=share)return null;
 let grown=share**-.42,cols=Math.max(4,fine>=.8?COLS[look.kind](look):fine>=.4?Math.round(COLS[look.kind](look)*(/ivy|palm|split/.test(look.kind)?.5:.75)):fine>.12?6:4),rings=fine>=.4?2:1;
 const {s,q,d,k}=e,L=H.size*e.big*grown,n=q.held?q.n:norm(add(mul(perp(d),k),[0,.4,0])),side=norm(cross(d,n)),stalk=L*look.stalk*(.7+.6*e.w);
 let out=norm(add(add(mul(side,k*(.75+.5*e.u)),mul(n,.55+.75*e.v)),add(mul(d,.3),[0,.15,0]))),J=mad(q.p,out,stalk+q.r);
 const face=norm(add(add(mul(n,H.face),[0,.62,0]),add(mul(side,k*.28+(e.u-.5)*.8),mul(d,(e.w-.5)*.5)))),lie=add(add(mul(side,k*look.turn),[0,-.75+e.v*.35,0]),mul(d,H.leaf==='tongue'?1.1:.35));let T=sub(lie,mul(face,dot(lie,face)));T=len(T)>.05?norm(T):norm(cross(face,side));
 let seat=S.ray(q.p,out,stalk+q.r+L*.1);if(seat)J=mad(q.p,out,seat.d*.6);let bump=S.ray(J,T,L*1.02);if(bump)T=norm(add(T,mul(bump.n,Math.max(.35,-dot(T,bump.n))*(1.5-bump.d/L))));
 let N=norm(sub(face,mul(T,dot(face,T)))),X=cross(T,N),P=[],A=[],I=[],C=[],motion=[],ph=s.ph+e.u*.3;
 const put=(a,vv,R,vein)=>{let x=Math.sin(a)*R*vv*look.wide,h=Math.cos(a)*R*vv,b=Math.abs(x),z=look.cup*x*x*1.6+look.fold*b*.5-look.droop*h*Math.abs(h)*.5+(look.kind==='heart'||look.kind==='oval'?.03*Math.sin(a*5)*vv:0),nx=-(3.2*look.cup*x+.5*look.fold*Math.sign(x)),ny=look.droop*Math.abs(h),l=Math.hypot(nx,ny,1);
 let p=[0,1,2].map(i=>J[i]+(X[i]*x+T[i]*h+N[i]*z)*L);P.push(pushOutside(S,p,.012));A.push([0,1,2].map(i=>(X[i]*nx+T[i]*ny+N[i])/l));C.push([vv,vein]);motion.push([N[0],N[1],N[2],L*.045*vv,ph]);return P.length-1};
 let mid=put(0,0,1,1),ring=[];
 for(let i=0;i<=cols;i++){let u=i/cols*2-1;if(look.kind==='tongue'||look.kind==='oval')u=Math.sign(u)*Math.abs(u)**(look.kind==='tongue'?2.2:1.4);let a=u*(look.kind==='ivy'||look.kind==='palm'?SINUS:Math.PI),[R,vein]=edge(look,a);ring.push(rings>1?[put(a,.55,R,vein),put(a,1,R,vein)]:[put(a,1,R,vein)])}
 for(let i=0;i<cols;i++){let a=ring[i],b=ring[i+1];I.push(mid,b[0],a[0]);if(rings>1)I.push(a[0],b[0],b[1],a[0],b[1],a[1])}
 return {positions:P,normals:A,indices:I,color:C,motion,base:q.p,seat:P[mid],id:e.key}
}
const bary=[[1/3,1/3,1/3],[.5,.5,0],[.5,0,.5],[0,.5,.5]];
function meshContacts(S,m,moving=false){
 let samples=0,wrong=0;for(let j=0;j<m.indices.length;j+=3){let ids=m.indices.slice(j,j+3);for(let t of (moving?[0,.25,.5,.75,1]:[0]))for(let w of [[1,0,0],[0,1,0],[0,0,1],...bary]){let p=[0,0,0];for(let k=0;k<3;k++){let id=ids[k],a=m.positions[id],z=m.motion?.[id],move=z?(.5+.5*Math.sin(t*TAU+z[4]*TAU))*z[3]:0;for(let j=0;j<3;j++)p[j]+=(a[j]+(z?z[j]*move:0))*w[k]}samples++;if(S.inside(p))wrong++}}return {samples,wrong}}
function repair(S,m,margin,moving){
 const before=meshContacts(S,m,moving);let shifted=0;
 if(before.wrong)for(let round=0;round<4;round++){
  let needs=new Map();
  for(let j=0;j<m.indices.length;j+=3){let ids=m.indices.slice(j,j+3);for(let w of bary){let p=[0,0,0];for(let k=0;k<3;k++)for(let a=0;a<3;a++)p[a]+=m.positions[ids[k]][a]*w[k];if(!S.inside(p))continue;let h=S.nearest(p,1);if(!h)continue;let push=mul(norm(sub(h.p,p)),h.d+margin);for(let id of ids){let old=needs.get(id);if(!old||len(push)>len(old))needs.set(id,push)}}}
  for(let i=0;i<m.positions.length;i++)if(S.inside(m.positions[i])){let p=pushOutside(S,m.positions[i],margin),d=sub(p,m.positions[i]);if(len(d)>(len(needs.get(i)||[0,0,0])))needs.set(i,d)}
  if(!needs.size)break;for(let [i,d] of needs){m.positions[i]=add(m.positions[i],d);shifted++}
 }
 let after=meshContacts(S,m,moving);return {before,after,shifted};
}
export function vineBuild(seed=17,level=0){let w=growVines(seed),out=[];for(let v of w.vines){let {stems,pruned,dropped}=safeStems(w,v),site=sitesOf(v,stems),stemMeshes=[],leaves=[],rejectedLeaves=0,rejectedStems=0,stemBefore=0,stemAfter=0,leafBefore=0,leafAfter=0,stemSamples=0,leafSamples=0,shifts=0;
 for(let s of stems){let m=stemMesh(w.S,s,stems,v.H,level);if(!m)continue;let q=repair(w.S,m,.0015,false);stemBefore+=q.before.wrong;if(q.after.wrong){rejectedStems++;continue}stemSamples+=q.after.samples;stemAfter+=q.after.wrong;shifts+=q.shifted;stemMeshes.push(m)}
 for(let e of site.sites){let m=leafBlade(w.S,v,e,site.look,level);if(!m)continue;let q=repair(w.S,m,.012,true);leafBefore+=q.before.wrong;if(q.after.wrong){rejectedLeaves++;continue}leafSamples+=q.after.samples;leafAfter+=q.after.wrong;shifts+=q.shifted;leaves.push(m)}
 out.push({...v,stems,site,stemMeshes,leaves,pruned,dropped,rejectedLeaves,rejectedStems,stemBefore,stemAfter,leafBefore,leafAfter,stemSamples,leafSamples,shifts})}
 return {...w,vines:out};
}
