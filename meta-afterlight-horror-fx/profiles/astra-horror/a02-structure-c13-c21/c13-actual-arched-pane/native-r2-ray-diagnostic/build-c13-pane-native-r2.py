from pathlib import Path as P
import gzip,base64,hashlib,subprocess
p=P.cwd();q=p.parent/'a02-r18-water-r2-kiosk-k4-microprofile';old=P('/tmp/a02-c09-c15-c30-native');out=P('/tmp/a02-c13-pane-native-r2');out.mkdir(exist_ok=True)
assert hashlib.sha256((old/'C09-C15-C30-compact.html').read_bytes()).hexdigest()=='35480695bfb5331956873cc52500da12a93bf8280c2f3d1bd850711bad59807e'
assert hashlib.sha256((p/'city-pane-thickness-source.mjs').read_bytes()).hexdigest()=='2cd1a97cea18696c55774b31ad4854de533415a45c664fd8a5c1a8920d731511'
h=(q/'entry-head.mjs').read_text()+"""
import {installIntradosDepthSource} from '../a02-astra-arcade-c10/intrados-depth-source.mjs';
import {installCapitalProfiles} from '../a02-astra-arcade-c10/capital-profile-source.mjs';
import {installQuayRemnants} from '../a02-astra-arcade-c10/quay-remnants-source.mjs';
import {installCorniceSeat} from '../a02-astra-arcade-c10/cornice-seat-source.mjs';
import {installCityPaneThickness} from '../a02-astra-arcade-c10/city-pane-thickness-source.mjs';
"""
t=(old/'exact-injected-entry-tail.mjs').read_text()
helper="""
const paneAlt=new Map();
function stagePane(o,raw,transform,spans=null){
 if(!raw.some(v=>paneAlt.has(v.o)))return;
 if(raw.some(v=>intradosAlt.has(v.o)||capitalAlt.has(v.o)||corniceAlt.has(v.o)))throw Error('C13 pane group must remain distinct from old alternate geometry');
 const gs=[],ss=[];let end=0,oldEnd=0,selectedOld=null,selectedNew=null,counts=0;
 for(let item of raw){const a=paneAlt.get(item.o),g=(a?a.on:item.o.geometry).clone().applyMatrix4(transform(item.o)),n=(g.index?.count??g.attributes.position.count)/3,nn=(item.o.geometry.index?.count??item.o.geometry.attributes.position.count)/3;
  if(a){counts++;selectedOld=a.selectedOld.map(i=>i+oldEnd);selectedNew=a.selectedNew.map(i=>i+end);}
  ss.push({owner:item.owner,start:end,end:end+n});end+=n;oldEnd+=nn;gs.push(g);}
 if(counts!==1)throw Error('C13 selected pane exact unique batch owner');
 const g=mergeGeometries(gs,false);for(let x of gs)x.dispose();if(!g)throw Error('C13 actual original pane batch failed');g.computeBoundingBox();g.computeBoundingSphere();
 paneAlt.set(o,{off:o.geometry,on:g,spansOff:spans,spansOn:spans?ss:null,selectedOld,selectedNew});
}
function paneReceiverMaps(){
 for(const [o,q]of paneAlt){const old=q.off.attributes.solContact;if(!old)continue;if(!q.spansOff||!q.spansOn)throw Error('C13 unclassified old SOL receiver');
 const flags=new Map();for(const s of q.spansOff){let f=null;for(let i=s.start*3;i<s.end*3;i++){let v=old.getX(q.off.index?q.off.index.getX(i):i);if(f===null)f=v;else if(v!==f)throw Error('C13 non-owner old receiver mask');}if(flags.has(s.owner)&&flags.get(s.owner)!==f)throw Error('C13 ambiguous receiver owner');flags.set(s.owner,f??0);}
 const mask=new Uint8Array(q.on.attributes.position.count);for(const s of q.spansOn)for(let i=s.start*3;i<s.end*3;i++)mask[q.on.index?q.on.index.getX(i):i]=flags.get(s.owner);q.on.setAttribute('solContact',new T.BufferAttribute(mask,1));
 }
}
"""
i=t.index('function mergeStaticRoot(');t=t[:i]+helper+t[i:]
a='stageCornice(o,arr.map(x=>({o:x,owner:group})),x=>inv.clone().multiply(x.matrixWorld));';assert t.count(a)==1;t=t.replace(a,a+'stagePane(o,arr.map(x=>({o:x,owner:group})),x=>inv.clone().multiply(x.matrixWorld));')
a='stageCornice(m,arr,x=>x.matrixWorld,spans);';assert t.count(a)==1;t=t.replace(a,a+'stagePane(m,arr,x=>x.matrixWorld,spans);')
a="const seat=installCorniceSeat(T,root,{enabled:false});corniceAlt.set(seat.o,{off:seat.src,on0:seat.dst,on1:seat.dst,spansOff:null,spans0:null,spans1:null,sharedCap:false});"
assert t.count(a)==1;t=t.replace(a,a+"""
 const pane=installCityPaneThickness(T,root,{enabled:false});const paneWorld=pane.pane.matrixWorld.clone(),paneWorldInverse=paneWorld.clone().invert();paneAlt.set(pane.pane,{off:pane.src,on:pane.dst,spansOff:null,spansOn:null,selectedOld:[0,pane.record.oldTriangles],selectedNew:[0,pane.record.newTriangles]});
""")
a='if(capitalDefault||quayDefault||corniceDefault)window.tripleMode(capitalDefault,quayDefault,corniceDefault);'
assert t.count(a)==1;t=t.replace(a,a+"""
 paneReceiverMaps();let paneOn=false;
 window.paneSourceMode=on=>{paneOn=!!on;pane.mode(paneOn);for(const[o,q]of paneAlt){o.geometry=paneOn?q.on:q.off;if(q.spansOff)cityBatchMeta.set(o,paneOn?q.spansOn:q.spansOff);}reflectionSources.prepare();water.userData.initWater();water.userData.invalidate();return paneOn;};
 function paneBatchSelected(){const a=[...paneAlt].filter(([o,q])=>q.spansOff&&visibleTree(o));if(a.length!==1)throw Error('C13 visible actual selected pane batch '+a.length);return a[0];}
 window.paneNativeProbe=()=>{root.updateMatrixWorld(true);const[o,q]=paneBatchSelected(),g=o.geometry,p=g.attributes.position,ix=g.index?.array,ss=paneOn?q.selectedNew:q.selectedOld;let lo=Infinity,hi=-Infinity,ids=new Set();for(let j=ss[0]*3;j<ss[1]*3;j++){let k=ix?ix[j]:j;ids.add(k);let x=V().fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).applyMatrix4(paneWorldInverse).z;lo=Math.min(lo,x);hi=Math.max(hi,x);}
 const probes=[[1.9908846926689148,1.0422824108600617],[1.9908846926689148,1.2690178698301315],[1.9908846926689148,1.4957533288002014],[2.355298964977264,1.0422824108600617],[2.355298964977264,1.2690178698301315],[2.355298964977264,1.4957533288002014]],negative=[2.18,1.28],all=[];root.traverseVisible(m=>{if(m.isMesh&&!m.material?.transparent&&!m.material?.name?.startsWith('localized old room glow'))all.push(m);});
 const cast=([x,y])=>{let p0=V(x,y,0).applyMatrix4(paneWorld),p1=p0.clone().project(camera),d=p0.clone().sub(camera.position),rc=new T.Raycaster(camera.position,d.clone().normalize(),0,d.length()+.01),hits=rc.intersectObjects(all,false).slice(0,3),hr=hits.map(h=>({name:h.object.name,material:h.object.material?.name,owner:cityOwner(h.object,h.faceIndex)?.name??null,face:h.faceIndex,delta:h.distance-d.length(),selected:h.object===o&&h.faceIndex>=ss[0]&&h.faceIndex<ss[1]}));return{x,y,screen:[(p1.x*.5+.5)*innerWidth,(.5-p1.y*.5)*innerHeight],hits:hr,selectedActualFirst:!!hr[0]?.selected};};const actualRays=probes.map(cast),negativeRay=cast(negative),negativeControl=negativeRay.hits[0]?.material==='old dark oiled oak'&&!negativeRay.hits[0].selected&&negativeRay.hits[1]?.selected;

 let hash=2166136261,roomMeshes=0,roomBytes=0;const add=a=>{for(let x of new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))hash=Math.imul(hash^x,16777619);};root.traverseVisible(m=>{const a=m.geometry?.attributes;if(!a?.roomDirect)return;roomMeshes++;for(const n of ['position','normal','uv','color','roomDirect'])if(a[n]){roomBytes+=a[n].array.byteLength;add(a[n])}if(m.geometry.index){roomBytes+=m.geometry.index.array.byteLength;add(m.geometry.index);}});
 const spans=cityBatchMeta.get(o),s=spans.find(s=>s.start<=ss[0]&&s.end>=ss[1]);return {enabled:paneOn,mode:pane.probe().enabled,source:{owner:pane.record.owner,material:pane.record.material,old:pane.record.oldTriangles,new:pane.record.newTriangles,depth:pane.record.newThicknessM},batch:{name:o.name,actualTriangles:(g.index?.count??p.count)/3,oldTriangles:(q.off.index?.count??q.off.attributes.position.count)/3,newTriangles:(q.on.index?.count??q.on.attributes.position.count)/3,selected: ss,selectedTriangles:ss[1]-ss[0],selectedDepth:hi-lo,localDepthRange:[lo,hi],selectedVertices:ids.size,owner:s?.owner.name,correct:o.geometry===(paneOn?q.on:q.off),sourceStages:[...paneAlt].map(([o,v])=>({name:o.name,correct:o.geometry===(paneOn?v.on:v.off),selected:paneOn?v.selectedNew:v.selectedOld}))},hero:{screen:actualRays[1].screen,firstOwner:actualRays[1].hits[0]?.owner,selectedActualFirst:actualRays.every(r=>r.selectedActualFirst),positiveCount:actualRays.filter(r=>r.selectedActualFirst).length,actualRays,negativeRay,negativeControl},rooms:{count:cityWindowController.probe().rooms,mode:cityWindowController.probe().mode,sourceRays:cityWindowController.probe().sourceRays,positiveDirect:cityWindowController.probe().positiveDirect,roomMeshes,roomBytes,hash:hash>>>0}};};
 window.paneMacroTarget=()=>{const p0=V(1.9908846926689148,1.2690178698301315,0).applyMatrix4(paneWorld),eye=p0.clone().add(V(0,0,1).transformDirection(paneWorld).multiplyScalar(1.65));const d=p0.clone().sub(eye);return {point:p0.toArray(),camera:[1.15,eye.toArray(),[Math.atan2(d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]]};};
 // Selected actual merged geometry range, rendered as a diagnostic isolated side specimen.
 // The old and new triangle vertices are pulled from the live current owner batch, not a second model.
 window.paneInspectSide=()=>{const[o,q]=paneBatchSelected(),ss=paneOn?q.selectedNew:q.selectedOld,g=o.geometry,p=g.attributes.position,n=g.attributes.normal,ix=g.index?.array,pp=[],nn=[];const nm=new T.Matrix3().getNormalMatrix(paneWorldInverse.clone().multiply(o.matrixWorld));for(let j=ss[0]*3;j<ss[1]*3;j++){let k=ix?ix[j]:j;pp.push(...V().fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld).applyMatrix4(paneWorldInverse).toArray());nn.push(...V().fromBufferAttribute(n,k).applyMatrix3(nm).normalize().toArray());}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pp,3));geo.setAttribute('normal',new T.Float32BufferAttribute(nn,3));const sc=new T.Scene();sc.background=new T.Color(0x30343a);let mat=new T.MeshStandardMaterial({color:0xa4a4a4,roughness:.86,side:T.FrontSide});let a=new T.Mesh(geo,mat);sc.add(a,new T.HemisphereLight(0xf2f2f2,0x707070,1.1));let l=new T.DirectionalLight(0xffffff,2.0);l.position.set(5,8,2);sc.add(l);let target=V(2.17,1.32,-.003),cam=new T.OrthographicCamera(-.75*innerWidth/innerHeight,.75*innerWidth/innerHeight,.75,-.75,.01,10);cam.position.copy(target).add(V(2,0,0));cam.lookAt(target);renderer.render(sc,cam);geo.dispose();mat.dispose();return {scope:'actual live selected triangle range in orthographic neutral edge inspection; no changes to owner model',triangles:(ss[1]-ss[0]),side:'local +X',pixelsPerMeter:innerHeight/1.5,mode:paneOn};};
 if(!new URLSearchParams(location.search).has('pane-base'))window.paneSourceMode(true);
""")
raw='\n'.join((h,(q/'art-kit.source.js').read_text(),t)).encode();es=q.parent/'w12-recovery/w8/tools/esbuild-local/node_modules/esbuild/bin/esbuild'
bundle=subprocess.run([str(es),'--bundle','--minify','--format=iife','--loader=js','--sourcefile=entry.mjs'],cwd=q,input=raw,capture_output=True,check=True).stdout
pack=base64.b64encode(gzip.compress(bundle,compresslevel=9,mtime=0)).decode();pre,r=(old/'C09-C15-C30-compact.html').read_text().split('const packed="',1);_,post=r.split('"',1)
data=(pre+'const packed="'+pack+'"'+post).encode();f=out/'C13-compact.html';f.write_bytes(data);print(f,len(data),hashlib.sha256(data).hexdigest());(out/'exact-injected-entry-tail.mjs').write_text(t)
