from pathlib import Path
import re,gzip,json,base64,hashlib
D=Path(__file__).resolve().parent
P=re.compile(r'const input=atob\("([A-Za-z0-9+/=]+)"\)')
h={'Story':'95195993288c521239cb57a1bb0c33898982d438f0d8c6bdb2b3d1c7d7056290','RO':'b97cd070056a0dff335c200321ed90e6397a379c45442b698184e2744effed84'}
# Point to the exact input pair; no network access, no environment-specific input paths.
import argparse
cli=argparse.ArgumentParser(description='Build Consequences 2.10 from the verified local 2.9 pair; never edits inputs.')
cli.add_argument('v29',type=Path,help='directory containing Consequences_Story_v2_9.html and Consequences_RO_v2_9.html')
cli.add_argument('out',type=Path,help='separate output directory')
args=cli.parse_args();src=args.v29.resolve();out=args.out.resolve()
if src==out:raise SystemExit('refusing to write into the input directory')
out.mkdir(parents=True,exist_ok=True)
path={'act':'runtime/late-actions.mjs','ses':'runtime/session.mjs','m':'scene/music-chapter.mjs','inner':'worlds/demos/music.js','s':'scene/sphere-v19-world.mjs','late':'scene/late-planet.mjs','cat':'scene/cathedral-campaign.mjs','chapter':'scene/late-chapter.mjs'}
def rep(s,a,b,count=1):
 assert s.count(a)==count,(a[:150],s.count(a),count)
 return s.replace(a,b)
