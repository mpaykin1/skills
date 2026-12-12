from pathlib import Path
import sys,json,gzip,base64,struct,hashlib
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path('Sand_Throne_Engraving_v12.html')
out=Path(sys.argv[2]) if len(sys.argv)>2 else base.with_name('Sand_Throne_Engraving_v13.html')
html=base.read_text(encoding='utf8')
prefix,s=html.split('</script><script>',1);s=s.rsplit('</script>',1)[0]
marker='<script type="application/json" id="data">'
payload=prefix.split(marker,1)[1]
raw=gzip.decompress(base64.b64decode(json.loads(payload)))
meta=json.loads(raw[4:4+struct.unpack_from('<I',raw)[0]])
# The actual wedge from the protected Blender recipe is the only source of the support plane.
verts=meta['atlasRecipes']['13'][0][1]
assert len(verts)==8
lo,hi=verts[4],verts[6]
assert lo[1]<hi[1] and lo[2]<hi[2]
ramp={'minX':lo[0],'maxX':hi[0],'minY':lo[1],'maxY':hi[1],'low':lo[2],'high':hi[2]}
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:120],s.count(a))
 s=s.replace(a,b,1)
# Open the construction axis, keep all existing actors and the throne/figure transform pair.
rep('addAsset(3,-5.6,10-i*4,1.35);addAsset(3,5.6,10-i*4,1.35)','addAsset(3,-13.5,10-i*4,1.35);addAsset(3,-17.5,10-i*4,1.35)')
rep('addAsset(4,8.5,3,1.55)','addAsset(4,19,-11,1.55)')
rep('addAsset(11,12,1,1.75)','addAsset(11,22,-17,1.75)')
rep('addAsset(13,0,-2,1.25,PI)','egyptRamp=addAsset(13,6,0,1.25,0)')
rep('E=portrait?[22,10,34]:[9,5.2,20];target=portrait?[0,4,0]:[-9,3.7,-3]','E=portrait?[19,9,31]:[12.7,4.3,21.2];target=portrait?[0,4,0]:[-8.5,4.5,0]')
rep('rw<rh?.82:1.65','rw<rh?.82:2.35')
# Real surface-following loop: its geometry, support function and actors share the same transform.
crowd="""const egyptRampSpec=__RAMP__;let egyptRamp=null;
function rampHeight(y){let r=egyptRampSpec;return mix(r.low,r.high,(y-r.minY)/(r.maxY-r.minY))}
function rampWorld(x,y,h){return point(egyptRamp.M,x,h,-y)}
function rampLocalZ(x,z){let m=egyptRamp.M,dx=x-m[12],dz=z-m[14];return -(dx*m[8]+dz*m[10])/(egyptRamp.s*egyptRamp.s)}
function egyptRoute(a){
 let r=egyptRampSpec,rx=(r.maxX-r.minX)*.29,ry=(r.maxY-r.minY)*.38,cx=(r.minX+r.maxX)/2,cy=(r.minY+r.maxY)/2;
 let th=time*.16+a.egyptPhase,x=cx+rx*Math.cos(th),y=cy+ry*Math.sin(th),dx=-rx*Math.sin(th),dy=ry*Math.cos(th);
 let p=rampWorld(x,y,rampHeight(y)),v=rampWorld(x+dx*.01,y+dy*.01,rampHeight(y));
 let yaw=Math.atan2(v[0]-p[0],v[2]-p[2]);
 a.rampSupport=p[1];return {x:p[0],z:p[2],y:p[1]-.015*a.s,yaw};
}
function addEgyptCrowds(){if(!egyptRamp)throw Error('Ramp support missing');for(let i=0;i<16;i++){let a=walk(22,egyptRamp.x,egyptRamp.z,0,0,.83,.16,i*TAU/16);a.egyptCrowd=true;a.egyptPhase=i*TAU/16;}}
function egyptFootSlope(a,p){if(!a.egyptCrowd)return 0;let q=point(a.M,p[0],0,-p[1]),l=rampLocalZ(q[0],q[2]);let r=egyptRampSpec;return (rampHeight(l)*egyptRamp.s+egyptRamp.y-a.rampSupport)/a.s}
""".replace('__RAMP__',json.dumps(ramp,separators=(',',':')))
a=s.index('function addEgyptCrowds(){');b=s.index('function materialType(b)',a)
s=s[:a]+crowd+s[b:]
rep("if(a.walk){let p=time*a.walk.speed+a.walk.phase;","if(a.egyptCrowd){let q=egyptRoute(a);x=q.x;z=q.z;y=q.y;yaw=q.yaw}else if(a.walk){let p=time*a.walk.speed+a.walk.phase;")
rep("let knee;if(sit){","if(a.egyptCrowd)ank[2]+=egyptFootSlope(a,ank);let knee;if(sit){")
rep("pts[k+'foot']=[ank,plus(ank,[0,-.16,-.015])];","let toe=plus(ank,[0,-.16,-.015]);if(a.egyptCrowd)toe[2]+=egyptFootSlope(a,toe)-egyptFootSlope(a,ank);pts[k+'foot']=[ank,toe];")
# Keep all material geometry; draw carved Egyptian symbols as local-space incision masks.
needle='coverage=max(coverage,rim*.78);'
assert s.count(needle)==1
s=s.replace(needle,needle+""" if(mat==2&&(assetId==3||assetId==4||assetId==11)){float ang=atan(p.z,p.x);vec2 e=vec2(fract(ang*1.27323954+.5)-.5,fract(p.y*.73+.08)-.5);float loop=abs(length((e-vec2(0.,.16))*vec2(3.5,4.5))-.34);float stem=max(abs(e.x)-.028,abs(e.y+.095)-.175);float bar=max(abs(e.x)-.16,abs(e.y-.015)-.026);float inc=1.-smoothstep(.024,.044,loop);inc=max(inc,1.-smoothstep(0.,.016,min(stem,bar)));float border=1.-smoothstep(.013,.033,abs(abs(e.y)-.44));float fader=1.-smoothstep(.18,.7,max(length(dFdx(e)),length(dFdy(e))));coverage=mix(coverage,coverage*.24,inc*.83*fader);coverage=max(coverage,border*.52*fader);}""",1)
# HUD uses actual masonry state, not invented economic statistics.
rep('stoneStep();draws=0;','stoneStep();updateEgyptUI();draws=0;')
rep('function tableauCamera(){','''let lastEgyptUI=-1;
function updateEgyptUI(){if(lastEgyptUI===pyramidCount)return;lastEgyptUI=pyramidCount;let el=document.getElementById('egyptProgress');el.textContent=pyramidCount+' / '+voxelCells.length;document.getElementById('egyptFill').style.width=(100*pyramidCount/voxelCells.length)+'%';}
function tableauCamera(){''')
rep('window.__sandStats={engraving,','window.__sandStats={engraving,rampSupport:actors.filter(a=>a.egyptCrowd).map(a=>({position:[a.M[12],a.M[13],a.M[14]],support:a.rampSupport,scale:a.s})),')
# Independently inspect endpoints from the actual rendered skin matrices; never call it a mesh collision test.
rep("a.humanBones=bones;if(sit)","a.humanBones=bones;if(a.egyptCrowd){let wp=(n,p)=>point(a.M,...point(bones.subarray(humanBones.indexOf(n)*16,humanBones.indexOf(n)*16+16),...toGL(p)));let gap=0,err=0,stance=0;for(let [side,k] of [[-1,'L'],[1,'R']]){let T=wp(k+'thigh',humanRest[k+'thigh'][1]),K=wp(k+'shin',humanRest[k+'shin'][0]),S=wp(k+'shin',humanRest[k+'shin'][1]),A=wp(k+'foot',humanRest[k+'foot'][0]);gap=Math.max(gap,Math.hypot(...sub(T,K)),Math.hypot(...sub(S,A)));let ph=((t+(side<0?0:.5))%1+1)%1;if(ph<.5){stance++;err=Math.max(err,Math.abs(A[1]-rampHeight(rampLocalZ(A[0],A[2]))*egyptRamp.s-egyptRamp.y-.085*a.s));}}a.rampContact={gap,err,stance};}if(sit)")
rep("scale:a.s})),","scale:a.s,contact:a.rampContact})),")
rep("vec3(-.36,.31,-.88)","vec3(-.70,.20,-.69)")
prefix=prefix.replace('</style>','''#egyptHUD{display:none;position:fixed;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));width:min(245px,68vw);padding:8px 11px;border:1px solid #b5804c;background:#100b07d9;color:#edbd85;z-index:2;font:11px/1.4 monospace;pointer-events:none}.engraving #egyptHUD{display:block}#egyptHUD .head{letter-spacing:.12em;display:flex;justify-content:space-between}#egyptHUD .bar{height:5px;margin-top:6px;border:1px solid #a27043}#egyptFill{height:100%;background:#dca76b;width:100%}</style>''')
prefix=prefix.replace('<canvas id="view"></canvas>','<canvas id="view"></canvas><div id="egyptHUD"><div class="head"><span>PYRAMID</span><span id="egyptProgress"></span></div><div class="bar"><div id="egyptFill"></div></div></div>')
assert prefix.split(marker,1)[1]==payload,'protected packed asset recipes changed'
out.write_text(prefix+'</script><script>'+s+'</script></html>',encoding='utf8')
print('BUILT',out.name,out.stat().st_size,'protected recipes',hashlib.sha256(raw).hexdigest(),flush=True)
