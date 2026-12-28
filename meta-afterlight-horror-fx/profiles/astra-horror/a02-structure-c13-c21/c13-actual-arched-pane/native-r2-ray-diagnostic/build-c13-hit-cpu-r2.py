from pathlib import Path as P
p=P.cwd();t=(p/'test-current-combined.mjs').read_text().split("const input=JSON.parse(fs.readFileSync('base-source-receipt.json'))",1)[0]
i=t.index('function mergeStaticRoot(');t=t[:i]+'''
const paneMarker=new Map();
function markPaneBatch(out,raw){
 let a=0;for(const v of raw){let o=v.o??v,n=(o.geometry.index?.count??o.geometry.attributes.position.count)/3,old=paneMarker.get(o);if(old){if(paneMarker.has(out))throw Error('duplicate pane');paneMarker.set(out,old.map(x=>x+a));}a+=n;}
}
''' +t[i:]
a='const o=new T.Mesh(g,arr[0].material);o.name=group.name+';assert t.count(a)==1;t=t.replace(a,'const o=new T.Mesh(g,arr[0].material);markPaneBatch(o,arr);o.name=group.name+')
a="let m=new T.Mesh(g,arr[0].o.material);m.name='distant city projected batch';";assert t.count(a)==1;t=t.replace(a,"let m=new T.Mesh(g,arr[0].o.material);markPaneBatch(m,arr);m.name='distant city projected batch';")
p.joinpath('test-c13-hit-cpu-r2.mjs').write_text(t+'''
import {installCapitalProfiles} from './capital-profile-source.mjs';
import {installQuayRemnants} from './quay-remnants-source.mjs';
import {installCorniceSeat} from './cornice-seat-source.mjs';
import {installCityPaneThickness} from './city-pane-thickness-source.mjs';
const c10=installIntradosDepthSource(T,root,{enabled:true}),cap=installCapitalProfiles(T,root,{enabled:true}),quay=installQuayRemnants(T,root,{addProp,colliders,enabled:true}),seat=installCorniceSeat(T,root,{enabled:true}),pane=installCityPaneThickness(T,root,{enabled:false});const modeArg=process.argv.includes('--on');pane.mode(modeArg);paneMarker.set(pane.pane,[0,modeArg?152:19]);root.updateMatrixWorld(true);
const mat=pane.pane.matrixWorld.clone(),castCamera=referenceBounceCamera,coords=[[2.18,1.28],[1.9908846926689148,1.0422824108600617],[1.9908846926689148,1.2690178698301315],[1.9908846926689148,1.4957533288002014],[2.355298964977264,1.0422824108600617],[2.355298964977264,1.2690178698301315],[2.355298964977264,1.4957533288002014]];
const nearPoint=V(1.9908846926689148,1.2690178698301315,0).applyMatrix4(mat),nearEye=nearPoint.clone().add(V(0,0,1.65).transformDirection(mat).multiplyScalar(1.65));const nearCamera=new T.PerspectiveCamera(57,844/490,.06,160);nearCamera.position.copy(nearEye);nearCamera.lookAt(nearPoint);nearCamera.updateMatrixWorld(true);
function cast(mode,camera0=castCamera){
 let all=[];root.traverseVisible(m=>{if(m.isMesh&&!m.material?.transparent&&!m.material?.name?.startsWith('localized old room glow'))all.push(m);});return coords.map(([x,y])=>{const p0=V(x,y,0).applyMatrix4(mat),dir=p0.clone().sub(camera0.position),rc=new T.Raycaster(camera0.position,dir.clone().normalize(),0,Infinity),hits=rc.intersectObjects(all,false).slice(0,4);return {mode,x,y,wanted:dir.length(),hits:hits.map(h=>{let s=paneMarker.get(h.object),v=h.point.clone().applyMatrix4(mat.clone().invert());return {name:h.object.name,material:h.object.material.name,owner:cityBatchMeta.get(h.object)?.find(q=>h.faceIndex>=q.start&&h.faceIndex<q.end)?.owner.name,position:v.toArray(),dist:h.distance,tri:h.faceIndex,range:s??null,selected:!!s&&h.faceIndex>=s[0]&&h.faceIndex<s[1]};})};});
}
const pre=cast('PRE'),preNear=cast('PRE_NEAR',nearCamera);
for(const o of pickRoots)if(o!==tram&&o!==kiosk&&o!==fallenClock&&!o.userData.roofFabric&&!o.name.startsWith('Hanging'))mergeStaticRoot(o);
batchDistantCity();root.updateMatrixWorld(true);const post=cast('POST'),postNear=cast('POST_NEAR',nearCamera);
const result={scope:'actual exact pre-batch CPU and same staged city/static merge ray provenance; no rendered frame',pre,post,preNear,postNear,nearCamera:{point:nearPoint.toArray(),eye:nearEye.toArray()},modeArg,markers:[...paneMarker].map(([o,s])=>({name:o.name,visible:visibleTree(o),material:o.material.name,range:s}))};fs.writeFileSync('/tmp/C13-pane-ray-provenance-'+(modeArg?'ON':'OFF')+'.json',JSON.stringify(result,null,2));console.log(JSON.stringify({pre:pre.map(r=>({x:r.x,y:r.y,h:r.hits[0]})),post:post.map(r=>({x:r.x,y:r.y,h:r.hits[0]})),markers:result.markers},null,2));
''')