def load(f):return (D/f).read_text()
def integrate(d,s):
 def r(k,a,b,n=1):d[path[k]]=rep(d[path[k]],a,b,n)
 d['graphics/fields-firefly.mjs']=load('firefly.mjs')
 d['runtime/memory-response.mjs']=load('memory.mjs')
 r('act','export function latePermitted(s,k){',"""export function latePermitted(s,k){
 const branch=k==='warm_memory'||k==='warm_bloom'||k==='shore_memory'||k==='release_memory'||k==='flower_reply'||k==='pond_reply'||k==='complete_chorus'?memoryBranch(s):null;
 if(k==='complete_chorus')return branch==='warm'&&!s.events.some(e=>e.action==='comfort');
 if(['warm_memory','warm_bloom','shore_memory'].includes(k))return !branch;
 if(k==='release_memory'&&branch)return false;
 if(k==='warm_memory_do_not_use')return false;
 if(k==='flower_reply')return branch==='warm'&&!s.conditions?.creature_fright;
 if(k==='pond_reply')return branch==='shore'&&!s.conditions?.creature_fright;
 if(k==='watch_pond')return !s.conditions?.pond_vigil;
 """.replace(" if(k==='warm_memory_do_not_use')return false;\n",''))
 d[path['act']]="import {memoryBranch} from './memory-response.mjs';\n"+d[path['act']]
 r('act','   flower_touch:def',"""   complete_chorus:def('music',[obj('comfort_flower')],'abilities','full_chorus','add','chorus_final',{},'chorus_sounds'),
   warm_memory:def('music',[obj('resonant_memory')],'objects','comfort_flower','add','memory_revoice',{},'lullaby_bloom'),
   warm_bloom:def('music',[obj('resonant_memory'),obj('comfort_flower')],'abilities','flower_lullaby','add','memory_revoice',{},'lullaby_bloom'),
   shore_memory:def('music',[obj('resonant_memory'),obj('pond')],'abilities','shore_duet','add','memory_antiphon',{},'pond_antiphon'),
   flower_reply:{...def('planet',[obj('comfort_flower'),obj('creature')],'conditions','flower_answered','add','flower_reply'),neutral:true},
   pond_reply:{...def('planet',[ability('shore_duet'),obj('pond'),obj('creature')],'conditions','shore_answered','add','pond_reply'),neutral:true},
   watch_pond:{...def('planet',[obj('pond_reed'),ability('light')],'conditions','pond_vigil','add','reed_nightfall'),neutral:true},
   leave_vigil:{...def('planet',[{collection:'conditions',id:'pond_vigil'}],'conditions','pond_vigil','remove','reed_daybreak'),neutral:true},
   flower_touch:def""")
 r('ses',"'consequences.session.v4.'+mode","'consequences.session.v5.'+mode")
 r('ses',"oldKeys=['consequences.session.v3.'","oldKeys=['consequences.session.v4.'+mode,'consequences.session.v3.'")
 r('m',"p.clip==='memory_reharmonize'","['memory_reharmonize','chorus_final'].includes(p.clip)")
 r('m','const completed=!!initial.objects.comfort_flower&&!resumeHeart;',"""const completed=initial.events.some(e=>['comfort','complete_chorus'].includes(e.action))&&!resumeHeart;""")
 r('m',"""if(!session.actions().includes('comfort'))return false;""","""const action=session.actions().find(x=>x==='comfort'||x==='complete_chorus');if(!action)return false;""")
 r('m',"""session.act('comfort');heartFrames""","""session.act(action);heartFrames""")
 r('m',"""'Голоса уже звучат вместе. Позволь завершённой мелодии превратиться в живой цветок.'""","""(cachedState.objects.comfort_flower?'Все собранные голоса могут теперь зазвучать в уже выросшем цветке.':'Голоса уже звучат вместе. Позволь завершённой мелодии превратиться в живой цветок.')""")
 d[path['m']]="import {phrase,memoryBranch,isWarm,isRewrite} from '../runtime/memory-response.mjs';\n"+d[path['m']]
 r('m','const initial=session.snapshot().state;','''let cachedState=session.snapshot().state,branch=memoryBranch(cachedState);const initial=cachedState;
 const recache=()=>{cachedState=session.snapshot().state;branch=memoryBranch(cachedState)};
 const answered=()=>!!(cachedState.conditions?.flower_answered||cachedState.conditions?.shore_answered);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const lastResponse={key:null,notes:[],answered:false,warmth:0,camera:0};let echoPending=!!(answered()&&branch);
 function echo(){if(echoPending&&kit.audio.ctx?.state==='running'&&!kit.audio.muted){echoPending=false;lastResponse.key=branch;lastResponse.notes=phrase(kit.audio,branch,true);lastResponse.answered=true}}''')
 r('m','const s=session.snapshot().state;','const s=cachedState;',2)
 r('m','memoryMesh.material.emissiveIntensity=.55+.88*Math.sin(Math.PI*(k?p:.45));','''memoryMesh.material.emissiveIntensity=.55+.88*Math.sin(Math.PI*(k?p:.45));
   if(branch){const warm=branch==='warm',f=isRewrite(k)?p:1;memoryMesh.material.color.setHex(warm?0xffc083:0x65cbe8);memoryMesh.material.emissive.setHex(warm?0xfb8e52:0x458fae);memoryMesh.material.emissiveIntensity=.5+.58*f+.20*Math.sin(frameClock*3+memoryTime*4);memoryMesh.scale.y*=1+(warm?.26:-.36)*f;memoryMesh.scale.x*=1+(warm?-.12:.38)*f;}}'''.removesuffix('}'))
 r('m','memoryButton.hidden=s.conditions?.memory_preserved||','memoryButton.hidden=!!branch||')
 r('m',"(!voices.length&&mode==='promo')","(!voices.length&&mode==='promo'&&!s.objects.resonant_memory&&!s.abilities.heard_memory&&!completed)")
 r('m','return session.snapshot().state.pending.some(x=>x.phase===\'projection\')&&!session.nextAnimation()','return cachedState.pending[0]?.phase===\'projection\'')
 r('m',"""release_memory:'Отпустить этот образ',keep_memory:'Сохранить воспоминание'""","""warm_memory:'Сыграть рядом второй голос',warm_bloom:'Научить цветок второму голосу',shore_memory:'Оставить паузы для ответа воды',release_memory:'Отпустить этот образ',keep_memory:'Сохранить как есть'""")
 r('m',"""'Куб удерживает прерывистый голос. Если сохранить это воспоминание, его материальный след станет устойчивым; если отпустить, связанный минерал исчезнет.'""","""'В комнате остался один голос. Можно спеть рядом: в цветке на планете останется тёплый ответ. Можно сохранить паузу: тогда вместо второго певца ответит пруд. Почему голос замолкал, ты не забудешь. Второй ответ задним числом выбрать нельзя.'""")
 r('m',"""[{info:explain,choices:memoryOptions.map(k=>({id:k==='recall_music'?'memory:act':k,label:labels[k]}))}]""","""Array.from({length:Math.ceil(memoryOptions.length/2)},(_,i)=>({info:i?'Можно не менять настроение мелодии: сохранить или отпустить её исходную форму.':explain,choices:memoryOptions.slice(i*2,i*2+2).map(k=>({id:k==='recall_music'?'memory:act':k,label:labels[k]}))}))""")
 r('m','if(!resume)session.act(k);','if(!resume)session.act(k);recache();')
 r('m','  const root=k===','''  if(isRewrite(k)){lastResponse.key=k;lastResponse.notes=phrase(kit.audio,k,false);return}
  const root=k===''')
 r('m','html:SHARABASS,goal','''memoryOptics(){const f=isRewrite(memoryJob?.key)?Math.min(1,memoryTime/1.9):branch?.42:0;
   lastResponse.warmth=(branch==='warm'?1:-.46)*f;lastResponse.camera=reduced?0:(isRewrite(memoryJob?.key)?Math.sin(Math.PI*Math.min(1,memoryTime/2.8)):0);
   return lastResponse;},html:SHARABASS,goal''')
 r('m','session.act(action);heartFrames','session.act(action);recache();heartFrames')
 r('m','update(dt,t);ui.tick(dt);','update(dt,t);echo();ui.tick(dt);')
 r('m',"'memory_fade','memory_keep'","'memory_fade','memory_keep','memory_revoice','memory_antiphon'")
 r('m','if(memoryTime>=2.3&&memoryFrames>=4){session.finish({...memoryJob.job,frames:memoryFrames});','if(memoryTime>=(isRewrite(memoryJob.key)?2.8:2.3)&&memoryFrames>=4){session.finish({...memoryJob.job,frames:memoryFrames});recache();')
 r('m','session.finish({...a,frames:heartFrames});heartRunning','session.finish({...a,frames:heartFrames});recache();heartRunning')
 r('m','ready,frames,voices:[...voices],done','ready,frames,voices:[...voices],done,memory:{...lastResponse,branch,voiceFrames:memoryFrames}')
 r('inner','U.uTime.value = t;','const optics=C.memoryOptics();U.uTime.value = t;')
 r('inner','.12 + prog * .55 + fin * .25','Math.max(.03,.12 + prog * .55 + fin * .25 + optics.warmth*.37)')
 r('inner','(G.far ? 22 : 15.5) - fin * 1.5','(G.far ? 22 : 15.5) - fin * 1.5 - optics.camera*2.1')
 r('inner','lookAt.set(0, -.2 + Math.sin(t * .3) * .1, 0);','lookAt.set(optics.camera*.18, -.2 + Math.sin(t * .3) * .1+optics.camera*.46, -optics.camera*.64);')
 r('late',"['flower_touch','study_signal'].includes(k)?flower.root.position", "['flower_touch','study_signal','warm_memory','warm_bloom','complete_chorus','flower_reply'].includes(k)?flower.root.position")
 r('late','  flower_touch:[',"""  complete_chorus:['Завершить хор','Тот же цветок раскрыл все лепестки на полный хор. Второй цветок не возник.'],
  warm_memory:['Спеть рядом с одиноким голосом','Цветок раскрылся в ответ на две ноты. Подзови к нему существо, если хочешь услышать его собственный ответ.'],
  warm_bloom:['Научить цветок второму голосу','Тот же цветок, не второй: теперь его венчик отвечает тёплым созвучием.'],
  shore_memory:['Оставить место для ответа воды','В паузе ответил пруд: по воде теперь встречаются два ряда волн. Можно дать существу услышать ответ.'],
  flower_reply:['Позвать существо спеть у цветка','Существо спело нижний голос у цветка. В музыкальный мир можно вернуться и услышать, что оно добавило.'],
  pond_reply:['Передать существу ответ воды','Существо подхватило другой берег. Теперь в его музыке звучит ответ пруда.'],
  watch_pond:['Укрыть фонарь и провести ночь у камышей','Когда стемнело, над камышами появились живые огоньки. Можно уйти или встретить утро здесь.'],
  leave_vigil:['Завершить ночлег и встретить утро','Занялся рассвет. Огоньки скрылись в камышах.'],
  flower_touch:[""")
 d[path['s']]="import {mountPondFireflies} from '../graphics/fields-firefly.mjs';\nimport {phrase,memoryBranch,isWarm,isRewrite,isAnswer,memoryLocation} from '../runtime/memory-response.mjs';\n"+d[path['s']]
 r('s',' const flowG=new T.BufferGeometry()',""" const swarm=mountPondFireflies(T,pond.g);let shoreNight=0,actualNight=0,scoreKind=null,harmonyAt=0,materialFrames=0,focusPeak=0,litPeak=0,reedRing=null;
 let staticProjection=false;const rememberFocus=V(),tintWarm=new T.Color(0xffa36c);
 const flowG=new T.BufferGeometry()""")
 r('s','if(kind===\'follow_creature\'){',"""if(!frightened&&(id==='flower_reply'||id==='pond_reply'||(!id&&((state.conditions?.flower_answered&&player.angleTo(extraNormals.flower)<.55)||(state.conditions?.shore_answered&&player.angleTo(directions.pond)<.55))))){
   const n=id==='flower_reply'||state.conditions?.flower_answered?extraNormals.flower:directions.pond;
   const perch=n.clone().addScaledVector(tangentAt(n).east,.095).normalize();
   desired=mixN(clip?.fromCreature||priorCreature,perch,id?smooth(Math.min(1,step*1.5)):1,branchCreatureNorm);
  }else if(kind==='follow_creature'){""")
 r('s',"""at('flower').keys.push('flower_touch','plant_echo');at('pond').keys.push('find_signal_sphere','discover_cathedral');""","""at('flower').keys.push('flower_reply','flower_touch','plant_echo');at('pond').keys.push('pond_reply','watch_pond','leave_vigil','find_signal_sphere','discover_cathedral');
 for(const k of ['complete_chorus','warm_memory','warm_bloom','flower_reply','shore_memory','pond_reply','watch_pond','leave_vigil']){
   const where=memoryLocation(k)||'pond';ACTION_UI[k][1]=where;actions[k][1]=at(where).mesh; }
 scoreKind=memoryBranch(state);
 const pondAnswerMat=new T.MeshBasicMaterial({color:0x9ae7ff,transparent:true,opacity:.56,depthWrite:false,side:T.DoubleSide});
 const echoShape=new T.RingGeometry(.90,1,36).rotateX(-Math.PI/2);reedRing=new T.InstancedMesh(echoShape,pondAnswerMat,4);reedRing.visible=false;reedRing.frustumCulled=false;reedRing.position.y=.053;pond.g.add(reedRing);
 const ringDummy=new T.Object3D(),petalGroup=bloom.root.children.find(n=>n.isGroup&&n.children.length===9),petalLight=bloom.root.children.find(c=>c.isPointLight);let audioAfter=0;
 function materialScore(dt,t,k,p){
  const active=(isRewrite(k)||isAnswer(k));const isFlower=scoreKind==='warm';
  const edge=active?Math.sin(Math.PI*p):0;
  const play=!!(scoreKind&&state.world==='planet'&&!state.pending.some(a=>a.phase==='origin'&&a.world==='music'));
  reedRing.visible=play&&!isFlower;
  if(reedRing.visible){for(let i=0;i<4;i++){const x=(t*.54+(i>>1)*.50+(i%2)*.27)%1,r=.009+.095*x;
   ringDummy.position.set(i%2?.094:-.094,.002*i,0);ringDummy.scale.set(r,1,r*.75);ringDummy.updateMatrix();reedRing.setMatrixAt(i,ringDummy.matrix)}reedRing.instanceMatrix.needsUpdate=true;reedRing.material.opacity=.46+.34*edge;}
  if(play&&isFlower&&state.objects.comfort_flower){
   const progress=k==='warm_memory'?p:1;
   bloom.frame(t,progress);
   // Motivated light comes from this actual flower; existing source and petals, no additional light.
   if(petalLight){petalLight.color.copy(tintWarm);petalLight.intensity*=1.16+.18*Math.sin(t*3)+edge*.47;}
   if(petalGroup)for(let i=0;i<8;i++){const petal=petalGroup.children[i];petal.rotation.z+=.75*(1-smooth(progress))+.15*Math.sin(t*2.9+i*Math.PI/4);petal.material.emissive.setHex(0xff8c5a);petal.material.emissiveIntensity=.26+.20*progress;}
   if(active)litPeak=Math.max(litPeak,edge);
  }
  if(active){materialFrames++;harmonyAt=p;}
  if(play&&isAnswer(k)&&p>.48&&audioAfter!==state.revision){audioAfter=state.revision;phrase(kit.audio,scoreKind,true);}
 }
""")
 r('s','state=cached.state;witnessed=new Set','state=cached.state;scoreKind=memoryBranch(state);witnessed=new Set')
 r('s','if(id===\'remove\')treeSeed.visible=true;',"""if(id==='complete_chorus')phrase(kit.audio,'warm',true);
  if(isRewrite(id)||isAnswer(id)){materialFrames=0;harmonyAt=0;focusPeak=0;litPeak=0;if(isRewrite(id))phrase(kit.audio,isWarm(id)?'warm':'shore',false)}
  if(id==='remove')treeSeed.visible=true;""")
 r('s','const zoom=Math.max(1,Math.sqrt(renderRadius))*menuCameraScale;const desired=player.clone()',"""const shot=clip&&memoryLocation(clip.key),sf=shot?Math.min(1,clip.elapsed/clip.duration):0;
   const hold=shot?(reduceCameraMotion.matches?1:smooth(sf/.20)*(1-smooth((sf-.78)/.22))):0;
   if(shot)focusPeak=Math.max(focusPeak,hold);const sfocus=shot==='flower'?extraNormals.flower:directions.pond;
   const axis=hold?mixN(player,sfocus,hold,rememberFocus):player;
   const zoom=Math.max(1,Math.sqrt(renderRadius))*menuCameraScale*(1-(innerWidth<innerHeight?.60:.46)*hold);const desired=axis.clone()""")
 r('s','if(!cameraReady){camera.position.copy(desired);','if(!cameraReady||reduceCameraMotion.matches&&(shot||staticProjection)){camera.position.copy(desired);')
 r('s','const screenUp=side.clone().negate();','staticProjection=!!shot&&reduceCameraMotion.matches;const screenUp=side.clone().negate();')
 r('s','camera.lookAt(player.clone().multiplyScalar(.32*renderRadius));','camera.lookAt(axis.clone().multiplyScalar((.32+2.22*hold)*renderRadius));')
 r('s',"""const night=state.abilities.light?darkness:0;sun.intensity""","""const distP=player.angleTo(directions.pond),nearP=1-smooth((distP-.25)/.50),isVigil=!!state.conditions?.pond_vigil&&!!state.objects.pond_reed&&!!state.objects.pond;
   const twilight=ek==='watch_pond'?smooth(progress/.85):ek==='leave_vigil'?1-smooth(progress/.85):isVigil?1:0;
   shoreNight+=(twilight*nearP-shoreNight)*(1-Math.exp(-dt*3.8));
   const night=Math.max(state.abilities.light?darkness:0,shoreNight);actualNight=night;swarm.frame(t,night,isVigil&&distP<.62,kit.H);
   sun.intensity""")
 r('s',"""if(state.objects.comfort_flower&&state.world==='planet'""","""if(shoreNight>.001){sun.intensity*=1-.34*shoreNight;hemi.intensity*=1-.19*shoreNight;}
   if(state.objects.comfort_flower&&state.world==='planet'""")
 r('s','earlyFrame(dt,t,ek,progress);late.sync','earlyFrame(dt,t,ek,progress);if(shoreNight>.001){hero.light.intensity*=1-.93*shoreNight;}materialScore(dt,t,ek,progress);late.sync')
 r('s','const controller={treeVitality:',"""const controller={musicConsequence:()=>({branch:scoreKind,answered:!!(state.conditions?.shore_answered||state.conditions?.flower_answered),materialFrames,progress:harmonyAt,focus:focusPeak,lit:litPeak,shoreRings:reedRing.visible,night:actualNight,fireflies:swarm.status()}),treeVitality:""")
 r('s',"""'consequences-save-v3','consequences-save-v4'""","""'consequences-save-v3','consequences-save-v4','consequences-save-v5'""",2)
 r('s',"format:'consequences-save-v4'","format:'consequences-save-v5'")
 r('cat','  const litKey=i=>',load('cat-field.inc.js')+'\n  const litKey=i=>')
 r('cat','uKn: knU, fogColor:',"uKn: knU, uField:{value:new THREE.Vector4()},uFieldDir:{value:new THREE.Vector2(0,-1)}, fogColor:")
 r('cat','uniform vec4 uKn;uniform vec3 fogColor;', 'uniform vec4 uKn,uField;uniform vec2 uFieldDir;uniform vec3 fogColor;')
 r('cat','vec2 nn=g*.8+wv*.35+wake;',"""vec2 fieldOffset=p-uField.xy;float memAlong=dot(fieldOffset,uFieldDir),memAside=abs(dot(fieldOffset,vec2(-uFieldDir.y,uFieldDir.x)));float foot=uField.z>0.?1.-smoothstep(1.8,3.6,length(fieldOffset)):(1.-smoothstep(.60,1.28,memAside))*(1.-smoothstep(0.,1.,max(-memAlong,memAlong-8.)));float still=foot*uField.w;vec2 nn=(g*.8+wv*.35+wake)*(1.-.72*still);""")
 r('cat','   pose:()=>[P.position.x,P.position.z,S.yaw],','   memoryField:()=>({...fieldState}),pose:()=>[P.position.x,P.position.z,S.yaw],')
 r('cat','    const vmax = (mv.len','    fieldState.grip=footprint(P.position.x,P.position.z);if(fieldState.grip>.12)fieldState.samples++;\n    const vmax = (mv.len')
 r('cat','(P.position.z > STEP0 ? .85 : 1);','(P.position.z > STEP0 ? .85+.15*fieldState.grip : 1);fieldState.speed=vmax;')
 r('cat','    // огонь в фонаре рыцаря','    presentField(t);\n    // огонь в фонаре рыцаря')
 r('cat','b.lit = true; S.lit++;',"b.lit = true; if(b.i===memoryFieldIndex&&fieldType)C.musicalAnswer(fieldType);S.lit++;")
 d[path['chapter']]="import {phrase} from '../runtime/memory-response.mjs';\n"+d[path['chapter']]
 r('chapter','  mode,assets:cathedralAssets,','  mode,assets:cathedralAssets,musicalAnswer:kind=>phrase(kit.audio,kind,true),')
 r('chapter',"if(name==='cathedral')return 'Огонь осветил воду","""if(name==='cathedral'&&k===(mode==='promo'?'kindle':'cathedral_brazier_6')){
   if(snapshot.conditions?.flower_answered)return 'Ты узнаёшь ответ цветка: вокруг огня вода успокоилась тёплым кругом. Внутри круга идти легче.';
   if(snapshot.conditions?.shore_answered)return 'Ты узнаёшь ответ пруда: по воде побежала дорожка парных кругов. Идти вдоль неё легче, в стороне снова вязко.';}
  if(name==='cathedral')return 'Огонь осветил воду""")
 r('chapter',"world:name,lampCount:","world:name,memoryField:simApi?.memoryField?.(),lampCount:")
 s=rep(s,"'../runtime/late-actions.mjs':'lateActs'}));","'../runtime/late-actions.mjs':'lateActs','../runtime/memory-response.mjs':'memoryResponse'}));")
 s=rep(s,"make('lateActs',code['runtime/late-actions.mjs']);","make('memoryResponse',code['runtime/memory-response.mjs']);make('lateActs',sub(code['runtime/late-actions.mjs'],'./memory-response.mjs','memoryResponse'));")
 def module(s,k,newmod):
  ls=s.splitlines(keepends=True);ix=[i for i,l in enumerate(ls) if l.startswith("make('"+k+"',")];assert len(ix)==1;line=ls[ix[0]].strip();assert line.endswith(');');beg=line.index(',');expr=line[beg+1:-2]
  for imp,uid in newmod:expr=f"sub({expr},'{imp}','{uid}')"
  ls[ix[0]]=line[:beg+1]+expr+');\n';return ''.join(ls)
 s=module(s,'musicChapter',[('../runtime/memory-response.mjs','memoryResponse')])
 s=rep(s,"make('fieldsGrass',","make('fireflies',code['graphics/fields-firefly.mjs']);\nmake('fieldsGrass',")
 s=module(s,'begin',[('../graphics/fields-firefly.mjs','fireflies'),('../runtime/memory-response.mjs','memoryResponse')])
 return d,s
for typ,H in h.items():
 f=src/f'Consequences_{typ}_v2_9.html';blob=f.read_bytes();assert hashlib.sha256(blob).hexdigest()==H
 shell=blob.decode();d=json.loads(gzip.decompress(base64.b64decode(P.search(shell)[1])))
 d,shell=integrate(d,shell)
 (out/f'pack-{typ}.json').write_text(json.dumps(d,ensure_ascii=False))
 raw=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();payload=base64.b64encode(gzip.compress(raw,compresslevel=9,mtime=0)).decode()
 shell=P.sub('const input=atob("'+payload+'")',shell,count=1)
 shell,n=re.subn(r'unpacked.length!==\d+','unpacked.length!=='+str(len(raw)),shell,count=1);assert n==1
 if typ=='RO':shell=rep(shell,'./Consequences_Story_v2_9.html','./Consequences_Story_v2_10.html')
 f=out/f'Consequences_{typ}_v2_10.html';f.write_bytes(shell.encode());print(typ,len(shell.encode()),hashlib.sha256(f.read_bytes()).hexdigest())
