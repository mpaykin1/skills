from pathlib import Path
import hashlib,json,re
adapter=Path('actor-adapter-W.js').read_text();runtime=Path('actor-runtime-W.js').read_text();motion=Path('handoff/W15-Titan-Exact-Motion.base91.json').read_text();ground=Path('handoff/W15-Titan-World-RoadContact-curves.json').read_text();bounds=Path('actor-bounds-W.json').read_text();schedule=Path('world-schedule-W.json').read_text() if Path('world-schedule-W.json').exists() else '{}'
assert hashlib.sha256(Path('mobile-rollback.html').read_bytes()).hexdigest()=='17dc52327dfaed6f076d4a09b4258bce15f28195fc788c8d765bc36bd53439c7'
assert hashlib.sha256(Path('master-rollback.html').read_bytes()).hexdigest()=='e889812c1921e20fac72613a863f04be190c85c2a5930d500b2d1826e583de20'
sole=json.load(open('native-actors-W-proof.json'))['hero']['soleOffset'] if Path('native-actors-W-proof.json').exists() else .005
for mode in ['mobile','master','raw']:
 s=Path('master-rollback.html'if mode=='master'else'mobile-rollback.html').read_text()
 if Path('static-depth-manifest-V.json').exists():
  s,n=re.subn(r'const VSTATIC_DEPTH=.*?;\n',lambda m:'const VSTATIC_DEPTH='+Path('static-depth-manifest-V.json').read_text()+';\n',s,count=1);assert n==1
 hero=Path('handoff/W15-Archivist-HQ-Exact.base91.json'if mode=='master'else'handoff/W15-Archivist-Mobile-Q90-VisualPass.base91.json').read_text()
 marker='const mod=await DracoDecoderModule(),decoder=new mod.Decoder();';assert s.count(marker)==1;s=s.replace(marker,'const W_RAW_SKIN='+('true'if mode=='raw'else'false')+';\nconst W_MOTION='+motion+';\nconst W_HERO='+hero+';\nconst W_GROUND='+ground+';\nconst W_BOUNDS='+bounds+';\nconst W_SCHEDULE='+schedule+';\n'+adapter+'\n'+runtime+'\n'+marker)
 old="let rec=layouts.find(q=>q.name===item.name+'-high'),par=parentLayout(rec,g.boundingBox),o=new T.Mesh(g,titanMat);o.userData.id=item.name;par.add(o);assets.push({id:item.name,kind:'titan',par,parts:[o],triangles:nf});D.models.push({id:item.name,kind:'titan',triangles:nf});allPick.push(o)"
 new="let rec=layouts.find(q=>q.name===item.name+'-high'),par=parentLayout(rec,g.boundingBox);if(item.name==='rootwood-83')par.position.x-=.35;let actor=W15MakeTitanSkin(T,g,titanMat,W_MOTION[item.name],par,gun),o=actor.mesh;o.userData.id=item.name;let obj={id:item.name,kind:'titan',par,parts:[o],triangles:nf,actor,baseParY:par.position.y};assets.push(obj);WActors.push(obj);D.models.push({id:item.name,kind:'titan',triangles:nf,source:actor.source,rigged:true,clips:Object.keys(actor.clips)});allPick.push(o)"
 assert s.count(old)==1;s=s.replace(old,new)
 marker='for(const a of CFG.titans)nativeDecode(a);mod.destroy(decoder);';assert s.count(marker)==1;s=s.replace(marker,'for(const a of CFG.titans)nativeDecode(a);')
 marker='let lampMat=new T.MeshBasicMaterial';assert s.count(marker)==1;s=s.replace(marker,"const Whero=await W15MakeStaticArchivist(T,mod,decoder,W_HERO,gun,ground,scene,{x:roadx(-2),z:2,soleOffset:"+str(sole)+",materialWrap:applyHaze});WAddHero(Whero);mod.destroy(decoder);\n"+marker)
 marker='const TOUR=CFG.layout.cameras.slice();';assert s.count(marker)==1;s=s.replace(marker,'const TOUR=CFG.layout.cameras.slice();')
 marker="D.tour=TOUR.map((a,i)=>({phase:i*12,cam:a[0],target:a[1],asset:i>=4&&i<4+layouts.length?layouts[i-4].name:null}));";assert s.count(marker)==1
 s=s.replace(marker,"TOUR.unshift([[Whero.par.position.x+1.05,-5.2,ground(Whero.par.position.x,2)+1.55],[Whero.par.position.x,-2,ground(Whero.par.position.x,2)+.90],34]);D.tour=TOUR.map((a,i)=>({phase:i*12,cam:a[0],target:a[1],asset:i===0?'Archivist':i>=5&&i<5+layouts.length?layouts[i-5].name:null}));")
 marker='function draw(t){phase=t;';assert s.count(marker)==1;s=s.replace(marker,'function draw(t){phase=t;WUpdateActors(t);')
 marker='Object.values(materials).concat([titanMat])';assert s.count(marker)==1;s=s.replace(marker,'Object.values(materials).concat([titanMat],Whero.parts.map(m=>m.material))')
 marker="if(asset?.kind==='house')setHouseLOD(asset,false);";assert s.count(marker)==1;s=s.replace(marker,marker+'WInspectionOverride=null;WInspectElapsed=0;')
 marker="let b=new T.Box3().setFromObject(a.par);center=b.getCenter(new T.Vector3());";assert s.count(marker)==1;s=s.replace(marker,"let b=(a.kind==='titan'||a.kind==='hero')?WActorBounds(a):new T.Box3().setFromObject(a.par);center=b.getCenter(new T.Vector3());")
 marker="radius=b.getSize(new T.Vector3()).length()*.69";assert s.count(marker)==1;s=s.replace(marker,"radius=b.getSize(new T.Vector3()).length()*.69;if(a.kind==='hero'||a.kind==='titan'){let fov=T.MathUtils.degToRad(cam.fov),horizontal=2*Math.atan(Math.tan(fov/2)*cam.aspect);radius=b.getSize(new T.Vector3()).length()*.53/Math.sin(Math.min(fov,horizontal)/2);}")
 marker='let lampMat=new T.MeshBasicMaterial';assert s.count(marker)==1;s=s.replace(marker,'let WInspectionLamps=[];'+marker)
 marker='scene.add(core);let l=new T.PointLight';assert s.count(marker)==1;s=s.replace(marker,'scene.add(core);WInspectionLamps.push(pole,core);let l=new T.PointLight')
 marker='function draw(t){phase=t;WUpdateActors(t);';assert s.count(marker)==1;s=s.replace(marker,marker+"for(let l of WInspectionLamps)l.visible=!(inspect&&WActors.some(a=>a.id===inspect.id));")
 marker='inspect={id,phase,center,r:radius,az:.35,el:.25};';assert s.count(marker)==1;s=s.replace(marker,'WInspectElapsed=0;WInspectionOverride=null;'+marker)
 marker="let b=new T.Box3().setFromObject(a.par),mid=";assert s.count(marker)==1;s=s.replace(marker,"let b=(a.kind==='titan'||a.kind==='hero')?WActorBounds(a):new T.Box3().setFromObject(a.par),mid=")
 marker='let touches=new Map(),start,dist=0,drag=false;';assert s.count(marker)==1;s=s.replace(marker,marker+'let WTouchPinch=0;function WTouchDistance(e){let a=e.touches[0],b=e.touches[1];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};canvas.addEventListener("touchstart",e=>{if(inspect&&e.touches.length===2){WTouchPinch=WTouchDistance(e);drag=true;e.preventDefault()}},{passive:false});canvas.addEventListener("touchmove",e=>{if(inspect&&e.touches.length===2){let q=WTouchDistance(e);if(WTouchPinch>0)inspect.r=T.MathUtils.clamp(inspect.r*WTouchPinch/Math.max(1,q),.65,60);WTouchPinch=q;drag=true;e.preventDefault();if(!playing)draw(phase)}},{passive:false});canvas.addEventListener("touchend",e=>{if(e.touches.length<2)WTouchPinch=0},{passive:true});canvas.addEventListener("touchcancel",()=>{WTouchPinch=0},{passive:true});')
 marker='if(inspect&&touches.size===2){let d=distance();';assert s.count(marker)==1;s=s.replace(marker,'if(inspect&&touches.size===2){if(e.pointerType==="touch"&&WTouchPinch>0)return;let d=distance();')
 marker='if(playing||inspect||frame<2)draw(phase)';assert s.count(marker)==1;s=s.replace(marker,'if(playing||frame<2)draw(phase)')
 marker='if(playing&&!inspect)phase+=dt;';assert s.count(marker)==1;s=s.replace(marker,'if(playing&&!inspect)phase+=dt;if(playing&&inspect&&WActors.some(a=>a.id===inspect.id)&&!WInspectionOverride)WInspectElapsed+=dt;')
 if mode=='master':
  # Original HQ base uses base64; actor handoff is base91. Keep old decoder untouched.
  original=Path('mobile-rollback.html').read_text();i=original.index('const alphabet=');j=original.index('function globalScript',i);dec=original[i:j].replace('const alphabet=','const Walphabet=').replace('alphabet.indexOf','Walphabet.indexOf').replace('function from64(','function Wfrom91(').replace('const gun=s=>fflate.gunzipSync(from64(s))','const Wgun=s=>fflate.gunzipSync(Wfrom91(s))')
  assert 'const Wgun=' in dec
  s=s.replace('const W_RAW_SKIN=',dec+'const W_RAW_SKIN=',1).replace('W_MOTION[item.name],par,gun)','W_MOTION[item.name],par,Wgun)',1).replace('W_HERO,gun,ground,scene','W_HERO,Wgun,ground,scene',1)
 name='Violet-Titan-Living-Actors-W'+(''if mode=='master'else'-Mobile'if mode=='mobile'else'-Raw-Reference')+'.html';Path(name).write_text(s);print(name,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
