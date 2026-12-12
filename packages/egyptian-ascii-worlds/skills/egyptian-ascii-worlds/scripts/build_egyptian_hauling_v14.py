from pathlib import Path
import sys
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path('Sand_Throne_Engraving_v13.html')
out=Path(sys.argv[2]) if len(sys.argv)>2 else base.with_name('Sand_Throne_Engraving_v14.html')
prefix,s=base.read_text(encoding='utf8').split('</script><script>',1)
s=s.rsplit('</script>',1)[0]
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:120],s.count(a))
 s=s.replace(a,b,1)
# Preserve the 16 existing workers and ramp. Give alternate workers a two-hand load.
rep('a.egyptPhase=i*TAU/16;','a.egyptPhase=i*TAU/16;a.egyptLoad=i%2===0;')
# A carrying pose solves both arms to hand sockets on a stone, using original bone lengths.
rep("pts[k+'upper']=[sh,el];pts[k+'fore']=[el,hand];pts[k+'hand']=[hand,plus(hand,times(norm(sub(hand,el)),.12))]", """if(a.egyptLoad){let c=[0,-.40,chest[2]-.24];hand=[s*.205,c[1],c[2]];let wrist=plus(hand,[0,.035,-.085]);let L1=Math.hypot(...sub(...humanRest[k+'upper'])),L2=Math.hypot(...sub(...humanRest[k+'fore']));el=solveAnimal(sh,wrist,L1,L2,[s*.75,0,-1]);hand=wrist;a.loadCenter=c;}pts[k+'upper']=[sh,el];pts[k+'fore']=[el,hand];pts[k+'hand']=[hand,a.egyptLoad?plus(hand,[0,-.046,.1108]):plus(hand,times(norm(sub(hand,el)),.12))]""")
# Existing original human skins are unchanged. One shared stone geometry for the eight loads.
rep('function addEgyptCrowds(){','''let egyptLoadBatch=null;
function initEgyptLoads(){let b=builder();b.box(0,0,0,.41,.24,.27);egyptLoadBatch=b.batch([.64,.43,.226]);egyptLoadBatch.assetId=8;egyptLoadBatch.materialName="Limestone";}
function egyptLoadMatrix(a){let c=toGL(a.loadCenter);return mul(a.M,host(c[0],c[1],c[2],1,0))}
function addEgyptCrowds(){initEgyptLoads();''')
# Retain all existing families/actors, loads are attached props, not additional character actors.
rep('gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);uniforms(dustP', '''draw(egyptLoadBatch,actors.filter(a=>a.egyptLoad&&a.visible&&a.loadCenter).map(egyptLoadMatrix));gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);uniforms(dustP''')
# Actual rendered skin matrices compared against world-space sockets. Palm centre (hand midpoint).
rep('a.humanBones=bones;if(a.egyptCrowd)', '''a.humanBones=bones;if(a.egyptLoad){let M=egyptLoadMatrix(a),err=0,gap=0;for(let [side,k] of [[-1,'L'],[1,'R']]){let get=(n,p)=>point(a.M,...point(bones.subarray(humanBones.indexOf(n)*16,humanBones.indexOf(n)*16+16),...toGL(p)));let w0=humanRest[k+'hand'][0],w1=humanRest[k+'hand'][1],p=get(k+'hand',times(plus(w0,w1),.5)),q=point(M,side*.205,-.0296,-.012);err=Math.max(err,Math.hypot(...sub(p,q)));gap=Math.max(gap,Math.hypot(...sub(get(k+'upper',humanRest[k+'upper'][1]),get(k+'fore',humanRest[k+'fore'][0]))),Math.hypot(...sub(get(k+'fore',humanRest[k+'fore'][1]),get(k+'hand',w0))));}a.loadContact={err,gap};}if(a.egyptCrowd)''')
# Avoid collision at the tight top of the oval: arc-length parameterization and fixed spacing.
start=s.index('function egyptRoute(a){')
end=s.index('let egyptLoadBatch=',start)
old=s[start:end]
new="""let egyptArc=null;
function egyptRoute(a){
 let r=egyptRampSpec,rx=(r.maxX-r.minX)*.29,ry=(r.maxY-r.minY)*.38,cx=(r.minX+r.maxX)/2,cy=(r.minY+r.maxY)/2;
 let sample=t=>[cx+rx*Math.cos(t),cy+ry*Math.sin(t)];
 if(!egyptArc){let arr=[0],p=sample(0);for(let i=1;i<=256;i++){let q=sample(i*TAU/256);arr.push(arr[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1])*egyptRamp.s);p=q}egyptArc=arr;}
 let total=egyptArc[256],distance=(time*.52+a.egyptPhase/TAU*total)%total,i=0,j=256;while(j-i>1){let m=(i+j)>>1;if(egyptArc[m]<=distance)i=m;else j=m;}let th=(i+(distance-egyptArc[i])/(egyptArc[i+1]-egyptArc[i]))*TAU/256,[x,y]=sample(th),[xx,yy]=sample(th+.01);
 let p=rampWorld(x,y,rampHeight(y)),v=rampWorld(xx,yy,rampHeight(yy));
 // Existing human models face +Z in local WebGL coordinates.
 let yaw=Math.atan2(v[0]-p[0],v[2]-p[2]);
 a.rampSupport=p[1];return {x:p[0],z:p[2],y:p[1]-.015*a.s,yaw};
}
"""
assert 'function egyptRoute' in old
s=s[:start]+new+s[end:]
rep('scale:a.s,contact:a.rampContact','scale:a.s,contact:a.rampContact,load:a.loadContact')
# Show actual carrying population, no fake simulated economy.
rep("el.textContent=pyramidCount+' / '+voxelCells.length;","el.textContent=pyramidCount+' / '+voxelCells.length;document.getElementById('egyptWorkers').textContent=actors.filter(a=>a.egyptCrowd).length+' workers · '+actors.filter(a=>a.egyptLoad).length+' carrying';")
rep0='<div id="egyptFill"></div></div></div>'
assert prefix.count(rep0)==1
prefix=prefix.replace(rep0,'<div id="egyptFill"></div></div><div id="egyptWorkers" style="margin-top:5px"></div></div>')
out.write_text(prefix+'</script><script>'+s+'</script></html>',encoding='utf8')
print('BUILT',out.name,out.stat().st_size)
