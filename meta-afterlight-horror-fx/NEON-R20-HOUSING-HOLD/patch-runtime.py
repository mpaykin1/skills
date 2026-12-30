from pathlib import Path
import argparse
import json,hashlib
args=argparse.ArgumentParser();args.add_argument('--runtime',required=True);args.add_argument('--pieces',required=True);args.add_argument('--plans',required=True);args.add_argument('--out',required=True);args.add_argument('--spec-out',required=True);qa=args.parse_args();orig=Path(qa.runtime).read_text()
def ch(s,a,b):
 assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
pieces=json.load(open(qa.pieces))
plans=json.load(open(qa.plans))
spec=[]
for p in plans:
 pp=[x for x in pieces if x['id']==p['id']]
 if not pp:continue
 # Exact local coordinates (integer 10um chart grid), mount derived using original frame.
 spec.append({k:p[k] for k in ['id','district','word','hit','zoneNormal','standoff','extent','vertical','count','mode']}|{'parts':[[[[round(a*100000),round(b*100000),round(c*100000)] for a,b,c in x['localV']],x['F'],x['recipe']]for x in pp]})
# Use exact established sign fragment shader and existing weather uniforms, without modifying original sign draw.
s0=orig.index('function makeNeonCity(');s1=orig.index('\nvar VegSrc=',s0);f=orig[s0:s1]
a=f.index(' const p=program(');shaderEnd=f.index(' const vao=',a);shader=f[a:shaderEnd]
# Preserve same marker but distinct QA state only for new material.
prefix='''let housingEnabled=true,housingReflect=true,housingDebug=0;
function makeHousing(plans){
 const V=[],C=[],K=[],M=[],indices=[],zoneGroups=[],zoneParts=[],stats=[]; const indexed=true,zone=true; const cache=new Map();
 const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,k)=>a.map(v=>v*k);
 function vertex(p,c,k){const key=[...p,...c,...k].join(",");if(cache.has(key))return cache.get(key);let id=V.length/3;V.push(...p);C.push(...c);K.push(...k);M.push(...weatherMask(p[0],p[1],p[2],.25,k[1]*2.37));cache.set(key,id);return id;}
 for(const plan of plans){
  const start=V.length/3,first=indices.length,n=plan.zoneNormal,r=unit(cross([0,1,0],n)),o=add(plan.hit.position,mul(n,plan.standoff)),tilt=plan.mode===3?-.13:plan.mode===7?.10:0;
  let cp=Math.cos(tilt),sp=Math.sin(tilt);
  function local(q){let [x,y,z]=q.map(v=>v/100000); return add(o,add(mul(r,x*cp-y*sp),add([0,x*sp+y*cp,0],mul(n,z))))}
  for(let j=0;j<plan.parts.length;j++){
   const [lv,faces,recipe]=plan.parts[j],N=lv.length/2,v=lv.map(local);
   // Old sign material is dark steel. New fractured patinated enamel and oxidized edge are distinct but non-emissive.
   const palette=[[.26,.31,.30],[.31,.23,.18],[.23,.29,.35],[.34,.30,.24],[.24,.32,.28]];
   const base=palette[recipe].map((c,i)=>c*(.85+.18*((j*7+plan.id*3)%11)/10));
   for(const q of faces){
    const front=q.every(i=>i>=N),back=q.every(i=>i<N),color=front?base:back?base.map(v=>v*.57):[.39,.25,.15].map(v=>v*(.78+.18*((j+plan.id)%4)));
    indices.push(...q.map(i=>vertex(v[i],color,[0,plan.id,0])));
   }
  }
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let k=start*3;k<V.length;k+=3)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],V[k+j]);hi[j]=Math.max(hi[j],V[k+j]);}
  cache.clear();let cnt=indices.length-first;zoneParts.push({id:plan.id,word:plan.word+' • casing',source:plan.hit.instance,lo,hi,first,count:cnt});stats.push({id:plan.id,pieces:plan.parts.length,triangles:cnt/3});
  let g=zoneGroups.at(-1);if(!g||g.district!==plan.district){g={district:plan.district,lo:lo.slice(),hi:hi.slice(),first,count:0};zoneGroups.push(g);}
  g.count+=cnt;for(let j=0;j<3;j++){g.lo[j]=Math.min(g.lo[j],lo[j]);g.hi[j]=Math.max(g.hi[j],hi[j]);}
 }
 const lights=[],sparkEnds=[];
'''
tail=f[shaderEnd:].replace('if(!zone||!zoneEnabled)return null','if(!housingEnabled||!zoneEnabled||!neonEnabled)return null').replace('zone?zoneDebug:0','housingDebug').replace('zoneSign:q.id,source:','zoneSign:q.id,housing:true,source:')
helper=prefix+shader+tail
q=ch(orig,'\nvar VegSrc=', '\n'+helper+'\nvar VegSrc=')
q=ch(q,'const sparkSystem=', 'const housing=makeHousing('+json.dumps(spec,separators=(',',':'))+');const sparkSystem=')
q=ch(q,'let vg=vegetation.draw(c,time,refPass,intersectsFrustum);','if(housingEnabled&&neonEnabled&&zoneEnabled&&(!refPass||zoneReflect&&housingReflect)){window.__housingDraw=window.__housingDraw||{};window.__housingDraw[refPass?"reflection":"main"]=housing.draw(c,time,refPass,intersectsFrustum);}let vg=vegetation.draw(c,time,refPass,intersectsFrustum);')
q=ch(q,'h=hz||hp||hr||hf||h0;if(!h)return false;', 'hh=housing.zonePick(o,d,(hz||hp||hr||hf||h0)?(hz||hp||hr||hf||h0).distance:400),h=hh||hz||hp||hr||hf||h0;if(!h)return false;')
q=ch(q,'window.__cityQA={setNeonGI:', 'window.__cityQA={setHousing:v=>housingEnabled=!!v,setHousingReflection:v=>housingReflect=!!v,setHousingDebug:v=>housingDebug=v,housingInfo:()=>({stats:housing.stats,triangles:housing.triangles,gpuBytes:housing.gpuBytes}),housingPick:(o,d)=>housing.zonePick(o,unit(d),400),setNeonGI:')
Path(qa.out).write_text(q)
Path(qa.spec_out).write_text(json.dumps(spec,separators=(',',':')))
print('runtime delta',len(q)-len(orig),'private spec',sum(len(p['parts'])for p in spec))
